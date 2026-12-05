"""Civ5's Earth maps into layers, in core-world's odd-r rows with north at the top."""
import os, math
from parse import load
from layers import Tile

MAPS = os.path.expanduser("~/Library/Application Support/Steam/steamapps/common/Sid Meier's Civilization V/"
                          "Civilization V.app/Contents/Assets/Assets/Maps")
BASE = {'TERRAIN_GRASS': 'grass', 'TERRAIN_PLAINS': 'plains', 'TERRAIN_DESERT': 'desert', 'TERRAIN_TUNDRA': 'tundra',
        'TERRAIN_SNOW': 'snow', 'TERRAIN_COAST': 'coast', 'TERRAIN_OCEAN': 'ocean'}
COVER = {'FEATURE_FOREST': 'forest', 'FEATURE_JUNGLE': 'jungle', 'FEATURE_MARSH': 'marsh'}
EXTRA = {'FEATURE_ICE': 'ice', 'FEATURE_OASIS': 'oasis', 'FEATURE_FLOOD_PLAINS': 'floodplains'}
# A plot's river bits (CvWorldBuilderMapLoader: W_OF_RIVER, NW_OF_RIVER, NE_OF_RIVER), as the edge each puts a river
# on in Civ5's own frame (y up), then that edge once the map is flipped north up.
RIVER_BITS = ((1, 'e'), (2, 'ne'), (4, 'nw'))  # Civ5's east, south-east and south-west edges
OPPOSITE = {'e': 'w', 'w': 'e', 'ne': 'sw', 'sw': 'ne', 'nw': 'se', 'se': 'nw'}


def odd_r_step(x, y, d, w):
    odd = y % 2
    dx, dy = {'e': (1, 0), 'w': (-1, 0), 'ne': (odd, -1), 'nw': (odd - 1, -1), 'se': (odd, 1), 'sw': (odd - 1, 1)}[d]
    return (x + dx) % w, y + dy  # y may leave the map: the caller wraps it, as the topology does


def civ5_layers(size):
    w, h, T, F, P = load(f'{MAPS}/Earth_{size}.Civ5Map')
    # North up: Civ5's row y becomes row h - 1 - y. Civ5 shifts its odd rows right, which with an even height become
    # the even rows; moving the whole map half a hex left turns that into odd-r without losing a tile: the even rows
    # keep their columns and each odd row moves one column left (on a cylinder).
    def at(x, y):
        cy = h - 1 - y
        return P[cy * w + ((x + 1) % w if y % 2 else x)]
    rows, edges = [], {}
    for y in range(h):
        row = []
        for x in range(w):
            p = at(x, y); f = F[p[2]] if p[2] != 255 else ''
            row.append(Tile(BASE[T[p[0]]], relief=('flat', 'hills', 'mountains')[p[4]], cover=COVER.get(f, 'none'),
                            extras=frozenset([EXTRA[f]] if f in EXTRA else [])))
            for bit, d in RIVER_BITS:
                if p[3] & bit:
                    edges.setdefault((x, y), set()).add(d)
                    nx, ny = odd_r_step(x, y, d, w)
                    # core-world's createTopology wraps north to south on an even height, as Civ5's all are: the
                    # tile across the edge holds it too, so both banks name the river.
                    edges.setdefault((nx, ny % h), set()).add(OPPOSITE[d])
        rows.append(row)
    from dataclasses import replace
    rows = [[replace(t, river_edges=frozenset(edges.get((x, y), ()))) for x, t in enumerate(r)] for y, r in enumerate(rows)]
    return w, h, rows


def merc(a):
    return math.log(math.tan(math.pi / 4 + math.radians(a) / 2))


def civ5_xy(lat, lon, w, h, lon0=-168, latS=-58, latN=71):
    """Where (lat, lon) is on a Civ5 Earth map in our odd-r frame: fitted to Natural Earth land on Standard,
    a Mercator latitude from 58° S to 71° N and longitude from 168° W."""
    v = (merc(lat) - merc(latS)) / (merc(latN) - merc(latS)) * h - 0.5   # Civ5 rows, south first
    y = round(h - 1 - v)
    u = ((lon - lon0) % 360) / 360 * w - 0.5 - (0.5 if (h - 1 - y) % 2 else 0)  # Civ5 columns
    x = round(u) % w
    return ((x - 1) % w if y % 2 else x), y
