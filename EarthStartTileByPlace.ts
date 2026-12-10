import EarthStartPlace, {
  earthMapKey,
} from '@civ-clone/core-world-generator/EarthStartPlace';
import Arctic from '@civ-clone/base-terrain-arctic/Arctic';
import EarthStartTile from './EarthStartTile';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';
import locateOnEarthMap from './lib/earthLocation';

/** How far from the place a start is looked for, in steps on the world's grid. */
export const reach = 6;

/** How far from every other start it's kept, in steps, if it can be: then less, but never on one. */
export const spacings = [4, 3, 2, 1];

/**
 * A civilization's start on this package's Earths from where it is on the real Earth (`EarthStartPlace`, from
 *  @civ-clone/core-world-generator), for a civilization with no start tile of its own on the map
 *  (`EarthStartTileRegistry`, which works out every start by place on a world together, in order, and remembers them).
 *
 * On each map (`findOn`): the place's override for it, unless that's off the map or on another start; or else the land
 *  nearest the place (`lib/earthLocation`), not Arctic or a polar row, at least 4 steps from every other start, then 3,
 *  2 or 1, within 6 steps: nearest first, then the shortest distance, then the grid's order. No random number is drawn,
 *  so a world always gives the same start. `null` when the world isn't one of the Earths, or there's no land free
 *  within reach.
 */
export class EarthStartTileByPlace extends EarthStartTile {
  private _place: EarthStartPlace;
  private _resolve: (
    startTile: EarthStartTileByPlace,
    world: World
  ) => Tile | null;

  /**
   * @param place
   * @param resolve gives this start on a world: the registry's `startTileByPlaceOn`.
   */
  constructor(
    place: EarthStartPlace,
    resolve: (startTile: EarthStartTileByPlace, world: World) => Tile | null
  ) {
    super(place.civilizationType(), {});

    this._place = place;
    this._resolve = resolve;
  }

  place(): EarthStartPlace {
    return this._place;
  }

  startTileForMapOrNull(world: World): Tile | null {
    return this._resolve(this, world);
  }

  /** The start on `world`, kept away from `others`, as described above. */
  findOn(world: World, others: Tile[]): Tile | null {
    const topologyId = world.topologyId(),
      generatorId = world.generatorId(),
      width = world.width(),
      height = world.height(),
      centre = locateOnEarthMap(
        topologyId,
        generatorId,
        width,
        height,
        this._place.latitude(),
        this._place.longitude()
      );

    if (centre === null) {
      return null;
    }

    const override = this._place.override(
      earthMapKey(topologyId, generatorId, width, height)
    );

    if (
      override !== null &&
      Number.isInteger(override.x) &&
      Number.isInteger(override.y) &&
      override.x >= 0 &&
      override.x < width &&
      override.y >= 0 &&
      override.y < height &&
      others.every(
        (other) => other.x() !== override.x || other.y() !== override.y
      )
    ) {
      return world.get(override.x, override.y);
    }

    const topology = world.topology(),
      candidates = topology
        .area(centre.x, centre.y, reach)
        .map(([x, y], index) => ({
          index,
          steps: topology.steps(centre.x, centre.y, x, y),
          distance: topology.distance(centre.x, centre.y, x, y),
          tile: world.get(x, y),
        }))
        .filter(
          ({ steps, tile }) =>
            steps <= reach &&
            tile.isLand() &&
            // Not the ice: Arctic, or the polar rows.
            !(tile.terrain() instanceof Arctic) &&
            tile.y() > 0 &&
            tile.y() < height - 1
        )
        .sort(
          (a, b) =>
            a.steps - b.steps || a.distance - b.distance || a.index - b.index
        )
        .map(({ tile }) => tile);

    for (const spacing of spacings) {
      const found = candidates.find((tile) =>
        others.every(
          (other) =>
            topology.steps(tile.x(), tile.y(), other.x(), other.y()) >= spacing
        )
      );

      if (found !== undefined) {
        return found;
      }
    }

    return null;
  }
}

export default EarthStartTileByPlace;
