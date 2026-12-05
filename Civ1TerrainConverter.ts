import TerrainConverter, {
  ConvertedTile,
} from '@civ-clone/core-terrain-layers/TerrainConverter';
import { LayeredTile, isWater } from '@civ-clone/core-terrain-layers/Layers';
import Arctic from '@civ-clone/base-terrain-arctic/Arctic';
import Desert from '@civ-clone/base-terrain-desert/Desert';
import Forest from '@civ-clone/base-terrain-forest/Forest';
import Grassland from '@civ-clone/base-terrain-grassland/Grassland';
import Hills from '@civ-clone/base-terrain-hills/Hills';
import { ITopology } from '@civ-clone/core-world/Topology';
import Jungle from '@civ-clone/base-terrain-jungle/Jungle';
import LayeredMap, {
  tileCoordinates,
} from '@civ-clone/core-terrain-layers/LayeredMap';
import Mountains from '@civ-clone/base-terrain-mountains/Mountains';
import Ocean from '@civ-clone/base-terrain-ocean/Ocean';
import Plains from '@civ-clone/base-terrain-plains/Plains';
import River from '@civ-clone/base-terrain-river/River';
import Swamp from '@civ-clone/base-terrain-swamp/Swamp';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tundra from '@civ-clone/base-terrain-tundra/Tundra';

/**
 * A river along an edge has a bank on each side, but Civilization's River is a whole tile, so only one bank becomes
 *  River: the tile whose edge it is in one of these directions, which picks one tile per edge with no gaps along a
 *  river.
 */
const riverBanks: { [topologyId: string]: string[] } = {
  square: ['n', 'e'],
  'staggered-iso': ['ne', 'nw'],
  'hex-odd-r': ['e', 'ne', 'nw'],
};

const bases: { [base: string]: typeof Terrain } = {
  grassland: Grassland,
  plains: Plains,
  desert: Desert,
  tundra: Tundra,
  snow: Arctic,
};

/**
 * Civilization's terrain for layered tiles, one terrain per tile and no features: mountains, then hills, then what
 *  grows there, then a river on grassland, plains or desert, then the land beneath. Sea ice stays sea, as Arctic it
 *  would join the Americas to Eurasia over the pole.
 *
 * Hills grow little in Civilization, so only the share of land in `hillsKept` stays hills (7% by default, about the
 *  share the original Earth has), the hills with the most mountains and hills around them first; the rest are the
 *  land beneath them.
 */
export class Civ1TerrainConverter extends TerrainConverter {
  private _hillsKept: number;

  constructor(hillsKept: number = 0.07) {
    super();

    this._hillsKept = hillsKept;
  }

  convert(
    map: LayeredMap,
    tiles: LayeredTile[],
    topology: ITopology
  ): ConvertedTile[] {
    const banks = riverBanks[map.topologyId] ?? [],
      hills = this.hills(map, tiles, topology);

    return tiles.map((tile, index) => ({
      terrain: new (this.terrain(tile, hills.has(index), banks))(),
      features: [],
    }));
  }

  /** The tiles, by index, that stay hills. */
  private hills(
    map: LayeredMap,
    tiles: LayeredTile[],
    topology: ITopology
  ): Set<number> {
    const land = tiles.filter((tile) => !isWater(tile)).length,
      score = (index: number): number => {
        const [x, y] = tileCoordinates(index, map.width);

        return topology.directions().reduce((total, direction) => {
          const neighbour = topology.neighbour(x, y, direction);

          if (neighbour === null) {
            return total;
          }

          const [nx, ny] = neighbour,
            { relief } = tiles[ny * map.width + nx];

          return (
            total + (relief === 'mountains' ? 3 : relief === 'hills' ? 1 : 0)
          );
        }, 0);
      },
      ranked = tiles
        .map((tile, index) => [tile, index] as const)
        .filter(([tile]) => tile.relief === 'hills')
        .map(([, index]) => [index, score(index)] as const)
        .sort(([a, scoreA], [b, scoreB]) => scoreB - scoreA || a - b);

    return new Set(
      ranked
        .slice(0, Math.round(this._hillsKept * land))
        .map(([index]) => index)
    );
  }

  private terrain(
    tile: LayeredTile,
    keepHills: boolean,
    banks: string[]
  ): typeof Terrain {
    if (isWater(tile)) {
      return Ocean;
    }

    if (tile.relief === 'mountains') {
      return Mountains;
    }

    if (tile.relief === 'hills' && keepHills) {
      return Hills;
    }

    if (tile.cover !== 'none') {
      return { forest: Forest, jungle: Jungle, marsh: Swamp }[tile.cover];
    }

    if (
      (tile.river ||
        tile.riverEdges.some((direction) => banks.includes(direction))) &&
      ['grassland', 'plains', 'desert'].includes(tile.base)
    ) {
      return River;
    }

    return bases[tile.base];
  }
}

export default Civ1TerrainConverter;
