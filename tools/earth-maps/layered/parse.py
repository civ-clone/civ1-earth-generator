import struct, sys
def load(p):
    b = open(p, 'rb').read()
    ver = b[0] & 15
    w, h = struct.unpack('<II', b[1:9])
    o = 9 + 1 + 4  # players, settings
    n = 8 if ver >= 8 else 7
    lens = struct.unpack('<%dI' % n, b[o:o + 4 * n]); o += 4 * n
    strs = []
    for L in lens:
        strs.append(b[o:o + L]); o += L
    terrains = strs[0].split(b'\0')[:-1]
    features = strs[1].split(b'\0')[:-1]
    plots = []
    for i in range(w * h):
        plots.append(b[o:o + 8]); o += 8
    return w, h, [t.decode() for t in terrains], [f.decode() for f in features], plots
if __name__ == '__main__':
    w, h, T, F, P = load(sys.argv[1])
    water = sum(1 for p in P if T[p[0]] in ('TERRAIN_COAST', 'TERRAIN_OCEAN'))
    print(sys.argv[1].split('/')[-1], w, h, 'land %.0f%%' % (100 - 100 * water / len(P)), T)
