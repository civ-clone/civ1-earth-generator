import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import earthLocation from './Rules/EarthLocation';

/** This package's rules, into `ruleRegistry`: the square at a real place on its Earths (`Rules/EarthLocation`). */
export const registerRules = (
  ruleRegistry: RuleRegistry = ruleRegistryInstance
): void => ruleRegistry.register(...earthLocation());

export default registerRules;
