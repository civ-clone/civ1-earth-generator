import {
  American,
  Aztec,
  Babylonian,
  Chinese,
  Egyptian,
  English,
  French,
  German,
  Greek,
  Indian,
  Mongol,
  Roman,
  Russian,
  Zulu,
} from '@civ-clone/civ1-civilization/Civilizations';
import EarthStartPlace, {
  earthMapKey as placeMapKey,
} from '@civ-clone/core-world-generator/EarthStartPlace';
import {
  locateOnEarth,
  nearestOnEarth,
} from '@civ-clone/core-world-generator/lib/earthLocation';
import Earth, { Civ5Earth } from '../Earth';
import { earthMapKey, sizeKey } from '../EarthMap';
import Civ1TerrainConverter from '../Civ1TerrainConverter';
import Civilization from '@civ-clone/core-civilization/Civilization';
import { Coordinates } from '../CivilizationStartTile';
import EarthStartPlaceRegistry from '@civ-clone/core-world-generator/EarthStartPlaceRegistry';
import EarthStartTile from '../EarthStartTile';
import EarthStartTileByPlace from '../EarthStartTileByPlace';
import EarthStartTileRegistry from '../EarthStartTileRegistry';
import Generator from '@civ-clone/core-world-generator/Generator';
import { ITopology } from '@civ-clone/core-world/Topology';
import Arctic from '@civ-clone/base-terrain-arctic/Arctic';
import Grassland from '@civ-clone/base-terrain-grassland/Grassland';
import Plains from '@civ-clone/base-terrain-plains/Plains';
import River from '@civ-clone/base-terrain-river/River';
import Land from '@civ-clone/core-terrain/Types/Land';
import Ocean from '@civ-clone/base-terrain-ocean/Ocean';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';
import { createTopology } from '@civ-clone/core-world/topologies';
import { decodeLayeredMap } from '@civ-clone/core-terrain-layers/LayeredMap';
import { earthMaps } from '../EarthMaps';
import { expect } from 'chai';
import { hexEarthMaps } from '../HexEarthMaps';
import { instance as earthStartTileRegistryInstance } from '../EarthStartTileRegistry';
import locateOnEarthMap from '../lib/earthLocation';
import registerRules from '../registerRules';
import '../registerEarthStartTiles';

// civ1-world-civilizations' 12 start tiles, which it registers itself, by name.
const worldCivilizations: {
    [civilization: string]: { [key: string]: Coordinates };
  } = require('../tools/earth-maps/world-civilizations-hex.json'),
  worldCivilizationsSquare: {
    [size: string]: { [civilization: string]: [number, number] };
  } = require('../tools/earth-maps/world-civilizations.json'),
  // Where each civilization's start was placed from (`tools/earth-maps/starts.py`).
  capitals: { [civilization: string]: [number, number] } = {
    American: [38.9, -77.0],
    Aztec: [19.4, -99.1],
    Babylonian: [32.5, 44.4],
    Chinese: [39.9, 116.4],
    Egyptian: [30.0, 31.2],
    English: [51.5, -0.1],
    French: [48.9, 2.4],
    German: [52.5, 13.4],
    Greek: [38.0, 23.7],
    Indian: [28.6, 77.2],
    Mongol: [47.2, 102.8],
    Roman: [41.9, 12.5],
    Russian: [55.8, 37.6],
    Zulu: [-28.3, 31.4],
    Inca: [-13.5, -72.0],
    Brazilian: [-22.9, -43.2],
    Malian: [11.4, -8.8],
    Ethiopian: [9.0, 38.7],
    Kongo: [-6.3, 14.2],
    Khmer: [13.4, 103.9],
    Indonesian: [-0.2, 116.35],
    Japanese: [35.0, 135.8],
    Australian: [-35.3, 149.1],
    Sioux: [44.0, -103.5],
    Viking: [59.9, 17.6],
    Chukchi: [64.7, 177.5],
  };

