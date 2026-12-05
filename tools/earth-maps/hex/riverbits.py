"""Which of bits 0-2 is the river on a plot's E, SE and SW edge? The right assignment joins edges into chains."""
import math, itertools
from collections import Counter
from parse import load
from civ5 import MAPS
w, h, T, F, P = load(f'{MAPS}/Earth_Standard.Civ5Map')
def corner(x, y, k):  # Civ5 coords: y up, odd rows shifted right; pointy-top corners k*60+30 degrees
    cx, cy = x + (0.5 if y % 2 else 0), y * math.sqrt(3) / 2
    a = math.radians(60 * k + 30); r = 1 / math.sqrt(3)
    return (round((cx + r * math.cos(a)) % w, 3), round(cy + r * math.sin(a), 3))
# with y up, corners: k=0 at 30deg (upper right)... edges between consecutive corners
EDGE = {'E': (5, 0), 'SE': (4, 5), 'SW': (3, 4)}
for perm in itertools.permutations(['E', 'SE', 'SW']):
    deg = Counter(); n = 0
    for y in range(h):
        for x in range(w):
            b = P[y * w + x][3]
            for bit, e in enumerate(perm):
                if b >> bit & 1:
                    a, c = EDGE[e]; deg[corner(x, y, a)] += 1; deg[corner(x, y, c)] += 1; n += 1
    print(perm, 'edges', n, 'ends', sum(1 for d in deg.values() if d == 1), 'junctions', sum(1 for d in deg.values() if d >= 3))
