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
 *  @civ-clone/core-world-generator), for a civilization with no start tile of its own on the map
 *  (`EarthStartTileRegistry`, which works out every start by place on a world together, in order, and remembers them).
 *
 * On each map: the place's override for it (`overrideOn`), unless that's off the map or on another start, placed as
 *  given; or else (`searchOn`) land within 6 steps of the place (`lib/earthLocation`), not Arctic or a polar row, as
 *  far as it can from every other start: on the land joined to the nearest land (through the ice too) 4 then 3 steps
 *  away, preferring there Grassland, Plains or River with room around it; then across the sea 4 then 3 steps away; and
 *  only then the same 2 then 1 step away: nearest first, then the shortest distance, then the grid's order. No random
 *  number is drawn, so a world always gives the same start. `null` when the world isn't one of the Earths, or there's
 *  no land free within reach.
 */
export declare class EarthStartTileByPlace extends EarthStartTile {
  private _place;
  private _resolve;
  /**
   * @param place
   * @param resolve gives this start on a world: the registry's `startTileByPlaceOn`.
   */
  constructor(
    place: EarthStartPlace,
    resolve: (startTile: EarthStartTileByPlace, world: World) => Tile | null
  );
  place(): EarthStartPlace;
  startTileForMapOrNull(world: World): Tile | null;
  /** The place's override for `world`'s map, or `null` when it has none, or it's off the map or on one of `others`. */
  overrideOn(world: World, others: Tile[]): Tile | null;
  /**
   * The land nearest the place on `world`, kept away from `others`, as described above. It looks first on the land
   *  joined to the nearest land (through the ice too, not across the sea) at 4 then 3 steps from the others, preferring
   *  there Grassland, Plains or River with room around it (at least half the squares within 2 steps land, not Arctic),
   *  then Grassland, Plains or River, then any of it; then across the sea at 4 then 3 steps; and only then the same at
   *  2 then 1 step.
   */
  searchOn(world: World, others: Tile[]): Tile | null;
}
export default EarthStartTileByPlace;
