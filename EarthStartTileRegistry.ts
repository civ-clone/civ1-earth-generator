import {
  EarthStartPlaceRegistry,
  instance as earthStartPlaceRegistryInstance,
} from '@civ-clone/core-world-generator/EarthStartPlaceRegistry';
import Civilization from '@civ-clone/core-civilization/Civilization';
import CivilizationStartTile from './CivilizationStartTile';
import CivilizationStartTileRegistry from './CivilizationStartTileRegistry';
import Earth from './Earth';
import EarthStartPlace from '@civ-clone/core-world-generator/EarthStartPlace';
import EarthStartTile from './EarthStartTile';
import EarthStartTileByPlace from './EarthStartTileByPlace';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';

/**
 * The start tiles on the Earth: each civilization's registered here, and then, for a civilization with none, its start
 *  by place (`EarthStartPlace`, registered with `earthStartPlaces`, @civ-clone/core-world-generator's), as an
 *  `EarthStartTileByPlace`. With no place registered, it's exactly the start tiles registered.
 */
export class EarthStartTileRegistry extends CivilizationStartTileRegistry {
  private _earthStartPlaces: EarthStartPlaceRegistry;
  private _byPlace: WeakMap<EarthStartPlace, EarthStartTileByPlace> =
    new WeakMap();

  constructor(
    earthStartPlaces: EarthStartPlaceRegistry = earthStartPlaceRegistryInstance
  ) {
    super();

    this._earthStartPlaces = earthStartPlaces;
  }

  /** The start tiles registered here, on the Earth. */
  registered(): CivilizationStartTile[] {
    return super
      .entries()
      .filter((startTile) => startTile.mapGenerator() === Earth);
  }

  /** The start tiles by place, for each civilization registered with a place and no start tile here, in order. */
  byPlace(): EarthStartTileByPlace[] {
    const registered = this.registered().map((startTile) =>
        startTile.civilizationType()
      ),
      seen = new Set<typeof Civilization>();

    return this._earthStartPlaces
      .entries()
      .reverse()
      .filter((place) => {
        const CivilizationType = place.civilizationType();

        if (
          registered.includes(CivilizationType) ||
          seen.has(CivilizationType)
        ) {
          return false;
        }

        seen.add(CivilizationType);

        return true;
      })
      .reverse()
      .map((place) => this.startTileForPlace(place));
  }

  /** Every start tile on the Earth: those registered, then those by place (`byPlace`). */
  entries(): CivilizationStartTile[] {
    return [...this.registered(), ...this.byPlace()];
  }

  getByCivilization(
    CivilizationType: typeof Civilization
  ): CivilizationStartTile {
    try {
      return super.getByCivilization(CivilizationType);
    } catch (e) {
      const startTile = this.byPlace().find(
        (startTile) => startTile.civilizationType() === CivilizationType
      );

      if (startTile === undefined) {
        throw e;
      }

      return startTile;
    }
  }

  private startTileForPlace(place: EarthStartPlace): EarthStartTileByPlace {
    let startTile = this._byPlace.get(place);

    if (startTile === undefined) {
      // Kept away from every start tile registered and every start by place before it.
      startTile = new EarthStartTileByPlace(place, (world: World): Tile[] => {
        const byPlace = this.byPlace(),
          before = byPlace.slice(0, byPlace.indexOf(startTile!));

        return [...this.registered(), ...before]
          .map((other) =>
            other instanceof EarthStartTile
              ? other.startTileForMapOrNull(world)
              : world.topologyId() === 'square'
              ? other.startTileForMap(world)
              : null
          )
          .filter((tile): tile is Tile => tile !== null);
      });

      this._byPlace.set(place, startTile);
    }

    return startTile;
  }
}

export const instance: EarthStartTileRegistry = new EarthStartTileRegistry();

export default EarthStartTileRegistry;
