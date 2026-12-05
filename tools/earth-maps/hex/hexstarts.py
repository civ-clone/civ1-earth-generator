"""Can all 26 Earth civilizations start at least MIN_GAP hexes apart? Greedy over seeded orders, as starts.py does."""
import os, sys, math, random, ast, re
from civ5 import civ5_layers, civ5_xy
from layers import to_civ1
from hexgrid import hex_neighbours

src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'starts.py')).read()
CAPITALS = ast.literal_eval(re.search(r'CAPITALS = (\[.*?\n\])', src, re.S).group(1))
VALUE = {'G': 2, 'P': 2, 'R': 3, 'F': 1, 'H': 1, 'J': 1, 'S': 0.5, 'D': 0.5, 'T': 0.5, 'M': 0.5, 'A': 0, 'O': 0.7}

def cube(x, y):
    q = x - (y - (y & 1)) // 2
    return q, y
def hexdist(a, b, w, h=None):
    """Hex steps between two tiles, the short way round: east to west always, and north to south when the height is
    given and even (as core-world's HexOddRTopology wraps it)."""
    best = None
    for dy in ((-h, 0, h) if h and h % 2 == 0 else (0,)):
        for dx in (-w, 0, w):
            (q1, r1), (q2, r2) = cube(a[0] + dx, a[1] + dy), cube(*b)
            dq, dr = q1 - q2, r1 - r2
            d = max(abs(dq), abs(dr), abs(dq + dr))
            best = d if best is None else min(best, d)
    return best

def place(rows, anchors, gap, reach=5, tries=800):
    h, w = len(rows), len(rows[0]); near = hex_neighbours(w, h)
    def quality(x, y):
        return sum(VALUE[rows[ny][nx]] for nx, ny in near(x, y, 2))
    options = {}
    for name, (ax, ay) in anchors.items():
        cand = []
        allowed = 'GPR'
        if not any(rows[yy][xx % w] in 'GPR' and hexdist((xx % w, yy), (ax, ay), w) <= reach
                   for yy in range(max(0, ay - reach), min(h, ay + reach + 1)) for xx in range(ax - reach, ax + reach + 1)):
            allowed = 'GPRTF'  # nothing better near the capital (Chukotka): tundra or forest will do
        for y in range(max(0, ay - reach), min(h, ay + reach + 1)):
            for x in range(ax - reach, ax + reach + 1):
                x %= w
                if rows[y][x] in allowed:
                    d = hexdist((x, y), (ax, ay), w)
                    if d <= reach:
                        cand.append((d * d - 0.15 * quality(x, y), (x, y)))
        options[name] = sorted(cand)
    names = list(anchors); rng = random.Random(1); best = None
    for attempt in range(tries):
        order = names if attempt == 0 else rng.sample(names, len(names))
        placed, cost = {}, 0
        for n in order:
            for c, p in options[n]:
                if all(hexdist(p, o, w, h) >= gap for o in placed.values()):
                    placed[n] = p; cost += c; break
            else:
                cost = math.inf; failed = n; break
        if best is None or cost < best[0]:
            best = (cost, placed, None if cost < math.inf else failed)
    return best

if __name__ == '__main__':
    for size in ['Tiny', 'Small', 'Standard', 'Large', 'Huge']:
        w, h, L = civ5_layers(size)
        rows = to_civ1(L, hills_kept=0.07, neighbours=hex_neighbours(w, h))
        anchors = {n: civ5_xy(lat, lon, w, h) for n, _, _, (lat, lon) in CAPITALS}
        for gap in (5, 4):
            cost, placed, failed = place(rows, anchors, gap)
            moved = sorted(((hexdist(placed[n], anchors[n], w), n) for n in placed), reverse=True)[:4] if cost < math.inf else None
            print(f'{size} {w}x{h} gap {gap}:', 'fits' if cost < math.inf else f'does NOT fit (stuck on {failed})', moved or '')
