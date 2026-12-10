import EarthStartPlace, {
  earthMapKey,
} from '@civ-clone/core-world-generator/EarthStartPlace';
import Arctic from '@civ-clone/base-terrain-arctic/Arctic';
import Grassland from '@civ-clone/base-terrain-grassland/Grassland';
import Plains from '@civ-clone/base-terrain-plains/Plains';
import River from '@civ-clone/base-terrain-river/River';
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
 * On each map: the place's override for it (`overrideOn`), unless that's off the map or on another start, placed as
 *  given; or else (`searchOn`) the land nearest the place (`lib/earthLocation`), not Arctic or a polar row, at least 4
 *  steps from every other start, then 3, 2 or 1, within 6 steps, preferring, on the land joined to the nearest, Grassland, Plains or River with room
 *  around it: nearest first, then the shortest distance, then the grid's order. No random number is drawn,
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

  /** The place's override for `world`'s map, or `null` when it has none, or it's off the map or on one of `others`. */
  overrideOn(world: World, others: Tile[]): Tile | null {
    const width = world.width(),
      height = world.height(),
      override = this._place.override(
        earthMapKey(world.topologyId(), world.generatorId(), width, height)
      );

    if (
      override === null ||
      locateOnEarthMap(
        world.topologyId(),
        world.generatorId(),
        width,
        height,
        0,
        0
      ) === null ||
      !Number.isInteger(override.x) ||
      !Number.isInteger(override.y) ||
      override.x < 0 ||
      override.x >= width ||
      override.y < 0 ||
      override.y >= height ||
      others.some(
        (other) => other.x() === override.x && other.y() === override.y
      )
    ) {
      return null;
    }

    return world.get(override.x, override.y);
  }

  /**
   * The land nearest the place on `world`, kept away from `others`, as described above. At each spacing it keeps to the
   *  land joined to the nearest land (not across the sea) if it can, and there prefers Grassland, Plains or River with
   *  room around it (at least half the squares within 2 steps land, not Arctic), then Grassland, Plains or River, then
   *  any of it; then any land.
   */
  searchOn(world: World, others: Tile[]): Tile | null {
    const height = world.height(),
      centre = locateOnEarthMap(
        world.topologyId(),
        world.generatorId(),
        world.width(),
        height,
        this._place.latitude(),
        this._place.longitude()
      );

    if (centre === null) {
      return null;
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

    const land = (tile: Tile): boolean =>
        tile.isLand() && !(tile.terrain() instanceof Arctic),
      good = (tile: Tile): boolean =>
        [Grassland, Plains, River].some(
          (TerrainType) => tile.terrain() instanceof TerrainType
        ),
      roomy = (tile: Tile): boolean => {
        const around = topology
          .area(tile.x(), tile.y(), 2)
          .filter(([x, y]) => topology.steps(tile.x(), tile.y(), x, y) <= 2);

        return (
          around.filter(([x, y]) => land(world.get(x, y))).length * 2 >=
          around.length
        );
      },
      // The land joined to the nearest candidate, within reach: better land is only looked for there, not over the sea.
      home = new Set<Tile>(candidates.slice(0, 1)),
      queue = candidates.slice(0, 1);

    while (queue.length > 0) {
      const tile = queue.shift()!;

      topology.directions().forEach((direction) => {
        const next = topology.neighbour(tile.x(), tile.y(), direction);

        if (next === null) {
          return;
        }

        const nextTile = world.get(next[0], next[1]);

        if (
          !home.has(nextTile) &&
          land(nextTile) &&
          topology.steps(centre.x, centre.y, next[0], next[1]) <= reach
        ) {
          home.add(nextTile);
          queue.push(nextTile);
        }
      });
    }

    const onHome = (tile: Tile): boolean => home.has(tile),
      preferences: ((tile: Tile) => boolean)[] = [
        (tile) => onHome(tile) && good(tile) && roomy(tile),
        (tile) => onHome(tile) && good(tile),
        onHome,
        () => true,
      ];

    for (const spacing of spacings) {
      const spaced = candidates.filter((tile) =>
        others.every(
          (other) =>
            topology.steps(tile.x(), tile.y(), other.x(), other.y()) >= spacing
        )
      );

      for (const preferred of preferences) {
        const found = spaced.find(preferred);

        if (found !== undefined) {
          return found;
        }
      }
    }

    return null;
  }
}

export default EarthStartTileByPlace;
