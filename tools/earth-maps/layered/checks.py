from collections import deque
from civ5 import civ5_layers, odd_r_step
from layers import to_civ1
from hexgrid import hex_neighbours
for size in ['Standard', 'Huge']:
    w, h, L = civ5_layers(size)
    water = lambda x, y: L[y][x].water
    mism = sum(water(x, y) != water(*odd_r_step(x, y, d, w)) for y in range(h - 1) for x in range(w) for d in ('se', 'sw'))
    letters = to_civ1(L, hills_kept=0.07, neighbours=hex_neighbours(w, h))
    near = hex_neighbours(w, h)
    def comps(grid, wrapy):
        seen = {}; sizes = []
        for y in range(h):
            for x in range(w):
                if grid[y][x] != 'O' and (x, y) not in seen:
                    q = deque([(x, y)]); seen[(x, y)] = len(sizes); n = 0
                    while q:
                        p = q.popleft(); n += 1
                        for nb in near(*p, 1):
                            if grid[nb[1]][nb[0]] != 'O' and nb not in seen:
                                seen[nb] = len(sizes); q.append(nb)
                    sizes.append(n)
        return sorted(sizes, reverse=True)
    ice = sum(1 for r in L for t in r if t.water and 'ice' in t.extras)
    print(size, 'land/water mismatches', mism, '| sea-ice tiles', ice, '| largest landmasses with sea ice as Arctic', comps(letters, False)[:5])
    noice = [''.join('O' if L[y][x].water else c for x, c in enumerate(r)) for y, r in enumerate(letters)]
    print('   ... with sea ice left as ocean', comps(noice, False)[:5])
