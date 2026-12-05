import TerrainConverter, {
  ConvertedTile,
} from '@civ-clone/core-terrain-layers/TerrainConverter';
import { LayeredTile } from '@civ-clone/core-terrain-layers/Layers';
import { ITopology } from '@civ-clone/core-world/Topology';
import LayeredMap from '@civ-clone/core-terrain-layers/LayeredMap';
/**
 * Civilization's terrain for layered tiles, one terrain per tile and no features: mountains, then hills, then what
 *  grows there, then a river on grassland, plains or desert, then the land beneath. Sea ice stays sea, as Arctic it
 *  would join the Americas to Eurasia over the pole.
 *
 * Hills grow little in Civilization, so only the share of land in `hillsKept` stays hills (7% by default, about the
 *  share the original Earth has), the hills with the most mountains and hills around them first; the rest are the
 *  land beneath them.
 */
export declare class Civ1TerrainConverter extends TerrainConverter {
  private _hillsKept;
  constructor(hillsKept?: number);
  convert(
    map: LayeredMap,
    tiles: LayeredTile[],
    topology: ITopology
  ): ConvertedTile[];
  /** The tiles, by index, that stay hills. */
  private hills;
  private terrain;
}
export default Civ1TerrainConverter;