type EarthWorld = {
  key: string;
  topologyId: string;
  generatorId: string;
  width: number;
  height: number;
  topology: ITopology;
  terrain: Terrain[];
  starts: { [civilization: string]: Coordinates };
};

const worlds: EarthWorld[] = [
    ...earthMaps.map((map): EarthWorld => {
      const terrain = Array.from(map.terrain.replace(/\n/g, '')).map((letter) =>
        letter === 'O'
          ? new Ocean()
          : letter === 'A'
          ? new Arctic()
          : (new (class extends Terrain {})() as Terrain)
      );

      return {
        key: earthMapKey('square', 'earth', map.width, map.height),
        topologyId: 'square',
        generatorId: 'earth',
        width: map.width,
        height: map.height,
        topology: createTopology('square', map.width, map.height),
        terrain,
        starts: {
          ...Object.fromEntries(
            map.startTiles.map(([CivilizationType, coordinates]) => [
              CivilizationType.name,
              coordinates,
            ])
          ),
          ...Object.fromEntries(
            Object.entries(
              worldCivilizationsSquare[sizeKey(map.width, map.height)]
            ).map(([name, [x, y]]) => [name, { x, y }])
          ),
        },
      };
    }),
    ...hexEarthMaps.map((map): EarthWorld => {
      const topology = createTopology(
          map.map.topologyId,
          map.map.width,
          map.map.height
        ),
        key = earthMapKey(
          'hex-odd-r',
          map.generatorId,
          map.map.width,
          map.map.height
        );

      return {
        key,
        topologyId: 'hex-odd-r',
        generatorId: map.generatorId,
        width: map.map.width,
        height: map.map.height,
        topology,
        terrain: new Civ1TerrainConverter()
          .convert(map.map, decodeLayeredMap(map.map, topology), topology)
          .map(({ terrain }) => terrain),
        starts: {
          ...Object.fromEntries(
            map.startTiles.map(([CivilizationType, coordinates]) => [
              CivilizationType.name,
              coordinates,
            ])
          ),
          ...Object.fromEntries(
            Object.entries(worldCivilizations)
              .filter(([, starts]) => key in starts)
              .map(([name, starts]) => [name, starts[key]])
          ),
        },
      };
    }),
  ],
  isWater = (world: EarthWorld, { x, y }: Coordinates): boolean =>
    world.terrain[y * world.width + x] instanceof Ocean,
  locate = (world: EarthWorld, [latitude, longitude]: [number, number]) =>
    locateOnEarthMap(
      world.topologyId,
      world.generatorId,
      world.width,
      world.height,
      latitude,
      longitude
    )!,
  // The squares within `radius` of `at`, fewest steps first, as `nearestOnEarth` looks at them.
  around = (
    world: EarthWorld,
    at: Coordinates,
    radius: number
  ): Coordinates[] =>
    world.topology
      .area(at.x, at.y, radius)
      .map(([x, y], index) => ({
        index,
        steps: world.topology.steps(at.x, at.y, x, y),
        distance: world.topology.distance(at.x, at.y, x, y),
        x,
        y,
      }))
      .filter(({ steps }) => steps <= radius)
      .sort(
        (a, b) =>
          a.steps - b.steps || a.distance - b.distance || a.index - b.index
      )
      .map(({ x, y }) => ({ x, y })),
  nearest = (
    world: EarthWorld,
    place: [number, number],
    matches: (at: Coordinates) => boolean,
    radius = 3
  ): Coordinates | null =>
    around(world, locate(world, place), radius).find(matches) ?? null,
  // The land reachable from `from`, as the world's grid joins it.
  landmass = (world: EarthWorld, from: Coordinates): Set<string> => {
    const seen = new Set<string>([`${from.x},${from.y}`]),
      queue = [from];

    while (queue.length) {
      const at = queue.shift()!;

      world.topology.directions().forEach((direction) => {
        const next = world.topology.neighbour(at.x, at.y, direction);

        if (next === null) {
          return;
        }

        const [x, y] = next,
          key = `${x},${y}`;

        if (!seen.has(key) && !isWater(world, { x, y })) {
          seen.add(key);
          queue.push({ x, y });
        }
      });
    }

    return seen;
  },
  on = (landmassOf: Set<string>, at: Coordinates | null): boolean =>
    at !== null && landmassOf.has(`${at.x},${at.y}`);

