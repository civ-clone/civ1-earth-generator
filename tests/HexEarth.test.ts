import Earth, {
  Civ5Earth,
  civ5EarthGeneratorId,
  earthGeneratorId,
} from '../Earth';
import { getHexEarthMap, hexEarthMaps } from '../HexEarthMaps';
import civ5Earth80x52 from '../Maps/Hex/Civ5Earth80x52';
import { earthMapKey, isEarthGeneratorId } from '../EarthMap';
import { Coordinates } from '../CivilizationStartTile';
import Forest from '@civ-clone/base-terrain-forest/Forest';
import Tundra from '@civ-clone/base-terrain-tundra/Tundra';
import Civ1TerrainConverter from '../Civ1TerrainConverter';
import EarthStartTile from '../EarthStartTile';
import Grassland from '@civ-clone/base-terrain-grassland/Grassland';
import HexEarthMap from '../HexEarthMap';
import HexOddRTopology from '@civ-clone/core-world/HexOddRTopology';
import Hills from '@civ-clone/base-terrain-hills/Hills';
import Ocean from '@civ-clone/base-terrain-ocean/Ocean';
import Plains from '@civ-clone/base-terrain-plains/Plains';
import River from '@civ-clone/base-terrain-river/River';
import Terrain from '@civ-clone/core-terrain/Terrain';
import TerrainConverter from '@civ-clone/core-terrain-layers/TerrainConverter';
import TerrainConverterRegistry from '@civ-clone/core-terrain-layers/TerrainConverterRegistry';
import World from '@civ-clone/core-world/World';
import { createTopology } from '@civ-clone/core-world/topologies';
import { decodeLayeredMap } from '@civ-clone/core-terrain-layers/LayeredMap';
import { expect } from 'chai';
import { instance as earthStartTileRegistryInstance } from '../EarthStartTileRegistry';
import '../registerEarthStartTiles';

// civ1-world-civilizations' 12 start tiles, which it registers itself.
const worldCivilizations: {
    [civilization: string]: { [key: string]: Coordinates };
  } = require('../tools/earth-maps/world-civilizations-hex.json'),
  civ5Sizes = [
    [56, 36],
    [66, 42],
    [80, 52],
    [104, 64],
    [128, 80],
  ],
  // A stand-in `World` on the hexagonal grid that only knows its size, its maker and where its `Tile`s are.
  worldOf = (map: HexEarthMap): World =>
    ({
      width: () => map.map.width,
      height: () => map.map.height,
      topologyId: () => 'hex-odd-r',
      generatorId: () => map.generatorId,
      get: (x: number, y: number) => ({ x, y }),
    } as unknown as World),
  terrainOf = (map: HexEarthMap): Terrain[] => {
    const topology = createTopology(
      map.map.topologyId,
      map.map.width,
      map.map.height
    );

    return new Civ1TerrainConverter()
      .convert(map.map, decodeLayeredMap(map.map, topology), topology)
      .map(({ terrain }) => terrain);
  };

