"""Odd-r hex rows as core-world's HexOddRTopology stores them: y = 0 at the top, odd rows half a hex right."""
import math

def hex_neighbours(w, h):
    def step(x, y):
        odd = y % 2
        for dx, dy in ((1, 0), (-1, 0), (odd, -1), (odd - 1, -1), (odd, 1), (odd - 1, 1)):
            if 0 <= y + dy < h:
                yield (x + dx) % w, y + dy
    def within(x, y, r):
        seen = {(x, y)}; ring = [(x, y)]
        for _ in range(r):
            ring = [n for p in ring for n in step(*p) if n not in seen and not seen.add(n)]
        return [p for p in seen if p != (x, y)]
    return within

def centre(x, y):
    """Centre in units of one hex's width; rows are sqrt(3)/2 apart."""
    return x + 0.5 + (0.5 if y % 2 else 0), (y + 0.5) * math.sqrt(3) / 2