const places: { [name: string]: [number, number] } = {
    'Mount Fuji': [35.36, 138.73],
    Uluru: [-25.34, 131.04],
    'the Great Barrier Reef': [-18.3, 147.7],
    Krakatoa: [-6.1, 105.42],
    Kilimanjaro: [-3.07, 37.35],
    'Old Faithful': [44.46, -110.83],
    'Mount Sinai': [28.54, 33.97],
    'Mount Kailash': [31.07, 81.31],
    'Sri Pada': [6.81, 80.5],
  },
  // How far, in steps, a start may be from where its capital lands: each was moved from its capital to good land at
  //  least 5 from every other (`tools/earth-maps/starts.py`, `hex/hexstarts.py`). On Civilization V's Earth the starts
  //  were placed through its Mercator projection alone (`hex/civ5.py`'s `civ5_xy`), which the warp here refines, so
  //  they're further off.
  toleranceOf = (world: EarthWorld): number =>
    world.generatorId === 'earth-civ5' ? 8 : 6;

describe('Where real places are on the Earth', (): void => {
  worlds.forEach((world): void => {
    const land = (at: Coordinates) => !isWater(world, at),
      landOf = (civilization: string) =>
        landmass(world, world.starts[civilization]),
      nearLand = (place: string) => nearest(world, places[place], land),
      nearWater = (place: string) =>
        nearest(world, places[place], (at) => isWater(world, at));

    const tolerance = toleranceOf(world);

    it(`${world.key}: every start is within ${tolerance} steps of where its capital lands`, (): void => {
      Object.entries(world.starts).forEach(([civilization, start]) => {
        const at = locate(world, capitals[civilization]);

        expect(
          world.topology.steps(at.x, at.y, start.x, start.y),
          civilization
        ).most(tolerance);
      });
    });

    it(`${world.key}: well-known places land where the map has them`, (): void => {
      // On Civilization V's Earth the Japanese start is on the mainland, by Korea (its Mercator projection put Kyoto
      //  there), so Mount Fuji is on an island apart from the Chinese start's land.
      expect(
        world.generatorId === 'earth-civ5'
          ? nearLand('Mount Fuji') !== null &&
              !on(landOf('Chinese'), nearLand('Mount Fuji'))
          : on(landOf('Japanese'), nearLand('Mount Fuji')),
        'Mount Fuji'
      ).true;
      expect(on(landOf('Australian'), nearLand('Uluru')), 'Uluru').true;
      expect(nearWater('the Great Barrier Reef'), 'the Great Barrier Reef').not
        .null;
      expect(
        on(landOf('Australian'), nearLand('the Great Barrier Reef')),
        'the Great Barrier Reef'
      ).true;
      expect(nearWater('Krakatoa'), 'Krakatoa').not.null;
      expect(nearLand('Krakatoa'), 'Krakatoa').not.null;
      expect(
        on(landOf('Ethiopian'), nearLand('Kilimanjaro')) ||
          on(landOf('Zulu'), nearLand('Kilimanjaro')),
        'Kilimanjaro'
      ).true;
      expect(on(landOf('Sioux'), nearLand('Old Faithful')), 'Old Faithful')
        .true;
      expect(on(landOf('Egyptian'), nearLand('Mount Sinai')), 'Mount Sinai')
        .true;
      expect(on(landOf('Indian'), nearLand('Mount Kailash')), 'Mount Kailash')
        .true;
      expect(nearLand('Sri Pada'), 'Sri Pada').not.null;
    });
  });

  it('answers only for a world on one of the Earths', (): void => {
    expect(locateOnEarthMap('square', 'earth', 80, 50, 0, 0)).not.null;
    expect(locateOnEarthMap('square', 'earth', 60, 40, 0, 0)).null;
    expect(locateOnEarthMap('square', 'random', 80, 50, 0, 0)).null;
    expect(locateOnEarthMap('square', null, 80, 50, 0, 0)).null;
    expect(locateOnEarthMap('hex-odd-r', 'earth', 80, 52, 0, 0)).not.null;
    expect(locateOnEarthMap('hex-odd-r', 'earth-civ5', 80, 52, 0, 0)).not.null;
    expect(locateOnEarthMap('hex-odd-r', 'earth', 80, 50, 0, 0)).null;
    expect(locateOnEarthMap('hex-odd-r', 'random', 80, 52, 0, 0)).null;
    // Civilization II's Earth, on its own grid.
    expect(locateOnEarthMap('staggered-iso', 'earth', 50, 80, 0, 0)).null;
  });

  it('wraps the longitude', (): void => {
    worlds.forEach((world) =>
      expect(locate(world, [35.36, 138.73 - 360]), world.key).eql(
        locate(world, [35.36, 138.73])
      )
    );
  });
});

