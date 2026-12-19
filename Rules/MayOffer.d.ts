import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
/**
 * Whether `player` may send `other` offers (`lib/offers`): they may when at least one rule answers and every answer is
 *  `true`. A rule set says when two players can reach each other, and whoever runs the game which of them are people.
 */
export declare class MayOffer extends Rule<
  [player: Player, other: Player],
  boolean
> {}
export default MayOffer;
