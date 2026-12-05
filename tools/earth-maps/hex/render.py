"""Hex previews as PNG, pure Python: each pixel takes the nearest hex centre."""
import math, zlib, struct
PAL = {'O': (40, 70, 160), 'G': (60, 170, 50), 'P': (170, 190, 70), 'F': (20, 100, 30), 'D': (225, 205, 140),
       'A': (245, 245, 250), 'R': (70, 140, 230), 'H': (150, 120, 70), 'T': (150, 160, 150), 'M': (100, 80, 70),
       'J': (40, 130, 70), 'S': (60, 130, 120)}
WHITE = (255, 255, 255); EDGE = (30, 30, 30)

def write_png(path, w, h, rows):
    raw = b''.join(b'\x00' + bytes(c for p in r for c in p) for r in rows)
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0))
                           + ch(b'IDAT', zlib.compress(raw, 6)) + ch(b'IEND', b''))

def hex_pixels(grid, s, marks=()):
    """s = pixels per hex width."""
    H, W = len(grid), len(grid[0]); rs = s * math.sqrt(3) / 2
    pw, ph = int((W + 0.5) * s), int(H * rs + s * 0.3)
    out = []
    for py in range(ph):
        j0 = int(py / rs); row = []
        for px in range(pw):
            best = None
            for j in (j0 - 1, j0, j0 + 1):
                if 0 <= j < H:
                    off = 0.5 if j % 2 else 0
                    i = int(px / s - off)
                    for ii in (i, i + 1, i - 1):
                        cx = (ii + 0.5 + off) * s; cy = (j + 0.5) * rs + s * 0.08
                        d = (px - cx) ** 2 + (py - cy) ** 2
                        if best is None or d < best[0]:
                            best = (d, ii % W, j)
            row.append(WHITE if best is None else (EDGE if (best[1], best[2]) in marks else PAL[grid[best[2]][best[1]]]))
        out.append(row)
    return out

def stack(panels, path, gap=12):
    """panels: list of pixel grids, stacked vertically on white."""
    w = max(len(p[0]) for p in panels); rows = []
    for p in panels:
        rows += [r + [WHITE] * (w - len(r)) for r in p] + [[WHITE] * w for _ in range(gap)]
    write_png(path, w, len(rows), rows)