describe('EarthLocation', (): void => {
  it('gives the square of a world on one of the Earths, and null on any other', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      square = await new World(new Earth(50, 80), ruleRegistry).build(),
      hex = await new World(
        new Civ5Earth(52, 80, { topologyId: 'hex-odd-r' }),
        ruleRegistry
      ).build();

    class Elsewhere extends Generator {
      id(): string {
        return 'elsewhere';
      }

      async generate(): Promise<Terrain[]> {
        return Array.from({ length: 80 * 50 }, () => new Ocean());
      }
    }

    const elsewhere = await new World(
      new Elsewhere(50, 80),
      ruleRegistry
    ).build();

    registerRules(ruleRegistry);

    [square, hex].forEach((world) => {
      const fuji = locateOnEarth(world, 35.36, 138.73, ruleRegistry)!,
        expected = locateOnEarthMap(
          world.topologyId(),
          world.generatorId(),
          world.width(),
          world.height(),
          35.36,
          138.73
        )!;

      expect([fuji.x(), fuji.y()]).eql([expected.x, expected.y]);
      expect(
        nearestOnEarth(
          world,
          -25.34,
          131.04,
          { matches: (tile: Tile) => tile.isLand() },
          ruleRegistry
        )!.isLand()
      ).true;
    });
    expect(locateOnEarth(elsewhere, 35.36, 138.73, ruleRegistry)).null;
  });
});

