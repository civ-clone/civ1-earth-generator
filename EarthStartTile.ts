import CivilizationStartTile, { Coordinates } from './CivilizationStartTile';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Earth from './Earth';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';
import { earthMapKey, isEarthGeneratorId, sizeKey } from './EarthMap';

/**
 * Start `Tile`s keyed by map, as `earthMapKey` gives it: by size on the square grid (`'80x50'`), and by grid, Earth and
 *  size on another (`'hex-odd-r/earth-civ5/80x52'`).
 */
export type StartTilesBySize = { [size: string]: Coordinates };

export class EarthStartTile extends CivilizationStartTile {
  private _startTiles: StartTilesBySize;

  constructor(
    CivilizationType: typeof Civilization,
    startTiles: StartTilesBySize
  ) {
    super(CivilizationType, Earth, startTiles[sizeKey(80, 50)]);

    this._startTiles = startTiles;
  }

  startTiles(): StartTilesBySize {
    return this._startTiles;
  }

  /**
   * The start `Tile` on `world`'s map, or `null` when there isn't one. On the square grid, a size without one of its
   *  own falls back to the original 80 x 50 map's. On another grid, where that would be anywhere, there's none, and
   *  none on a world there that isn't on one of the Earths.
   */
  startTileForMapOrNull(world: World): Tile | null {
    const topologyId = world.topologyId(),
      generatorId = world.generatorId();

    if (topologyId !== 'square' && !isEarthGeneratorId(generatorId)) {
      return null;
    }

    const coordinates =
      this._startTiles[
        earthMapKey(topologyId, generatorId, world.width(), world.height())
      ] ?? (topologyId === 'square' ? this.startTile() : undefined);

    return coordinates === undefined
      ? null
      : world.get(coordinates.x, coordinates.y);
  }

  /** The start `Tile` on `world`'s map (`startTileForMapOrNull`), throwing a `TypeError` when there isn't one. */
  startTileForMap(world: World): Tile {
    const tile = this.startTileForMapOrNull(world);

    if (tile === null) {
      throw new TypeError(
        `${
          this.civilizationType().name
        } has no start tile on the ${world.width()} x ${world.height()} '${world.topologyId()}' map made by '${world.generatorId()}'.`
      );
    }

    return tile;
  }
}

export default EarthStartTile;
