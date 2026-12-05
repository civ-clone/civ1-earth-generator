import re
def stats(rows):
    h = len(rows); band = rows[h // 10:h - h // 10]; cells = ''.join(band)
    land = [c for c in cells if c != 'O']
    pct = lambda s: 100 * sum(c in s for c in land) / len(land)
    runs = [min(max((len(m) for m in re.findall('O+', r * 2)), default=0), len(r)) for r in band]
    return (f'land {100 * len(land) / len(cells):.0f}% · good (G/P/R) {pct("GPR"):.0f}% · hills {pct("H"):.0f}% · '
            f'mountains {pct("M"):.0f}% · forest/jungle/swamp {pct("FJS"):.0f}% · poor (D/T/A) {pct("DTA"):.0f}% · '
            f'widest ocean {100 * sorted(runs)[len(runs) // 2] / len(band[0]):.0f}%')
