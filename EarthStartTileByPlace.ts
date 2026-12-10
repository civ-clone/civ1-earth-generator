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
 *  given; or else (`searchOn`) land within 6 steps of the place (`lib/earthLocation`), not Arctic or a polar row, as
 *  far as it can from every other start: on the land joined to the nearest land (through the ice too) 4 then 3 steps
 *  away, preferring there Grassland, Plains or River with room around it; then across the sea 4 then 3 steps away; and
 *  only then the same 2 then 1 step away: nearest first, then the shortest distance, then the grid's order. No random
 *  number is drawn, so a world always gives the same start. `null` when the world isn't one of the Earths, or there's
 *  no land free within reach.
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
   * The land nearest the place on `world`, kept away from `others`, as described above. It looks first on the land
   *  joined to the nearest land (through the ice too, not across the sea) at 4 then 3 steps from the others, preferring
   *  there Grassland, Plains or River with room around it (at least half the squares within 2 steps land, not Arctic),
   *  then Grassland, Plains or River, then any of it; then across the sea at 4 then 3 steps; and only then the same at
   *  2 then 1 step.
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
          // Through the ice too, the polar rows included, joining a coast split by it, though a start is never on it.
          nextTile.isLand() &&
          topology.steps(centre.x, centre.y, next[0], next[1]) <= reach
        ) {
          home.add(nextTile);
          queue.push(nextTile);
        }
      });
    }

    const onHome = (tile: Tile): boolean => home.has(tile),
      spacedFrom = (spacing: number) => (tile: Tile) =>
        others.every(
          (other) =>
            topology.steps(tile.x(), tile.y(), other.x(), other.y()) >= spacing
        ),
      onHomeAt = (spacing: number): ((tile: Tile) => boolean)[] => [
        (tile) =>
          spacedFrom(spacing)(tile) &&
          onHome(tile) &&
          good(tile) &&
          roomy(tile),
        (tile) => spacedFrom(spacing)(tile) && onHome(tile) && good(tile),
        (tile) => spacedFrom(spacing)(tile) && onHome(tile),
      ],
      [widest, wide, narrow, narrowest] = spacings,
      // The home land well spaced, then across the sea well spaced, then the same crowded closer.
      tiers: ((tile: Tile) => boolean)[] = [
        ...onHomeAt(widest),
        ...onHomeAt(wide),
        spacedFrom(widest),
        spacedFrom(wide),
        ...onHomeAt(narrow),
        ...onHomeAt(narrowest),
        spacedFrom(narrow),
        spacedFrom(narrowest),
      ];

    for (const tier of tiers) {
      const found = candidates.find(tier);

      if (found !== undefined) {
        return found;
      }
    }

    return null;
  }
}

export default EarthStartTileByPlace;
