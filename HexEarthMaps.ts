import HexEarthMap from './HexEarthMap';
import civ5Earth104x64 from './Maps/Hex/Civ5Earth104x64';
import civ5Earth128x80 from './Maps/Hex/Civ5Earth128x80';
import civ5Earth56x36 from './Maps/Hex/Civ5Earth56x36';
import civ5Earth66x42 from './Maps/Hex/Civ5Earth66x42';
import civ5Earth80x52 from './Maps/Hex/Civ5Earth80x52';
import civilizationEarth104x64 from './Maps/Hex/CivilizationEarth104x64';
import civilizationEarth128x80 from './Maps/Hex/CivilizationEarth128x80';
import civilizationEarth56x36 from './Maps/Hex/CivilizationEarth56x36';
import civilizationEarth66x42 from './Maps/Hex/CivilizationEarth66x42';
import civilizationEarth80x52 from './Maps/Hex/CivilizationEarth80x52';

/**
 * Every hexagonal Earth, in Civilization V's sizes (Tiny 56 x 36, Small 66 x 42, Standard 80 x 52, Large 104 x 64 and
 *  Huge 128 x 80): Civilization's own Earth, then Civilization V's.
 */
export const hexEarthMaps: HexEarthMap[] = [
  civilizationEarth56x36,
  civilizationEarth66x42,
  civilizationEarth80x52,
  civilizationEarth104x64,
  civilizationEarth128x80,
  civ5Earth56x36,
  civ5Earth66x42,
  civ5Earth80x52,
  civ5Earth104x64,
  civ5Earth128x80,
];

/** The hexagonal Earth `generatorId` lays out (`Earth#id()`), for the requested size, or its Standard 80 x 52 when there isn't one. */
export const getHexEarthMap = (
  generatorId: string,
  width: number,
  height: number
): HexEarthMap => {
  const maps = hexEarthMaps.filter((map) => map.generatorId === generatorId);

  if (maps.length === 0) {
    throw new TypeError(
      `getHexEarthMap: there's no hexagonal Earth for '${generatorId}'.`
    );
  }

  return (
    maps.find((map) => map.map.width === width && map.map.height === height) ??
    maps.find((map) => map.map.width === 80 && map.map.height === 52)!
  );
};

export default hexEarthMaps;
