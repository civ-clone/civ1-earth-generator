import { EarthStartPlaceRegistry } from '@civ-clone/core-world-generator/EarthStartPlaceRegistry';
import Civilization from '@civ-clone/core-civilization/Civilization';
import CivilizationStartTile from './CivilizationStartTile';
import CivilizationStartTileRegistry from './CivilizationStartTileRegistry';
import EarthStartTileByPlace from './EarthStartTileByPlace';
/**
 * The start tiles on the Earth: each civilization's registered here, and then, for a civilization with none, its start
 *  by place (`EarthStartPlace`, registered with `earthStartPlaces`, @civ-clone/core-world-generator's), as an
 *  `EarthStartTileByPlace`. With no place registered, it's exactly the start tiles registered.
 */
export declare class EarthStartTileRegistry extends CivilizationStartTileRegistry {
  private _earthStartPlaces;
  private _byPlace;
  constructor(earthStartPlaces?: EarthStartPlaceRegistry);
  /** The start tiles registered here, on the Earth. */
  registered(): CivilizationStartTile[];
  /** The start tiles by place, for each civilization registered with a place and no start tile here, in order. */
  byPlace(): EarthStartTileByPlace[];
  /** Every start tile on the Earth: those registered, then those by place (`byPlace`). */
  entries(): CivilizationStartTile[];
  getByCivilization(
    CivilizationType: typeof Civilization
  ): CivilizationStartTile;
  private startTileForPlace;
}
export declare const instance: EarthStartTileRegistry;
export default EarthStartTileRegistry;
