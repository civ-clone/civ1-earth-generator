import { civ5EarthGeneratorId, earthGeneratorId } from './EarthMap';
import { TerrainConverterRegistry } from '@civ-clone/core-terrain-layers/TerrainConverterRegistry';
import Generator from '@civ-clone/core-world-generator/Generator';
import Terrain from '@civ-clone/core-terrain/Terrain';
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
export declare class Earth extends Generator {
  private _map;
  private _terrainConverterRegistry;
  /**
   * What a world made by this generator records (`World#generatorId()`), and which of the Earths it lays out:
   *  `id()` says the same.
   */
  static generatorId(): string;
  constructor(
    height?: number,
    width?: number,
    options?: {
      [key: string]: any;
    },
    terrainConverterRegistry?: TerrainConverterRegistry
  );
  private static mapFor;
  id(): string;
  generate(): Promise<Terrain[]>;
}
/** Civilization V's Earth, on the hexagonal grid only, in its own sizes (`hexEarthMaps`). */
export declare class Civ5Earth extends Earth {
  static generatorId(): string;
}
export { civ5EarthGeneratorId, earthGeneratorId };
export default Earth;
