import Earth, {
  Civ5Earth,
  civ5EarthGeneratorId,
  earthGeneratorId,
} from '../Earth';
import { getHexEarthMap, hexEarthMaps } from '../HexEarthMaps';
import { isEarthGeneratorId } from '../EarthMap';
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

const civ5Sizes = [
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
      generatorId: () =>
        map.key === 'civ5' ? civ5EarthGeneratorId : earthGeneratorId,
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
      hexEarthMaps.map(({ key, map: { width, height } }) => [
        key,
        width,
        height,
      ])
    ).eql([
      ...civ5Sizes.map(([w, h]) => ['civilization', w, h]),
      ...civ5Sizes.map(([w, h]) => ['civ5', w, h]),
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
      "there's no Earth on the 'staggered-iso' grid"
    );
    expect(() => new Civ5Earth(50, 80)).throw(
      TypeError,
      "there's no Civilization V's Earth on the 'square' grid"
    );
  });

  it('falls back to the Standard map for a size it has no map for', async (): Promise<void> => {
    const generator = new Civ5Earth(100, 160, { topologyId: 'hex-odd-r' });

    expect([generator.width(), generator.height()]).eql([80, 52]);
    expect(await generator.generate()).lengthOf(80 * 52);
    expect(getHexEarthMap('civilization', 1, 1).map.width).equal(80);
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
      name = `${map.key} ${width} x ${height}`,
      // Civilization V's Tiny Earth is too small for 26 civilizations 5 apart.
      gap = map.key === 'civ5' && width === 56 ? 4 : 5;

    describe(name, (): void => {
      it('generates a World of its own size', async (): Promise<void> => {
        const generator =
          map.key === 'civ5'
            ? new Civ5Earth(height, width, { topologyId: 'hex-odd-r' })
            : new Earth(height, width, { topologyId: 'hex-odd-r' });

        expect([generator.width(), generator.height()]).eql([width, height]);
        expect(await generator.generate()).lengthOf(width * height);
      });

      it(`starts every civilization on Grassland, Plains or River, at least ${gap} hexes apart`, (): void => {
        const terrain = terrainOf(map),
          topology = new HexOddRTopology(width, height);

        map.startTiles.forEach(([, { x, y }], i) => {
          expect(
            [Grassland, Plains, River].some(
              (Type) => terrain[y * width + x] instanceof Type
            ),
            `(${x}, ${y})`
          ).true;

          map.startTiles.slice(i + 1).forEach(([, other]) => {
            expect(
              topology.distance(x, y, other.x, other.y)
            ).greaterThanOrEqual(gap);
          });
        });
      });

      it('keeps only the hills most tied to ranges', (): void => {
        const terrain = terrainOf(map),
          land = terrain.filter((tile) => !(tile instanceof Ocean)).length,
          hills = terrain.filter((tile) => tile instanceof Hills).length;

        expect(hills).lessThanOrEqual(Math.round(0.07 * land));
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

  it("refuses a start tile on a map the civilization hasn't one for", (): void => {
    const [startTile] = earthStartTileRegistryInstance.entries();

    expect(() =>
      startTile.startTileForMap(
        worldOf({
          key: 'civilization',
          map: { width: 10, height: 10, topologyId: 'hex-odd-r', base: '' },
          startTiles: [],
        })
      )
    ).throw(TypeError, "on the Earth's 'hex-odd-r/civilization/10x10' map");
    expect(startTile).instanceOf(EarthStartTile);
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
    // Six land tiles at 1/6 keep one hill: the one by the mountains. The sea keeps the first hill from them round the
    //  wrap.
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

  it("keeps sea ice as sea, so it doesn't join the continents", (): void => {
    expect(
      convert({
        width: 2,
        height: 1,
        topologyId: 'square',
        base: 'OC',
        extras: '11',
      })
    ).eql(['Ocean', 'Ocean']);
  });

  it('makes one bank of a river along an edge River, so it stays one tile wide', (): void => {
    // A river between (0, 0) and (1, 0): (0, 0)'s east edge (bit 1) and (1, 0)'s west edge (bit 4). Only the bank whose
    //  east edge it is becomes River.
    expect(
      convert({
        width: 4,
        height: 2,
        topologyId: 'hex-odd-r',
        base: 'GGGG\nGGGG',
        riverEdges: '2g..\n....',
      })
    ).eql([
      'River',
      'Grassland',
      'Grassland',
      'Grassland',
      'Grassland',
      'Grassland',
      'Grassland',
      'Grassland',
    ]);
  });
});
