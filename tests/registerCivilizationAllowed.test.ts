import {
  English,
  French,
  Roman,
  Zulu,
} from '@civ-clone/civ1-civilization/Civilizations';
import {
  distanceOn,
  isEarthMap,
  registerCivilizationAllowed,
  startOn,
  tooClose,
} from '../registerCivilizationAllowed';
import Civilization from '@civ-clone/core-civilization/Civilization';
import EarthStartTile from '../EarthStartTile';
import EarthStartTileRegistry from '../EarthStartTileRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import { civilizationAllowed } from '@civ-clone/core-world-generator/Rules/CivilizationAllowed';
import { expect } from 'chai';

class Near extends Civilization {}
class AlsoNear extends Civilization {}
class Placeless extends Civilization {}

const earth = {
    topologyId: 'square',
    generatorId: 'earth',
    width: 80,
    height: 50,
  },
  random = { ...earth, generatorId: null },
  starts = (): EarthStartTileRegistry => {
    const registry = new EarthStartTileRegistry();

    registry.register(
      new EarthStartTile(Roman, { '80x50': { x: 36, y: 18 } }),
      new EarthStartTile(French, { '80x50': { x: 34, y: 17 } }),
      new EarthStartTile(Zulu, { '80x50': { x: 40, y: 38 } }),
      new EarthStartTile(Near, { '80x50': { x: 38, y: 18 } }),
      new EarthStartTile(AlsoNear, { '80x50': { x: 41, y: 37 } })
    );

    return registry;
  };

describe('registerCivilizationAllowed', (): void => {
  it("should keep an add-on's civilization off an Earth map beside a start too close to its own, whichever is chosen first", (): void => {
    const rules = new RuleRegistry();

    registerCivilizationAllowed([Near], rules, starts());

    expect(civilizationAllowed(Near, [Roman], earth, rules)).to.equal(false);
    expect(civilizationAllowed(Roman, [Near], earth, rules)).to.equal(false);
    expect(civilizationAllowed(Near, [Zulu], earth, rules)).to.equal(true);
    expect(civilizationAllowed(Near, [Roman], random, rules)).to.equal(true);
  });

  it("should leave Civilization's own, and those with no fixed start, alone", (): void => {
    const rules = new RuleRegistry();

    registerCivilizationAllowed([Near, Placeless], rules, starts());

    expect(civilizationAllowed(Roman, [French], earth, rules)).to.equal(true);
    expect(civilizationAllowed(Placeless, [Roman], earth, rules)).to.equal(
      true
    );
    expect(civilizationAllowed(Near, [English], earth, rules)).to.equal(true);
  });

  it('should work for two add-ons, each registering it for its own', (): void => {
    const rules = new RuleRegistry(),
      registry = starts();

    registerCivilizationAllowed([Near], rules, registry);
    registerCivilizationAllowed([AlsoNear], rules, registry);

    expect(civilizationAllowed(Near, [Roman], earth, rules)).to.equal(false);
    expect(civilizationAllowed(AlsoNear, [Zulu], earth, rules)).to.equal(false);
    expect(civilizationAllowed(Near, [Zulu, AlsoNear], earth, rules)).to.equal(
      true
    );
  });

  it('should measure as Civilization does', (): void => {
    const hex = { ...earth, topologyId: 'hex-odd-r', height: 52 };

    expect(distanceOn(earth, { x: 10, y: 10 }, { x: 14, y: 11 })).to.equal(4);
    expect(distanceOn(earth, { x: 1, y: 10 }, { x: 78, y: 10 })).to.equal(3);
    expect(distanceOn(hex, { x: 1, y: 10 }, { x: 78, y: 10 })).to.equal(3);
    expect(tooClose).to.equal(4);
    expect(isEarthMap(hex)).to.equal(true);
    expect(isEarthMap(random)).to.equal(false);
    expect(
      startOn(Roman, { ...earth, width: 100, height: 60 }, starts())
    ).to.eql({ x: 36, y: 18 });
  });
});
