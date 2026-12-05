"""
Writes the hex Earth maps (civ-clone/web-renderer#1555) as layered maps (@civ-clone/core-terrain-layers) in Civ5's
sizes, two of each: Civ5's own Earth (`civ5`) and Civilization's, sampled at hex centres (`civilization`). Places all
26 Earth civilizations' starts on each, Civilization's 14 into the map files and civ1-world-civilizations' 12 into
`world-civilizations-hex.json`, and draws `preview-hex.png`.

    python3 generate_hex.py            # every size
    python3 generate_hex.py Standard   # one
"""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
EM = os.path.join(HERE, '..')  # tools/earth-maps, for the square generator
ROOT = os.path.join(HERE, '..', '..', '..')
sys.path.insert(0, EM)
cwd = os.getcwd(); os.chdir(EM)
import upscale, starts as square_starts
os.chdir(cwd)
from civ5 import civ5_layers, civ5_xy
from layers import Tile, from_civ1, to_civ1
from hexgrid import hex_neighbours
from hexify import hexify
from hexstarts import place, CAPITALS
from render import hex_pixels, stack
from stats import stats

SIZES = {'Tiny': (56, 36), 'Small': (66, 42), 'Standard': (80, 52), 'Large': (104, 64), 'Huge': (128, 80)}
HILLS_KEPT = 0.07  # must match Civ1TerrainConverter's default
EDGES = ['ne', 'e', 'se', 'sw', 'w', 'nw']  # HexOddRTopology#edgeDirections()
DIGITS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-'
BASE = {'ocean': 'O', 'coast': 'C', 'grass': 'G', 'plains': 'P', 'desert': 'D', 'tundra': 'T', 'snow': 'S'}
RELIEF = {'flat': '.', 'hills': 'h', 'mountains': 'm'}
COVER = {'none': '.', 'forest': 'f', 'jungle': 'j', 'marsh': 'w'}
EXTRAS = ['ice', 'oasis', 'floodplains']  # Layers.ts's extras, bit by bit (floodPlains there)
# Each map's generator id, as the world made from it records it (EarthMap.ts): start tiles are kept under it.
GENERATOR_IDS = {'civilization': 'earth', 'civ5': 'earth-civ5'}
CIV1 = {name for name, package, *_ in CAPITALS if package == 'civ1'}


def layers_ts(tiles):
    def layer(letter):
        return '\n'.join(''.join(letter(t) for t in row) for row in tiles)
    out = {'base': layer(lambda t: BASE[t.base])}
    optional = {
        'relief': lambda t: RELIEF[t.relief],
        'cover': lambda t: COVER[t.cover],
        'river': lambda t: '~' if t.river else '.',
        'riverEdges': lambda t: DIGITS[sum(1 << EDGES.index(e) for e in t.river_edges)] if t.river_edges else '.',
        'extras': lambda t: DIGITS[sum(1 << EXTRAS.index(e) for e in t.extras)] if t.extras else '.',
    }
    for name, letter in optional.items():
        value = layer(letter)
        if set(value) - {'.', '\n'}:
            out[name] = value
    return out


def typescript(name, variant, w, h, layers, starts, about):
    civs = sorted(n for n in starts if n in CIV1)
    lines = ["import {"] + [f"  {c}," for c in civs] + ["} from '@civ-clone/civ1-civilization/Civilizations';",
             "import HexEarthMap from '../../HexEarthMap';", "",
             *[f"// {line}" for line in about], f"export const {name}: HexEarthMap = {{",
             f"  generatorId: '{GENERATOR_IDS[variant]}',", "  map: {", f"    width: {w},", f"    height: {h},", "    topologyId: 'hex-odd-r',"]
    for layer, value in layers.items():
        lines.append(f"    {layer}: `{value}`,")
    lines += ["  },", "  startTiles: ["]
    lines += [f"    [{c}, {{ x: {starts[c][0]}, y: {starts[c][1]} }}]," for c in civs]
    lines += ["  ],", "};", "", f"export default {name};", ""]
    return '\n'.join(lines)


def main(sizes):
    world = {}
    panels = []
    for size in sizes:
        W, H = SIZES[size]
        near = hex_neighbours(W, H)
        # Civ5's Earth, as it is.
        _, _, civ5 = civ5_layers(size)
        # Civilization's Earth: the square generator run at twice the width, then sampled at hex centres.
        sw, sh = 2 * W, round(2 * W * 5 / 8)
        grid, *_ = upscale.upscale(sw, sh); upscale.draw_rivers(grid, sw, sh)
        ours = from_civ1(hexify([''.join(r) for r in grid], W, H), neighbours=near)
        anchors = {
            'civ5': {n: civ5_xy(lat, lon, W, H) for n, _, _, (lat, lon) in CAPITALS},
            'civilization': {},
        }
        for n, (u, v) in square_starts.ANCHORS.items():
            y = min(H - 1, max(0, round(v / 50 * H - 0.5)))
            anchors['civilization'][n] = (round(u / 80 * W - 0.5 - (0.5 if y % 2 else 0)) % W, y)
        out = []
        for variant, tiles in (('civilization', ours), ('civ5', civ5)):
            letters = to_civ1(tiles, hills_kept=HILLS_KEPT, neighbours=near)
            gap = 4 if (variant, size) == ('civ5', 'Tiny') else 5
            cost, placed, failed = place(letters, anchors[variant], gap)
            if cost == math.inf:
                sys.exit(f'{variant} {size}: the starts do not fit {gap} apart (stuck on {failed}).')
            name = f"{'civ5' if variant == 'civ5' else 'civilization'}Earth{W}x{H}"
            about = [
                f"{'Civilization V' if variant == 'civ5' else 'Civilization'}'s Earth on the hexagonal grid, {W} x {H}, as layers for a",
                "rule set's terrain converter (`@civ-clone/core-terrain-layers`): written by",
                "`tools/earth-maps/hex/generate_hex.py`, which also places the start tiles, at least",
                f"{gap} hexes apart (civ-clone/web-renderer#1555).",
            ]
            path = os.path.join(ROOT, 'Maps', 'Hex', f"{name[0].upper()}{name[1:]}.ts")
            os.makedirs(os.path.dirname(path), exist_ok=True)
            open(path, 'w').write(typescript(name, variant, W, H, layers_ts(tiles), placed, about))
            for n, p in placed.items():
                if n not in CIV1:
                    world.setdefault(n, {})[f'hex-odd-r/{GENERATOR_IDS[variant]}/{W}x{H}'] = {'x': p[0], 'y': p[1]}
            print(f'{size} {W}x{H} {variant}: {stats(letters)} | starts at least {gap} apart')
            out.append(hex_pixels(letters, 1200 / W, marks=set(placed.values())))
        panels += out
    json_path = os.path.join(EM, 'world-civilizations-hex.json')
    existing = json.load(open(json_path)) if os.path.exists(json_path) and len(sizes) < len(SIZES) else {}
    for n, by_key in world.items():
        existing.setdefault(n, {}).update(by_key)
    json.dump({n: dict(sorted(v.items())) for n, v in sorted(existing.items())}, open(json_path, 'w'), indent=2)
    open(json_path, 'a').write('\n')
    stack(panels, os.path.join(HERE, 'preview-hex.png'))


if __name__ == '__main__':
    main(sys.argv[1:] or list(SIZES))
