import { EarthStartPlaceRegistry } from '@civ-clone/core-world-generator/EarthStartPlaceRegistry';
import Civilization from '@civ-clone/core-civilization/Civilization';
import CivilizationStartTile from './CivilizationStartTile';
import CivilizationStartTileRegistry from './CivilizationStartTileRegistry';
import EarthStartTileByPlace from './EarthStartTileByPlace';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';
/**
 * The start tiles on the Earth: each civilization's registered here, and then a start by place (`EarthStartPlace`,
 *  registered with `earthStartPlaces`, @civ-clone/core-world-generator's) for each civilization with one, as an
 *  `EarthStartTileByPlace`. A civilization's start by place is used on a map where it has no start tile of its own.
 *  With no place registered, it's exactly the start tiles registered.
 */
export declare class EarthStartTileRegistry extends CivilizationStartTileRegistry {
  private _earthStartPlaces;
  private _byPlace;
  private _startsByPlace;
  constructor(earthStartPlaces?: EarthStartPlaceRegistry);
  /** The start tiles registered here, on the Earth. */
  registered(): CivilizationStartTile[];
  /** The start tiles by place, one for each civilization with a place (the last registered for it), in order. */
  byPlace(): EarthStartTileByPlace[];
  /** Every start tile on the Earth: those registered, then those by place (`byPlace`). */
  entries(): CivilizationStartTile[];
  getByCivilization(
    CivilizationType: typeof Civilization
  ): CivilizationStartTile;
  /** The civilization's own start tile on `world`, or else its start by place there. */
  getStartTileByCivilizationAndWorld(
    CivilizationType: typeof Civilization,
    world: World
  ): Tile;
  /**
   * `startTile`'s start on `world`: none where its civilization has a start tile of its own; otherwise its override,
   *  kept off every start tile registered and every override before it, or else its search, kept away from those and
   *  every start by place searched before it. They're worked out together for a world, once for
   *  each change to either registry.
   */
  startTileByPlaceOn(
    startTile: EarthStartTileByPlace,
    world: World
  ): Tile | null;
  private startTileForPlace;
}
export declare const instance: EarthStartTileRegistry;
export default EarthStartTileRegistry;
