import Civilization from '@civ-clone/core-civilization/Civilization';
import { Coordinates } from './CivilizationStartTile';
import LayeredMap from '@civ-clone/core-terrain-layers/LayeredMap';

/**
 * One size of an Earth on the hexagonal grid, in Civilization V's sizes. `map` is in layers that belong to no rule set
 *  (`@civ-clone/core-terrain-layers`), which a rule set's `TerrainConverter` turns into its own terrain.
 */
export interface HexEarthMap {
  /**
   * Which Earth this is, as the generator that lays it out says (`Earth#id()`): Civilization's own, sampled at the
   *  centre of each hex (`earthGeneratorId`), or Civilization V's (`civ5EarthGeneratorId`), which has less land and
   *  more of it rough.
   */
  generatorId: string;
  map: LayeredMap;
  startTiles: [typeof Civilization, Coordinates][];
}

export default HexEarthMap;
