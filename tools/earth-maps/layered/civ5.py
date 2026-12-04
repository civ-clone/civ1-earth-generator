"""Civ5's Earth maps into layers, re-rowed for odd-r with north at the top."""
import os
from parse import load
from layers import Tile

MAPS = os.path.expanduser("~/Library/Application Support/Steam/steamapps/common/Sid Meier's Civilization V/"
                          "Civilization V.app/Contents/Assets/Assets/Maps")
BASE = {'TERRAIN_GRASS': 'grass', 'TERRAIN_PLAINS': 'plains', 'TERRAIN_DESERT': 'desert', 'TERRAIN_TUNDRA': 'tundra',
        'TERRAIN_SNOW': 'snow', 'TERRAIN_COAST': 'coast', 'TERRAIN_OCEAN': 'ocean'}
COVER = {'FEATURE_FOREST': 'forest', 'FEATURE_JUNGLE': 'jungle', 'FEATURE_MARSH': 'marsh'}
EXTRA = {'FEATURE_ICE': 'ice', 'FEATURE_OASIS': 'oasis', 'FEATURE_FLOOD_PLAINS': 'floodplains'}

def civ5_layers(size):
    w, h, T, F, P = load(f'{MAPS}/Earth_{size}.Civ5Map')
    def tile(p):
        f = F[p[2]] if p[2] != 255 else ''
        return Tile(BASE[T[p[0]]], relief=('flat', 'hills', 'mountains')[p[4]], cover=COVER.get(f, 'none'),
                    river=bool(p[3] & 7), extras=frozenset([EXTRA[f]] if f in EXTRA else []))
    civ5 = [[tile(P[y * w + x]) for x in range(w)] for y in range(h)]  # y = 0 south, odd rows right
    # North up: Civ5's top row becomes row 0. Flipping an even height makes Civ5's shifted rows even, so drop the
    # northernmost row (polar ice) and repeat the southernmost at the bottom: the shifted rows are odd again.
    rows = civ5[::-1][1:] + [civ5[0]]
    return w, h, rows
