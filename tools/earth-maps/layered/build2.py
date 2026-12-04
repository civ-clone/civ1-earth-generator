"""Both hex Earths at Civ5's sizes, as Civ1 terrain, with all 26 starts placed: previews and stats."""
import os, sys, math, time
EM = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
here = os.getcwd(); sys.path.insert(0, EM); os.chdir(EM)
import upscale, starts as sq_starts
os.chdir(here)
from civ5 import civ5_layers, civ5_xy
from layers import to_civ1
from hexgrid import hex_neighbours
from hexify import hexify
from hexstarts import place, hexdist, CAPITALS
from render import hex_pixels, stack
from stats import stats

SIZES = {'Tiny': (56, 36), 'Small': (66, 42), 'Standard': (80, 52), 'Large': (104, 64), 'Huge': (128, 80)}
sizes = sys.argv[1:] or list(SIZES)
for size in sizes:
    W, H = SIZES[size]
    w, h, L = civ5_layers(size)
    civ5 = to_civ1(L, hills_kept=0.07, neighbours=hex_neighbours(w, h))
    a5 = {n: civ5_xy(lat, lon, w, h) for n, _, _, (lat, lon) in CAPITALS}
    t = time.time()
    g, *_ = upscale.upscale(2 * W, round(2 * W * 5 / 8)); upscale.draw_rivers(g, 2 * W, round(2 * W * 5 / 8))
    ours = hexify([''.join(r) for r in g], W, H)
    ao = {}
    for n, (u, v) in sq_starts.ANCHORS.items():
        y = min(H - 1, max(0, round(v / 50 * H - 0.5)))
        ao[n] = (round(u / 80 * W - 0.5 - (0.5 if y % 2 else 0)) % W, y)
    out = []
    for name, rows, anchors in (('Civ5 Earth', civ5, a5), ('Our Earth', ours, ao)):
        best = None
        for gap in (5, 4):
            cost, placed, failed = place(rows, anchors, gap)
            if cost < math.inf:
                best = (gap, placed); break
        print(f'{size} {W}x{H} {name}: {stats(rows)} | starts: ' + (f'all 26 at least {best[0]} apart' if best else 'do not fit'))
        open(f'hex-{name.split()[0].lower()}-{size}.txt', 'w').write('\n'.join(rows) + '\n')
        out.append(hex_pixels(rows, 1200 / W, marks=set(best[1].values()) if best else ()))
    stack(out, f'hex-{size}.png')
