import CivilizationStartTile, { Coordinates } from './CivilizationStartTile';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';
/**
 * Start `Tile`s keyed by map, as `earthMapKey` gives it: by size on the square grid (`'80x50'`), and by grid, Earth and
 *  size on another (`'hex-odd-r/civ5/80x52'`).
 */
export type StartTilesBySize = {
  [size: string]: Coordinates;
};
export declare class EarthStartTile extends CivilizationStartTile {
  private _startTiles;
  constructor(
    CivilizationType: typeof Civilization,
    startTiles: StartTilesBySize
  );
  startTiles(): StartTilesBySize;
  /**
   * The start `Tile` on `world`'s map. On the square grid, a size without one of its own falls back to the original
   *  80 x 50 map's; on another grid, where that would be anywhere, it throws a `TypeError`.
   */
  startTileForMap(world: World): Tile;
}
export default EarthStartTile;
