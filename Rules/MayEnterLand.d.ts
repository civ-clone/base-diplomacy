import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
/**
 * Whether `unit` may move onto `tile`, the land of `partner`, whom its player has a treaty with, without breaking it: it
 *  may when any rule answers `true` (`mayEnterLand`). With no such rule it breaks the treaty, wherever the rule set says
 *  walking onto a partner's land does. Pillaging the land isn't asked about here: that breaks the treaty all the same.
 */
export declare class MayEnterLand extends Rule<
  [unit: Unit, tile: Tile, partner: Player],
  boolean
> {}
export default MayEnterLand;
