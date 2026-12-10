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

type StartsByPlace = {
  registered: CivilizationStartTile[];
  byPlace: EarthStartTileByPlace[];
  tiles: Map<EarthStartTileByPlace, Tile | null>;
};

const sameEntries = <T>(a: T[], b: T[]): boolean =>
  a.length === b.length && a.every((entry, index) => entry === b[index]);

/**
 * The start tiles on the Earth: each civilization's registered here, and then a start by place (`EarthStartPlace`,
 *  registered with `earthStartPlaces`, @civ-clone/core-world-generator's) for each civilization with one, as an
 *  `EarthStartTileByPlace`. A civilization's start by place is used on a map where it has no start tile of its own.
 *  With no place registered, it's exactly the start tiles registered.
 */
export class EarthStartTileRegistry extends CivilizationStartTileRegistry {
  private _earthStartPlaces: EarthStartPlaceRegistry;
  private _byPlace: WeakMap<EarthStartPlace, EarthStartTileByPlace> =
    new WeakMap();
  private _startsByPlace: WeakMap<World, StartsByPlace> = new WeakMap();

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

  /** The start tiles by place, one for each civilization with a place (the last registered for it), in order. */
  byPlace(): EarthStartTileByPlace[] {
    const seen = new Set<typeof Civilization>();

    return this._earthStartPlaces
      .entries()
      .reverse()
      .filter((place) => {
        const CivilizationType = place.civilizationType();

        if (seen.has(CivilizationType)) {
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

  /** The civilization's own start tile on `world`, or else its start by place there. */
  getStartTileByCivilizationAndWorld(
    CivilizationType: typeof Civilization,
    world: World
  ): Tile {
    try {
      return super.getStartTileByCivilizationAndWorld(CivilizationType, world);
    } catch (e) {
      const startTile = this.byPlace().find(
          (startTile) => startTile.civilizationType() === CivilizationType
        ),
        tile = startTile?.startTileForMapOrNull(world) ?? null;

      if (tile === null) {
        throw e;
      }

      return tile;
    }
  }

  /**
   * `startTile`'s start on `world`: none where its civilization has a start tile of its own; otherwise its override,
   *  kept off every start tile registered and every override before it, or else its search, kept away from those and
   *  every start by place searched before it. They're worked out together for a world, once for
   *  each change to either registry.
   */
  startTileByPlaceOn(
    startTile: EarthStartTileByPlace,
    world: World
  ): Tile | null {
    const registered = this.registered(),
      byPlace = this.byPlace();
    let starts = this._startsByPlace.get(world);

    if (
      starts === undefined ||
      !sameEntries(starts.registered, registered) ||
      !sameEntries(starts.byPlace, byPlace)
    ) {
      const own = new Map<typeof Civilization, Tile>(),
        others: Tile[] = [],
        tiles = new Map<EarthStartTileByPlace, Tile | null>();

      registered.forEach((other) => {
        const tile =
          other instanceof EarthStartTile
            ? other.startTileForMapOrNull(world)
            : world.topologyId() === 'square'
            ? other.startTileForMap(world)
            : null;

        if (tile !== null) {
          if (!own.has(other.civilizationType())) {
            own.set(other.civilizationType(), tile);
          }

          others.push(tile);
        }
      });

      const placed = byPlace.filter(
        (byPlaceStartTile) => !own.has(byPlaceStartTile.civilizationType())
      );

      // The overrides first, so an earlier place's search never takes a later one's override; then the searches.
      placed.forEach((byPlaceStartTile) => {
        const tile = byPlaceStartTile.overrideOn(world, others);

        if (tile !== null) {
          others.push(tile);
          tiles.set(byPlaceStartTile, tile);
        }
      });
      placed
        .filter((byPlaceStartTile) => !tiles.has(byPlaceStartTile))
        .forEach((byPlaceStartTile) => {
          const tile = byPlaceStartTile.searchOn(world, others);

          if (tile !== null) {
            others.push(tile);
          }

          tiles.set(byPlaceStartTile, tile);
        });

      starts = { registered, byPlace, tiles };

      this._startsByPlace.set(world, starts);
    }

    return starts.tiles.get(startTile) ?? null;
  }

  private startTileForPlace(place: EarthStartPlace): EarthStartTileByPlace {
    let startTile = this._byPlace.get(place);

    if (startTile === undefined) {
      startTile = new EarthStartTileByPlace(place, (startTile, world) =>
        this.startTileByPlaceOn(startTile, world)
      );

      this._byPlace.set(place, startTile);
    }

    return startTile;
  }
}

export const instance: EarthStartTileRegistry = new EarthStartTileRegistry();

export default EarthStartTileRegistry;
