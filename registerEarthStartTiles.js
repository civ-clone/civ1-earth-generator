"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const EarthStartTile_1 = require("./EarthStartTile");
const EarthMap_1 = require("./EarthMap");
const EarthMaps_1 = require("./EarthMaps");
const HexEarthMaps_1 = require("./HexEarthMaps");
const EarthStartTileRegistry_1 = require("./EarthStartTileRegistry");
const [original] = EarthMaps_1.earthMaps, 
// Every map's start tiles, under the key `EarthStartTile#startTileForMap` looks for.
maps = [
    ...EarthMaps_1.earthMaps.map(({ width, height, startTiles }) => ({
        key: (0, EarthMap_1.sizeKey)(width, height),
        startTiles,
    })),
    ...HexEarthMaps_1.hexEarthMaps.map(({ key, map: { topologyId, width, height }, startTiles }) => ({
        key: (0, EarthMap_1.earthMapKey)(topologyId, key === 'civ5' ? EarthMap_1.civ5EarthGeneratorId : EarthMap_1.earthGeneratorId, width, height),
        startTiles,
    })),
];
EarthStartTileRegistry_1.instance.register(...original.startTiles.map(([CivilizationType]) => new EarthStartTile_1.default(CivilizationType, maps.reduce((startTiles, map) => {
    var _a;
    const [, coordinates] = (_a = map.startTiles.find(([MapCivilizationType]) => MapCivilizationType === CivilizationType)) !== null && _a !== void 0 ? _a : [];
    if (coordinates) {
        startTiles[map.key] = coordinates;
    }
    return startTiles;
}, {}))));
//# sourceMappingURL=registerEarthStartTiles.js.map