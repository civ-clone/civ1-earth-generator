"""Layered Earth tiles (civ-clone/web-renderer#1555): what a tile is, independent of any rule set's terrain."""
import math
from dataclasses import dataclass, field, replace

BASES = ('ocean', 'coast', 'grass', 'plains', 'desert', 'tundra', 'snow')
RELIEFS = ('flat', 'hills', 'mountains')
COVERS = ('none', 'forest', 'jungle', 'marsh')


@dataclass(frozen=True)
class Tile:
    base: str
    relief: str = 'flat'
    cover: str = 'none'
    river: bool = False        # a river on the tile, as Civ1 and Civ2 have them
    river_edges: frozenset = field(default_factory=frozenset)  # edges a river runs along: 'ne', 'e', 'se', 'sw', 'w', 'nw'
    extras: frozenset = field(default_factory=frozenset)  # 'ice', 'oasis', 'floodplains'

    @property
    def water(self):
        return self.base in ('ocean', 'coast')


# Civ1's letters: what each says about the layers it knows.
CIV1_FLAT = {'G': 'grass', 'P': 'plains', 'D': 'desert', 'T': 'tundra', 'A': 'snow'}
CIV1_RELIEF = {'H': 'hills', 'M': 'mountains'}
CIV1_COVER = {'F': 'forest', 'J': 'jungle', 'S': 'marsh'}


def neighbours_square(x, y, w, h, r):
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if (dx or dy) and 0 <= y + dy < h:
                yield (x + dx) % w, y + dy


def infer_base(letters, x, y, neighbours):
    """What lies under a Hills, Mountains, Forest, Jungle, Swamp or River tile: the commonest flat land around it,
    widening the search, then by latitude."""
    h = len(letters)
    for r in (1, 2, 3):
        counts = {}
        for nx, ny in neighbours(x, y, r):
            c = letters[ny][nx]
            if c in CIV1_FLAT:
                counts[CIV1_FLAT[c]] = counts.get(CIV1_FLAT[c], 0) + 1
        if counts:
            return max(sorted(counts), key=counts.get)
    lat = abs((y + 0.5) / h - 0.5) * 2
    return 'snow' if lat > 0.9 else 'tundra' if lat > 0.75 else 'plains'


def from_civ1(letters, neighbours=None):
    h, w = len(letters), len(letters[0])
    neighbours = neighbours or (lambda x, y, r: neighbours_square(x, y, w, h, r))
    out = []
    for y in range(h):
        row = []
        for x in range(w):
            c = letters[y][x]
            if c == 'O':
                row.append(Tile('ocean'))
            elif c in CIV1_FLAT:
                row.append(Tile(CIV1_FLAT[c]))
            else:
                base = infer_base(letters, x, y, neighbours)
                if c == 'R':
                    row.append(Tile(base if base in ('grass', 'plains', 'desert') else 'grass', river=True))
                elif c in CIV1_RELIEF:
                    row.append(Tile(base, relief=CIV1_RELIEF[c]))
                else:
                    row.append(Tile(base, cover=CIV1_COVER[c]))
        out.append(row)
    return out


def civ1_letter(t):
    """Civ1's one terrain for a tile: mountains, then hills, then cover, then a river, then the base."""
    if t.water:
        return 'O'  # sea ice stays sea: as Arctic it would join the Americas to Eurasia over the pole
    if t.relief == 'mountains':
        return 'M'
    if t.relief == 'hills':
        return 'H'
    if t.cover != 'none':
        return {'forest': 'F', 'jungle': 'J', 'marsh': 'S'}[t.cover]
    # A river along an edge has a bank on each side; Civ1's river is on one tile, so take the bank whose east,
    # north-east or north-west edge it is (one tile per edge, with no gaps along a chain).
    if (t.river or t.river_edges & {'e', 'ne', 'nw'}) and t.base in ('grass', 'plains', 'desert'):
        return 'R'
    return {'grass': 'G', 'plains': 'P', 'desert': 'D', 'tundra': 'T', 'snow': 'A'}[t.base]


def to_civ1(tiles, hills_kept=None, neighbours=None):
    """Civ1's letters. With `hills_kept` (a share of land), only the hills most tied to ranges stay hills; the rest
    drop to whatever is beneath them."""
    h, w = len(tiles), len(tiles[0])
    if hills_kept is not None:
        land = sum(1 for row in tiles for t in row if not t.water)
        hills = [(x, y) for y in range(h) for x in range(w) if tiles[y][x].relief == 'hills']
        def score(x, y):
            s = 0
            for nx, ny in neighbours(x, y, 1):
                r = tiles[ny][nx].relief
                s += 3 if r == 'mountains' else 1 if r == 'hills' else 0
            return s
        ranked = sorted(hills, key=lambda p: (-score(*p), p[1], p[0]))
        keep = set(ranked[:math.floor(hills_kept * land + 0.5)])  # as JavaScript's Math.round
        tiles = [[replace(t, relief='flat') if t.relief == 'hills' and (x, y) not in keep else t
                  for x, t in enumerate(row)] for y, row in enumerate(tiles)]
    return [''.join(civ1_letter(t) for t in row) for row in tiles]
