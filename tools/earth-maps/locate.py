"""
Writes `Maps/Locations.ts`: where a real place (a latitude and longitude) is on each of the Earth maps, for the
`EarthLocation` rule (`Rules/EarthLocation`, @civ-clone/core-world-generator).

- **Civilization's Earth,** square and hexagonal, in every size: the maps are made from the original 80 x 50 map through
  `control.py`'s ~150 places, so one warp (a thin-plate spline) from (longitude, latitude) to the 80 x 50 map, fitted
  through those places, serves every size, scaled as `upscale.py` and `hex/generate_hex.py` scale the map.
- **Civilization V's Earth,** in each size: a Mercator projection (`hex/civ5.py`'s `civ5_xy`) refined by matching each
  map's land with the real land (`locate/register.py`), as Civilization V's Earth is drawn freely in places.

It needs `land.bin` (`land.py`, from Natural Earth's land) and prints how closely the warp meets the control places and
how well each Civilization V map's land agrees with the real land. `tests/EarthLocation.test.ts` checks the starts
against their capitals, and where some well-known places land.

    cd tools/earth-maps
    python3 locate.py
    cd ../.. && npm run build
"""
import json, math, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, 'locate'))
from control import CONTROL
from register import Map, Warp, SQ3, merc, fit, typescript_projection

GRID = open(os.path.join(HERE, 'land.bin'), 'rb').read()


def is_land(lat, lon):
    j = int((90 - lat) * 10)
    if not 0 <= j < 1800:
        return lat < -60
    return GRID[j * 3600 + int(((lon + 180) % 360) * 10) % 3600] == 1


SEAM = -172  # the original map's west edge, in the Bering Strait
SIZES = {'Tiny': (56, 36), 'Small': (66, 42), 'Standard': (80, 52), 'Large': (104, 64), 'Huge': (128, 80)}


def civilization_warp():
    src, dst = [], []
    for (x, y), (lat, lon) in CONTROL:
        for dx, dlon in ((0, 0), (80, 360), (-80, -360)):
            X = x + 0.5 + dx
            if -25 <= X <= 105:
                src.append((lon + dlon, lat))
                dst.append((X, y + 0.5))
    return Warp(SEAM, 'linear', src, dst, 0.5)


def civ5_start(W, H, lon0=-168, latS=-58, latN=71):
    """`civ5_xy` as a warp: Mercator latitude from 58 S to 71 N, longitude from 168 W."""
    mS, mN = merc(latS), merc(latN)
    return Warp(lon0, 'mercator', aff=[W / 360, 0, -W / 360 * lon0 - 0.5,
                                         0, -SQ3 * H / (mN - mS), SQ3 * H + SQ3 * H * mS / (mN - mS)])


def civ5_map(W, H):
    text = open(os.path.join(ROOT, 'Maps', 'Hex', f'Civ5Earth{W}x{H}.ts')).read()
    base = re.search(r'base: `([^`]*)`', text).group(1).split()
    return Map('hex', [[c not in 'OC' for c in row] for row in base])


def main():
    civilization = civilization_warp()
    worst = max(math.hypot(((civilization(lat, lon)[0] - x - 0.5) + 40) % 80 - 40, civilization(lat, lon)[1] - y - 0.5)
                for (x, y), (lat, lon) in CONTROL)
    print(f"Civilization's Earth: {len(CONTROL)} places, the furthest {worst:.2f} squares from where the warp puts it")
    civ5 = {}
    for size, (W, H) in SIZES.items():
        print(f"Civilization V's Earth, {size} {W} x {H}:")
        civ5[f'{W}x{H}'] = fit(civ5_map(W, H), civ5_start(W, H), is_land, W / 80)
    lines = [
        '// Written by `tools/earth-maps/locate.py`: where a latitude and longitude is on each Earth map. Each is a warp (a',
        "//  thin-plate spline) from the longitude, from `seam` eastwards, and the latitude, or its Mercator equivalent in",
        "//  degrees, to a position on the map (`lib/projection`).",
        "import Projection from '../lib/projection';",
        '',
        "/** Civilization's Earth: to the original 80 x 50 map, a square wide, which every other size scales. */",
        f'export const civilizationEarth: Projection = {typescript_projection(civilization)};',
        '',
        "/** Civilization V's Earth, by size: to the hexagonal map, a hex wide, rows sqrt(3) / 2 apart. */",
        'export const civ5Earth: { [size: string]: Projection } = {',
        *[f"  '{size}': {typescript_projection(warp, '  ')}," for size, warp in civ5.items()],
        '};',
        '',
    ]
    open(os.path.join(ROOT, 'Maps', 'Locations.ts'), 'w').write('\n'.join(lines))


if __name__ == '__main__':
    main()
