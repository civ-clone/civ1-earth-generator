import Arctic from '@civ-clone/base-terrain-arctic/Arctic';
import Desert from '@civ-clone/base-terrain-desert/Desert';
import EarthMap, { civ5EarthGeneratorId, earthGeneratorId } from './EarthMap';
import HexEarthMap from './HexEarthMap';
import {
  TerrainConverterRegistry,
  instance as terrainConverterRegistryInstance,
} from '@civ-clone/core-terrain-layers/TerrainConverterRegistry';
import Civ1TerrainConverter from './Civ1TerrainConverter';
import { decodeLayeredMap } from '@civ-clone/core-terrain-layers/LayeredMap';
import { getHexEarthMap } from './HexEarthMaps';
import Forest from '@civ-clone/base-terrain-forest/Forest';
import Generator from '@civ-clone/core-world-generator/Generator';
import { getEarthMap } from './EarthMaps';
import Grassland from '@civ-clone/base-terrain-grassland/Grassland';
import Hills from '@civ-clone/base-terrain-hills/Hills';
import Jungle from '@civ-clone/base-terrain-jungle/Jungle';
import Mountains from '@civ-clone/base-terrain-mountains/Mountains';
import Ocean from '@civ-clone/base-terrain-ocean/Ocean';
import Plains from '@civ-clone/base-terrain-plains/Plains';
import River from '@civ-clone/base-terrain-river/River';
import Swamp from '@civ-clone/base-terrain-swamp/Swamp';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tundra from '@civ-clone/base-terrain-tundra/Tundra';

type StringTerrain =
  | 'A'
  | 'D'
  | 'F'
  | 'G'
  | 'H'
  | 'J'
  | 'M'
  | 'O'
  | 'P'
  | 'R'
  | 'S'
  | 'T';

type TerrainLookup = { [key in StringTerrain]: typeof Terrain };

const terrainLookup: TerrainLookup = {
  A: Arctic,
  D: Desert,
  F: Forest,
  G: Grassland,
  H: Hills,
  J: Jungle,
  M: Mountains,
  O: Ocean,
  P: Plains,
  R: River,
  S: Swamp,
  T: Tundra,
};

/**
 * The Earth, in each size `earthMaps` has on the square grid, and in Civilization V's sizes on the hexagonal grid
 *  (`hexEarthMaps`): the grid is the `topology` or `topologyId` option, as for any `Generator`. A size without a map of
 *  its own gets the original 80 x 50 map on the square grid and the Standard 80 x 52 on the hexagonal grid, so
 *  `width()` and `height()` report the size actually generated.
 *
 * The hexagonal maps are in layers that belong to no rule set (`@civ-clone/core-terrain-layers`): the active
 *  `TerrainConverter` (`TerrainConverterRegistry`) turns them into terrain, or Civilization's (`Civ1TerrainConverter`)
 *  when none is registered. A `Generator` only makes terrain, so any features a converter gives are left out.
 */
export class Earth extends Generator {
  private _map: EarthMap | HexEarthMap;
  private _terrainConverterRegistry: TerrainConverterRegistry;

  /**
   * What a world made by this generator records (`World#generatorId()`), and which of the Earths it lays out:
   *  `id()` says the same.
   */
  static generatorId(): string {
    return earthGeneratorId;
  }

  constructor(
    height: number = 50,
    width: number = 80,
    options: { [key: string]: any } = {},
    terrainConverterRegistry: TerrainConverterRegistry = terrainConverterRegistryInstance
  ) {
    // A topology from an older core-world may not say its id, so `topologyId` must say it.
    if (
      options.topology !== undefined &&
      typeof options.topology.id !== 'function' &&
      options.topologyId === undefined
    ) {
      throw new TypeError(
        "Earth: the topology given doesn't say its id, so the 'topologyId' option must."
      );
    }

    const topologyId: string =
        (typeof options.topology?.id === 'function'
          ? options.topology.id()
          : undefined) ??
        options.topologyId ??
        'square',
      generatorId = (new.target as typeof Earth).generatorId(),
      map = Earth.mapFor(topologyId, generatorId, width, height),
      [mapWidth, mapHeight] =
        'terrain' in map
          ? [map.width, map.height]
          : [map.map.width, map.map.height];

    // A topology given is used as it is, and can't say its size, so the size asked for must be one the Earth has: one
    //  it falls back from would leave the topology the wrong size for the map.
    if (
      options.topology !== undefined &&
      (width !== mapWidth || height !== mapHeight)
    ) {
      throw new TypeError(
        `Earth: a topology is given for ${width} x ${height}, but the Earth there is ${mapWidth} x ${mapHeight}.`
      );
    }

    super(mapHeight, mapWidth, options);

    this._map = map;
    this._terrainConverterRegistry = terrainConverterRegistry;
  }

  private static mapFor(
    topologyId: string,
    generatorId: string,
    width: number,
    height: number
  ): EarthMap | HexEarthMap {
    if (topologyId === 'hex-odd-r') {
      return getHexEarthMap(generatorId, width, height);
    }

    if (topologyId === 'square' && generatorId === earthGeneratorId) {
      return getEarthMap(width, height);
    }

    throw new TypeError(
      `Earth: there's no ${
        generatorId === civ5EarthGeneratorId ? "Civilization V's " : ''
      }Earth ('${generatorId}') on the '${topologyId}' grid.`
    );
  }

  id(): string {
    return (this.constructor as typeof Earth).generatorId();
  }

  async generate(): Promise<Terrain[]> {
    const map = this._map;

    if ('terrain' in map) {
      return (
        Array.from(map.terrain.replace(/\n/g, '')) as StringTerrain[]
      ).map((terrainId) => new terrainLookup[terrainId]());
    }

    const topology = this.topology(),
      converted =
        this._terrainConverterRegistry.active() === null
          ? new Civ1TerrainConverter().convert(
              map.map,
              decodeLayeredMap(map.map, topology),
              topology
            )
          : this._terrainConverterRegistry.convert(map.map, topology);

    return converted.map(({ terrain }) => terrain);
  }
}

/** Civilization V's Earth, on the hexagonal grid only, in its own sizes (`hexEarthMaps`). */
export class Civ5Earth extends Earth {
  static generatorId(): string {
    return civ5EarthGeneratorId;
  }
}

export { civ5EarthGeneratorId, earthGeneratorId };

export default Earth;
