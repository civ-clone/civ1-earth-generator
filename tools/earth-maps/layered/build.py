import sys
from layers import from_civ1, to_civ1
from hexgrid import hex_neighbours
from civ5 import civ5_layers
from hexify import hexify, load_square
from render import hex_pixels, stack
from stats import stats

size = sys.argv[1] if len(sys.argv) > 1 else 'Standard'
ours_dims = {'Standard': (74, 54), 'Large': (97, 70), 'Huge': (119, 86)}[size]
w, h, civ5 = civ5_layers(size)
near5 = hex_neighbours(w, h)
a = to_civ1(civ5)
ours_square = load_square('80x50' if size == 'Standard' else '128x80')
ours_square_stats = stats(ours_square)
b = to_civ1(civ5, hills_kept=0.07, neighbours=near5)
c = hexify(load_square('128x80'), *ours_dims)
nearc = hex_neighbours(*ours_dims)
assert to_civ1(from_civ1(c, neighbours=nearc)) == c, 'hex round trip'
report = [f'Civ5 {size} {w}x{h}, every hill kept: ' + stats(a),
          f'Civ5 {size} {w}x{h}, hills thinned to 7% of land: ' + stats(b),
          f'Our Earth on hex {ours_dims[0]}x{ours_dims[1]}: ' + stats(c),
          f'(Our square Earth for reference: ' + ours_square_stats + ')']
print('\n'.join(report))
s = 10
stack([hex_pixels(a, s), hex_pixels(b, s), hex_pixels(c, s * w / ours_dims[0])], f'preview-{size}.png')
open(f'civ1-hex-{size}.txt', 'w').write('\n'.join(['# civ5 thinned'] + b + ['# ours'] + c) + '\n')
