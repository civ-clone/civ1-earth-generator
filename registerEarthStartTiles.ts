import EarthStartTile, { StartTilesBySize } from './EarthStartTile';
import {
  civ5EarthGeneratorId,
  earthGeneratorId,
  earthMapKey,
  sizeKey,
} from './EarthMap';
import { earthMaps } from './EarthMaps';
import { hexEarthMaps } from './HexEarthMaps';
import { instance as earthStartTileRegistryInstance } from './EarthStartTileRegistry';

const [original] = earthMaps,
  // Every map's start tiles, under the key `EarthStartTile#startTileForMap` looks for.
  maps = [
    ...earthMaps.map(({ width, height, startTiles }) => ({
      key: sizeKey(width, height),
      startTiles,
    })),
    ...hexEarthMaps.map(
      ({ key, map: { topologyId, width, height }, startTiles }) => ({
        key: earthMapKey(
          topologyId,
          key === 'civ5' ? civ5EarthGeneratorId : earthGeneratorId,
          width,
          height
        ),
        startTiles,
      })
    ),
  ];

earthStartTileRegistryInstance.register(
  ...original.startTiles.map(
    ([CivilizationType]) =>
      new EarthStartTile(
        CivilizationType,
        maps.reduce((startTiles: StartTilesBySize, map) => {
          const [, coordinates] =
            map.startTiles.find(
              ([MapCivilizationType]) =>
                MapCivilizationType === CivilizationType
            ) ?? [];

          if (coordinates) {
            startTiles[map.key] = coordinates;
          }

          return startTiles;
        }, {})
      )
  )
);