describe('Earth on the hexagonal grid', (): void => {
  it("comes as Civilization's Earth and Civilization V's, each in Civilization V's sizes", (): void => {
    expect(
      hexEarthMaps.map(({ generatorId, map: { width, height } }) => [
        generatorId,
        width,
        height,
      ])
    ).eql([
      ...civ5Sizes.map(([w, h]) => ['earth', w, h]),
      ...civ5Sizes.map(([w, h]) => ['earth-civ5', w, h]),
    ]);
  });

  it('says which Earth a world is on', (): void => {
    expect(new Civ5Earth(52, 80, { topologyId: 'hex-odd-r' }).id()).equal(
      'earth-civ5'
    );
    expect(new Earth(52, 80, { topologyId: 'hex-odd-r' }).id()).equal('earth');
    expect(isEarthGeneratorId('earth')).true;
    expect(isEarthGeneratorId('earth-civ5')).true;
    expect(isEarthGeneratorId('civ2-earth')).false;
    expect(isEarthGeneratorId(null)).false;
  });

  it("refuses a grid there's no Earth on", (): void => {
    expect(() => new Earth(50, 80, { topologyId: 'staggered-iso' })).throw(
      TypeError,
      "there's no Earth ('earth') on the 'staggered-iso' grid"
    );
    expect(() => new Civ5Earth(50, 80)).throw(
      TypeError,
      "there's no Civilization V's Earth ('earth-civ5') on the 'square' grid"
    );
  });

  it('falls back to the Standard map for a size it has no map for', async (): Promise<void> => {
    const generator = new Civ5Earth(100, 160, { topologyId: 'hex-odd-r' });

    expect([generator.width(), generator.height()]).eql([80, 52]);
    expect(await generator.generate()).lengthOf(80 * 52);
    expect(getHexEarthMap('earth', 1, 1).map.width).equal(80);
    expect(() => getHexEarthMap('civ2-earth', 80, 52)).throw(
      TypeError,
      "there's no hexagonal Earth for 'civ2-earth'"
    );
  });

  it("uses the rule set's terrain converter when one is registered", async (): Promise<void> => {
    class Everything extends TerrainConverter {
      convert(map: any, tiles: any[]) {
        return tiles.map(() => ({ terrain: new Plains(), features: [] }));
      }
    }

    const registry = new TerrainConverterRegistry();

    registry.register(new Everything());

    const terrain = await new Earth(
      36,
      56,
      { topologyId: 'hex-odd-r' },
      registry
    ).generate();

    expect(terrain.every((tile) => tile instanceof Plains)).true;
  });

  hexEarthMaps.forEach((map) => {
    const { width, height } = map.map,
      civ5 = map.generatorId === civ5EarthGeneratorId,
      name = `${map.generatorId} ${width} x ${height}`,
      // Civilization V's Tiny Earth is too small for 26 civilizations 5 apart.
      gap = civ5 && width === 56 ? 4 : 5,
      // Every start on this map: Civilization's 14, then civ1-world-civilizations' 12.
      starts: [string, Coordinates][] = [
        ...map.startTiles.map(
          ([CivilizationType, coordinates]): [string, Coordinates] => [
            CivilizationType.name,
            coordinates,
          ]
        ),
        ...Object.entries(worldCivilizations).map(
          ([civilization, byMap]): [string, Coordinates] => [
            civilization,
            byMap[`hex-odd-r/${map.generatorId}/${width}x${height}`],
          ]
        ),
      ];

    describe(name, (): void => {
      it('generates a World of its own size', async (): Promise<void> => {
        const generator = civ5
          ? new Civ5Earth(height, width, { topologyId: 'hex-odd-r' })
          : new Earth(height, width, { topologyId: 'hex-odd-r' });

        expect([generator.width(), generator.height()]).eql([width, height]);
        expect(await generator.generate()).lengthOf(width * height);
      });

      it(`starts all 26 civilizations on Grassland, Plains or River (the Chukchi may start on Tundra or Forest on Civilization V's larger maps), at least ${gap} hexes apart`, (): void => {
        const terrain = terrainOf(map),
          topology = new HexOddRTopology(width, height);

        expect(starts).lengthOf(26);

        starts.forEach(([civilization, { x, y }], i) => {
          // Chukotka has no Grassland, Plains or River near it on Civilization V's Standard map and larger.
          const allowed =
            civilization === 'Chukchi' && civ5 && width >= 80
              ? [Grassland, Plains, River, Tundra, Forest]
              : [Grassland, Plains, River];

          expect(
            allowed.some((Type) => terrain[y * width + x] instanceof Type),
            `${civilization} at (${x}, ${y})`
          ).true;

          starts.slice(i + 1).forEach(([other, coordinates]) => {
            expect(
              topology.distance(x, y, coordinates.x, coordinates.y),
              `${civilization} and ${other}`
            ).greaterThanOrEqual(gap);
          });
        });
      });

      it('keeps 7% of its land as hills, or every hill when there are fewer', (): void => {
        const terrain = terrainOf(map),
          land = terrain.filter((tile) => !(tile instanceof Ocean)).length,
          layeredHills = decodeLayeredMap(map.map).filter(
            ({ relief }) => relief === 'hills'
          ).length;

        expect(terrain.filter((tile) => tile instanceof Hills).length).equal(
          Math.min(layeredHills, Math.round(0.07 * land))
        );
      });

      it('gives each civilization its start tile on this map', (): void => {
        map.startTiles.forEach(([CivilizationType, expected]) => {
          expect(
            earthStartTileRegistryInstance
              .getByCivilization(CivilizationType)
              .startTileForMap(worldOf(map))
          ).eql(expected);
        });
      });
    });
  });

  it("has no start tile on a map the civilization hasn't one for", (): void => {
    const [startTile] = earthStartTileRegistryInstance.entries(),
      world = worldOf({
        generatorId: earthGeneratorId,
        map: { width: 10, height: 10, topologyId: 'hex-odd-r', base: '' },
        startTiles: [],
      });

    expect(startTile).instanceOf(EarthStartTile);
    expect((startTile as EarthStartTile).startTileForMapOrNull(world)).null;
    expect(() => startTile.startTileForMap(world)).throw(
      TypeError,
      "has no start tile on the 10 x 10 'hex-odd-r' map made by 'earth'"
    );
  });

  it("has no start tile on another grid's world that isn't on one of the Earths", (): void => {
    const [startTile] = earthStartTileRegistryInstance.entries(),
      world = {
        ...worldOf(civ5Earth80x52),
        generatorId: () => null,
      } as unknown as World;

    expect((startTile as EarthStartTile).startTileForMapOrNull(world)).null;
    expect(() => startTile.startTileForMap(world)).throw(
      TypeError,
      "map made by 'null'"
    );
  });

  it("starts each civilization on its own hex of a real World on Civilization V's Earth", async (): Promise<void> => {
    const world = await new World(
      new Civ5Earth(52, 80, { topologyId: 'hex-odd-r' })
    ).build();

    expect(world.generatorId()).equal('earth-civ5');
    expect(world.topologyId()).equal('hex-odd-r');

    civ5Earth80x52.startTiles.forEach(([CivilizationType, { x, y }]) => {
      const tile =
        earthStartTileRegistryInstance.getStartTileByCivilizationAndWorld(
          CivilizationType,
          world
        );

      expect([tile.x(), tile.y()]).eql([x, y]);
      expect(tile.terrain()).instanceOf(Terrain);
    });
  });

  it('keys a start tile by grid, Earth and size off the square grid', (): void => {
    expect(earthMapKey('square', 'earth', 80, 50)).equal('80x50');
    expect(earthMapKey('hex-odd-r', 'earth-civ5', 80, 52)).equal(
      'hex-odd-r/earth-civ5/80x52'
    );
    expect(() => earthMapKey('hex-odd-r', null, 80, 52)).throw(
      TypeError,
      "a world made by 'null' isn't on one of the Earths"
    );
  });

  it("takes the grid from 'topologyId' for a topology that doesn't say its id", (): void => {
    // As an older core-world's topology: everything but `id()`.
    const topology = { neighbour: () => null };

    expect(
      new Earth(52, 80, { topology, topologyId: 'hex-odd-r' }).width()
    ).equal(80);
    expect(() => new Earth(52, 80, { topology })).throw(
      TypeError,
      "the 'topologyId' option must"
    );
  });

  it('refuses a topology of another size than the Earth it lays out', (): void => {
    expect(
      () =>
        new Earth(100, 160, {
          topology: new HexOddRTopology(160, 100),
        })
    ).throw(
      TypeError,
      'a topology is given for 160 x 100, but the Earth there is 80 x 52'
    );
    expect(
      new Earth(52, 80, { topology: new HexOddRTopology(80, 52) }).width()
    ).equal(80);
  });
});

