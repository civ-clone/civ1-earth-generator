import EarthStartPlace from '@civ-clone/core-world-generator/EarthStartPlace';
import EarthStartTile from './EarthStartTile';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';
/** How far from the place a start is looked for, in steps on the world's grid. */
export declare const reach = 6;
/** How far from every other start it's kept, in steps, if it can be: then less, but never on one. */
export declare const spacings: number[];
/**
 * A civilization's start on this package's Earths from where it is on the real Earth (`EarthStartPlace`, from
 *  @civ-clone/core-world-generator), for a civilization with no start tile of its own (`EarthStartTileRegistry`).
 *
 * On each map, the place's override for it, or the land nearest the place (`lib/earthLocation`), not Arctic or a polar
 *  row, at least 4 steps from
 *  every start `others` gives, then 3, 2 or 1, within 6 steps: nearest first, then the shortest distance, then the
 *  grid's order. No random number is drawn, so a world always gives the same start. `null` when the world isn't one of
 *  the Earths, or there's no land free within reach.
 */
export declare class EarthStartTileByPlace extends EarthStartTile {
  private _place;
  private _others;
  constructor(place: EarthStartPlace, others: (world: World) => Tile[]);
  place(): EarthStartPlace;
  startTileForMapOrNull(world: World): Tile | null;
}
export default EarthStartTileByPlace;