describe('Start tiles by place', (): void => {
  class Khmer extends Civilization {}
  class Khmer2 extends Civilization {}

  const civilizations: (typeof Civilization)[] = [
      American,
      Aztec,
      Babylonian,
      Chinese,
      Egyptian,
      English,
      French,
      German,
      Greek,
      Indian,
      Mongol,
      Roman,
      Russian,
      Zulu,
    ],
    // A stand-in world, on the map `world` is, that knows its tiles' land and where they are.
    worldOf = (world: EarthWorld): World => {
      const tiles = new Map<string, Tile>(),
        stand: World = {
          width: () => world.width,
          height: () => world.height,
          topologyId: () => world.topologyId,
          generatorId: () => world.generatorId,
          topology: () => world.topology,
          get: (x: number, y: number): Tile => {
            const key = `${x},${y}`;

            if (!tiles.has(key)) {
              tiles.set(key, {
                x: () => x,
                y: () => y,
                isLand: () => !isWater(world, { x, y }),
                terrain: () => world.terrain[y * world.width + x],
              } as unknown as Tile);
            }

            return tiles.get(key)!;
          },
        } as unknown as World;

      return stand;
    },
    registryWith = (...places: EarthStartPlace[]): EarthStartTileRegistry => {
      const placeRegistry = new EarthStartPlaceRegistry(),
        registry = new EarthStartTileRegistry(placeRegistry);

      registry.register(...earthStartTileRegistryInstance.registered());
      placeRegistry.register(...places);

      return registry;
    };

  it('leaves every start tile as it is with no place registered', (): void => {
    const registry = registryWith();

    expect(registry.entries()).eql(earthStartTileRegistryInstance.entries());
    expect(registry.entries()).eql(registry.registered());

    worlds.forEach((world) => {
      const stand = worldOf(world);

      civilizations.forEach((CivilizationType) => {
        const tile = registry.getStartTileByCivilizationAndWorld(
            CivilizationType,
            stand
          ),
          start = world.starts[CivilizationType.name];

        expect([tile.x(), tile.y()], world.key).eql([start.x, start.y]);
      });
      expect(() =>
        registry.getStartTileByCivilizationAndWorld(Khmer, stand)
      ).throw(TypeError);
    });
  });

  it('starts a civilization with none of its own at its place, on land, away from the others', (): void => {
    const registry = registryWith(
      new EarthStartPlace(Khmer, 13.4, 103.9),
      // The same place: it starts elsewhere.
      new EarthStartPlace(Khmer2, 13.4, 103.9)
    );

    worlds.forEach((world) => {
      const stand = worldOf(world),
        khmer = registry.getStartTileByCivilizationAndWorld(Khmer, stand),
        khmer2 = registry.getStartTileByCivilizationAndWorld(Khmer2, stand),
        angkor = locate(world, [13.4, 103.9]),
        others = civilizations.map((CivilizationType) =>
          registry.getStartTileByCivilizationAndWorld(CivilizationType, stand)
        ),
        steps = (a: Tile, b: Tile) =>
          world.topology.steps(a.x(), a.y(), b.x(), b.y());

      expect(khmer.isLand(), world.key).true;
      expect(khmer2.isLand(), world.key).true;
      expect(
        world.topology.steps(khmer.x(), khmer.y(), angkor.x, angkor.y),
        world.key
      ).most(6);
      others.forEach((other) =>
        expect(steps(khmer, other), world.key).least(4)
      );
      [...others, khmer].forEach((other) =>
        expect(steps(khmer2, other), world.key).least(4)
      );
      // The same each time, from a fresh registry and world: nothing random.
      const again = registryWith(
        new EarthStartPlace(Khmer, 13.4, 103.9),
        new EarthStartPlace(Khmer2, 13.4, 103.9)
      ).getStartTileByCivilizationAndWorld(Khmer2, worldOf(world));

      expect([again.x(), again.y()], world.key).eql([khmer2.x(), khmer2.y()]);
    });

    expect(registry.getByCivilization(Khmer)).instanceOf(EarthStartTileByPlace);
    expect(
      registry
        .entries()
        .slice(-2)
        .map((startTile) => startTile.civilizationType())
    ).eql([Khmer, Khmer2]);
  });

  it('never starts on the ice', (): void => {
    // Svalbard, and the Antarctic Peninsula.
    const registry = registryWith(
      new EarthStartPlace(Khmer, 78.2, 15.6),
      new EarthStartPlace(Khmer2, -64.0, -60.0)
    );

    worlds.forEach((world) => {
      const stand = worldOf(world);

      [Khmer, Khmer2].forEach((CivilizationType) => {
        const tile = registry
          .getByCivilization(CivilizationType)
          .startTileForMapOrNull(stand);

        // On every map there's land free of ice within reach of both.
        expect(tile, world.key).not.null;
        expect(tile!.y(), world.key).within(1, world.height - 2);
        expect(tile!.terrain(), world.key).not.instanceOf(Arctic);
      });
    });
  });

  it('ignores an override off the map or on another start', (): void => {
    const [world] = worlds,
      stand = worldOf(world),
      rome = world.starts.Roman,
      registry = registryWith(
        new EarthStartPlace(Khmer, 13.4, 103.9, {
          [placeMapKey('square', 'earth', 80, 50)]: { x: 80, y: 2 },
        }),
        new EarthStartPlace(Khmer2, 13.4, 103.9, {
          [placeMapKey('square', 'earth', 80, 50)]: rome,
        })
      ),
      plain = registryWith(
        new EarthStartPlace(Khmer, 13.4, 103.9),
        new EarthStartPlace(Khmer2, 13.4, 103.9)
      );

    [Khmer, Khmer2].forEach((CivilizationType) => {
      const tile = registry.getStartTileByCivilizationAndWorld(
          CivilizationType,
          stand
        ),
        expected = plain.getStartTileByCivilizationAndWorld(
          CivilizationType,
          stand
        );

      expect([tile.x(), tile.y()]).eql([expected.x(), expected.y()]);
    });
  });

  it('uses a place on a map where the civilization has no start tile of its own', (): void => {
    // A start tile on the square grid only.
    const registry = registryWith(new EarthStartPlace(Khmer, 13.4, 103.9)),
      squareOnly = new EarthStartTile(Khmer, { '80x50': { x: 66, y: 25 } }),
      [square] = worlds,
      hex = worlds.find(({ topologyId }) => topologyId === 'hex-odd-r')!;

    registry.register(squareOnly);

    const onSquare = registry.getStartTileByCivilizationAndWorld(
        Khmer,
        worldOf(square)
      ),
      onHex = registry.getStartTileByCivilizationAndWorld(Khmer, worldOf(hex)),
      angkor = locate(hex, [13.4, 103.9]);

    expect([onSquare.x(), onSquare.y()]).eql([66, 25]);
    expect(registry.byPlace()[0].startTileForMapOrNull(worldOf(square))).null;
    expect(onHex.isLand()).true;
    expect(hex.topology.steps(onHex.x(), onHex.y(), angkor.x, angkor.y)).most(
      6
    );
  });

  it("puts an override before an earlier place's search", (): void => {
    const [world] = worlds,
      stand = worldOf(world),
      first = registryWith(
        new EarthStartPlace(Khmer, 13.4, 103.9)
      ).getStartTileByCivilizationAndWorld(Khmer, stand),
      registry = registryWith(
        new EarthStartPlace(Khmer, 13.4, 103.9),
        new EarthStartPlace(Khmer2, 0, 0, {
          [placeMapKey('square', 'earth', 80, 50)]: {
            x: first.x(),
            y: first.y(),
          },
        })
      ),
      khmer = registry.getStartTileByCivilizationAndWorld(Khmer, stand),
      khmer2 = registry.getStartTileByCivilizationAndWorld(Khmer2, stand);

    expect([khmer2.x(), khmer2.y()]).eql([first.x(), first.y()]);
    expect([khmer.x(), khmer.y()]).not.eql([first.x(), first.y()]);
  });

  it('prefers Grassland, Plains or River over nearer, poorer land', (): void => {
    // Quito and Lhasa, in the Andes and on the Tibetan plateau.
    const registry = registryWith(
      new EarthStartPlace(Khmer, -0.2, -78.5),
      new EarthStartPlace(Khmer2, 29.6, 91.1)
    );

    worlds
      .filter(({ topologyId }) => topologyId === 'hex-odd-r')
      .forEach((world) => {
        const stand = worldOf(world);

        [Khmer, Khmer2].forEach((CivilizationType) => {
          const tile = registry.getStartTileByCivilizationAndWorld(
            CivilizationType,
            stand
          );

          expect(
            [Grassland, Plains, River].some(
              (TerrainType) => tile.terrain() instanceof TerrainType
            ),
            `${CivilizationType.name} on ${world.key}`
          ).true;
        });
      });
  });

  it('keeps to the land joined to the nearest rather than cross the sea', (): void => {
    // Lisbon, and Porto just north of it: crowded by the start tiles round the Mediterranean, but not to North Africa.
    const registry = registryWith(
      new EarthStartPlace(Khmer, 38.7, -9.1),
      new EarthStartPlace(Khmer2, 41.15, -8.6)
    );

    worlds.forEach((world) => {
      const stand = worldOf(world),
        iberia = landmass(
          world,
          nearest(world, [38.7, -9.1], (at) => !isWater(world, at))!
        );

      [Khmer, Khmer2].forEach((CivilizationType) => {
        const tile = registry.getStartTileByCivilizationAndWorld(
          CivilizationType,
          stand
        );

        expect(
          on(iberia, { x: tile.x(), y: tile.y() }),
          `${CivilizationType.name} on ${world.key}`
        ).true;
      });
    });
  });

  it('keeps crowded starts well spaced', (): void => {
    // Two at Nuuk, where Greenland's coast is narrow. On Civilization V's Earth it's narrower still, between ice and
    //  sea, with no room for two 3 steps apart within reach.
    const placed = [0, 1].map(() => class extends Civilization {}),
      registry = registryWith(
        ...placed.map(
          (CivilizationType) =>
            new EarthStartPlace(CivilizationType, 64.2, -51.7)
        )
      );

    worlds
      .filter(({ generatorId }) => generatorId === 'earth')
      .forEach((world) => {
        const stand = worldOf(world),
          starts = registry
            .entries()
            .map((startTile) =>
              (startTile as EarthStartTile).startTileForMapOrNull(stand)
            )
            .filter((tile): tile is Tile => tile !== null),
          byPlace = placed.map((CivilizationType) =>
            registry.getStartTileByCivilizationAndWorld(CivilizationType, stand)
          );

        const greenland = landmass(
          world,
          nearest(world, [64.2, -51.7], (at) => !isWater(world, at))!
        );

        byPlace.forEach((start, index) => {
          // On Greenland, its coast joined through the ice, not across the sea, on the square maps, where it's big
          //  enough for both 3 steps apart. (On the hexagonal maps the second goes across to the nearest land with room.)
          if (world.topologyId === 'square') {
            expect(on(greenland, { x: start.x(), y: start.y() }), world.key)
              .true;
          }

          // At least 3 steps from every other start, by place or not.
          [
            ...starts.filter((other) => !byPlace.includes(other)),
            ...byPlace.filter((_, other) => other !== index),
          ].forEach((other) =>
            expect(
              world.topology.steps(start.x(), start.y(), other.x(), other.y()),
              world.key
            ).least(3)
          );
        });
      });
  });

  it('works out many places quickly', (): void => {
    const places = Array.from({ length: 40 }, (_, index) => {
        class Placed extends Civilization {}

        // Across south and east Asia.
        return new EarthStartPlace(
          Placed,
          10 + (index % 8) * 4,
          70 + Math.floor(index / 8) * 10
        );
      }),
      registry = registryWith(...places),
      started = Date.now();

    worlds.forEach((world) => {
      const stand = worldOf(world);

      registry
        .entries()
        .forEach((startTile) =>
          (startTile as EarthStartTile).startTileForMapOrNull(stand)
        );
    });

    expect(Date.now() - started).below(2000);
  });

  it("keeps a civilization's own start tile, and takes an override", (): void => {
    const [world] = worlds,
      stand = worldOf(world),
      registry = registryWith(
        new EarthStartPlace(Roman, -33.9, 151.2),
        new EarthStartPlace(Khmer, 13.4, 103.9, {
          [placeMapKey('square', 'earth', 80, 50)]: { x: 1, y: 2 },
        })
      ),
      rome = registry.getStartTileByCivilizationAndWorld(Roman, stand),
      khmer = registry.getStartTileByCivilizationAndWorld(Khmer, stand);

    expect([rome.x(), rome.y()]).eql([
      world.starts.Roman.x,
      world.starts.Roman.y,
    ]);
    expect([khmer.x(), khmer.y()]).eql([1, 2]);
    expect(registry.getByCivilization(Roman)).not.instanceOf(
      EarthStartTileByPlace
    );
  });
});