describe('Civ1TerrainConverter', (): void => {
  const convert = (map: any, hillsKept?: number) => {
    const topology = createTopology(map.topologyId, map.width, map.height);

    return new Civ1TerrainConverter(hillsKept)
      .convert(map, decodeLayeredMap(map, topology), topology)
      .map(({ terrain, features }) => {
        expect(features).eql([]);

        return terrain.constructor.name;
      });
  };

  it('takes mountains, then hills, then cover, then a river, then the land beneath', (): void => {
    expect(
      convert(
        {
          width: 6,
          height: 1,
          topologyId: 'square',
          base: 'GGGGDT',
          relief: 'mh....',
          cover: 'ffj...',
          river: '...~~~',
          extras: '1.....',
        },
        1
      )
    ).eql(['Mountains', 'Hills', 'Jungle', 'River', 'River', 'Tundra']);
  });

  it('keeps the share of land given as hills, those with the most mountains and hills around them first', (): void => {
    // Six land tiles at 1/6 keep one hill: the one by the mountains, which the sea keeps from the first hill.
    expect(
      convert(
        {
          width: 8,
          height: 1,
          topologyId: 'square',
          base: 'GGGGGGOO',
          relief: 'h..hmm..',
          cover: 'f.......',
        },
        1 / 6
      )
    ).eql([
      'Forest',
      'Grassland',
      'Grassland',
      'Hills',
      'Mountains',
      'Mountains',
      'Ocean',
      'Ocean',
    ]);
  });

  it("keeps sea ice as sea, so it doesn't join the continents, and has no use for other extras", (): void => {
    expect(
      convert({
        width: 4,
        height: 1,
        topologyId: 'square',
        base: 'OCTD',
        extras: '1112',
      })
    ).eql(['Ocean', 'Ocean', 'Tundra', 'Desert']);
  });

  it('makes one bank of a river along an edge River, so it stays one tile wide', (): void => {
    // Rivers between (0, 0) and (1, 0) along an east edge, and between (2, 0) and its north-east and north-west
    //  neighbours on the wrapped row 1, (2, 1) and (1, 1). Bits: ne 1, e 2, se 4, sw 8, w 16, nw 32.
    expect(
      convert({
        width: 4,
        height: 2,
        topologyId: 'hex-odd-r',
        base: 'GGGG\nGGGG',
        riverEdges: '2gx.\n.48.',
      })
    ).eql([
      'River',
      'Grassland',
      'River',
      'Grassland',
      'Grassland',
      'Grassland',
      'Grassland',
      'Grassland',
    ]);
  });

  it('makes the north or east bank River on the square grid', (): void => {
    // Square bits: n 1, e 2, s 4, w 8. A river between (0, 0) and (0, 1), and between (1, 1) and (2, 1).
    expect(
      convert({
        width: 4,
        height: 2,
        topologyId: 'square',
        base: 'GGGG\nGGGG',
        riverEdges: '4...\n128.',
      })
    ).eql([
      'Grassland',
      'Grassland',
      'Grassland',
      'Grassland',
      'River',
      'River',
      'Grassland',
      'Grassland',
    ]);
  });

  it('keeps the earlier of two hills that score the same', (): void => {
    expect(
      convert(
        {
          width: 8,
          height: 2,
          topologyId: 'hex-odd-r',
          base: 'GGGGGGGG\nOOOOOOOO',
          relief: '.h...h..\n........',
        },
        1 / 8
      )
    ).eql([
      'Grassland',
      'Hills',
      'Grassland',
      'Grassland',
      'Grassland',
      'Grassland',
      'Grassland',
      'Grassland',
      ...Array(8).fill('Ocean'),
    ]);
  });
});
