import HexEarthMap from './HexEarthMap';
/**
 * Every hexagonal Earth, in Civilization V's sizes (Tiny 56 x 36, Small 66 x 42, Standard 80 x 52, Large 104 x 64 and
 *  Huge 128 x 80): Civilization's own Earth, then Civilization V's.
 */
export declare const hexEarthMaps: HexEarthMap[];
/** The hexagonal Earth `generatorId` lays out (`Earth#id()`), for the requested size, or its Standard 80 x 52 when there isn't one. */
export declare const getHexEarthMap: (
  generatorId: string,
  width: number,
  height: number
) => HexEarthMap;
export default hexEarthMaps;
