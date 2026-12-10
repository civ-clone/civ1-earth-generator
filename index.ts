import './registerEarthStartTiles';
import registerRules from './registerRules';

// The plugin loader imports this for its side effects: until it passes a game of its own, the rules go into the module
//  registry, which is the default game's.
registerRules();
