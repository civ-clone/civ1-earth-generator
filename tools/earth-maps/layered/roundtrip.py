import re, sys
import os
MAPS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'Maps')
from layers import from_civ1, to_civ1
ok = True
for s in ['80x50', '104x65', '128x80']:
    t = open(f'{MAPS_DIR}/Earth{s}.ts').read()
    rows = re.search(r'terrain: `([^`]*)`', t).group(1).split()
    back = to_civ1(from_civ1(rows))
    diff = sum(a != b for r1, r2 in zip(rows, back) for a, b in zip(r1, r2))
    print(s, 'round trip differences:', diff); ok &= diff == 0
sys.exit(0 if ok else 1)
