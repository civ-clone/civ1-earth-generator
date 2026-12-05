import os
from parse import load
from civ5 import MAPS
for size in ['Standard', 'Huge']:
    w, h, T, F, P = load(f'{MAPS}/Earth_{size}.Civ5Map')
    water = lambda x, y: T[P[y * w + (x % w)][0]] in ('TERRAIN_COAST', 'TERRAIN_OCEAN')
    for shifted in (0, 1):  # which y parity sits half a hex right, in Civ5's own y
        pairs = 0
        for y in range(h - 1):
            for x in range(w):
                # the two hexes above (y+1): if row y is shifted, they're x and x+1; otherwise x-1 and x
                for nx in ((x, x + 1) if y % 2 == shifted else (x - 1, x)):
                    pairs += water(x, y) != water(nx, y + 1)
        print(size, 'odd rows shifted' if shifted else 'even rows shifted', 'land/water mismatches', pairs)
