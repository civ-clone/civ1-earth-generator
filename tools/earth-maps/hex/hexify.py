"""Our square Earth sampled at hex centres, keeping its landmasses apart."""
import math, os, re
from collections import Counter, deque
from hexgrid import hex_neighbours, centre

MAPS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'Maps')

def load_square(size):
    t = open(f'{MAPS_DIR}/Earth{size}.ts').read()
    return re.search(r'terrain: `([^`]*)`', t).group(1).split()

def components(rows):
    h, w = len(rows), len(rows[0]); comp = {}; n = 0
    for y in range(h):
        for x in range(w):
            if rows[y][x] != 'O' and (x, y) not in comp:
                n += 1; comp[(x, y)] = n; q = deque([(x, y)])
                while q:
                    a, b = q.popleft()
                    for dx in (-1, 0, 1):
                        for dy in (-1, 0, 1):
                            p = ((a + dx) % w, b + dy)
                            if 0 <= p[1] < h and rows[p[1]][p[0]] != 'O' and p not in comp:
                                comp[p] = n; q.append(p)
    return comp

def hexify(rows, W, H, K=7):
    sh, sw = len(rows), len(rows[0])
    sx = sw / W                       # square tiles per hex width
    sy = sh / (H * math.sqrt(3) / 2)  # square tiles per hex unit vertically
    comp = components(rows)
    r = 1 / math.sqrt(3)              # hex circumradius, in hex widths
    grid = [['O'] * W for _ in range(H)]; frac = {}; owner = {}
    for j in range(H):
        for i in range(W):
            cx, cy = centre(i, j)
            samples = []
            for a in range(K):
                for b in range(K):
                    px = cx + (a + 0.5) / K - 0.5; py = cy + ((b + 0.5) / K - 0.5) * 2 * r
                    dx, dy = abs(px - cx), abs(py - cy)
                    if dx <= 0.5 and dy <= r - dx * r:  # inside the pointy-topped hex
                        X, Y = int(px * sx) % sw, min(sh - 1, int(py * sy))
                        samples.append((rows[Y][X], comp.get((X, Y))))
            land = [s for s in samples if s[0] != 'O']
            f = len(land) / len(samples); frac[(i, j)] = f
            if f >= 0.5:
                letters = Counter(c for c, _ in land)
                rivers = letters.pop('R', 0)
                grid[j][i] = 'R' if rivers >= 0.2 * len(land) or not letters else letters.most_common(1)[0][0]
                owner[(i, j)] = Counter(k for _, k in land).most_common(1)[0][0]
    near = hex_neighbours(W, H)
    changed = True
    while changed:  # land that would join two landmasses goes back to sea, unless it's its landmass's last tile
        changed = False
        for p, k in list(owner.items()):
            for q in near(*p, 1):
                if q in owner and owner[q] != k:
                    weak = p if frac[p] < frac[q] else q
                    if sum(1 for v in owner.values() if v == owner[weak]) > 1:
                        grid[weak[1]][weak[0]] = 'O'; del owner[weak]; changed = True
                    break
            if changed: break
    return [''.join(r) for r in grid]
