import Civilization from '@civ-clone/core-civilization/Civilization';
import { Coordinates } from './CivilizationStartTile';
import LayeredMap from '@civ-clone/core-terrain-layers/LayeredMap';

/**
 * Which Earth a hexagonal map is: Civilization's own, sampled at the centre of each hex (`civilization`), or
 *  Civilization V's (`civ5`), which has less land and more of it rough.
 */
export type HexEarthVariant = 'civilization' | 'civ5';

/**
 * One size of an Earth on the hexagonal grid, in Civilization V's sizes. `map` is in layers that belong to no rule set
 *  (`@civ-clone/core-terrain-layers`), which a rule set's `TerrainConverter` turns into its own terrain.
 */
export interface HexEarthMap {
  key: HexEarthVariant;
  map: LayeredMap;
  startTiles: [typeof Civilization, Coordinates][];
}

export default HexEarthMap;
