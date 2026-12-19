import Player from '@civ-clone/core-player/Player';
import Rule from '@civ-clone/core-rule/Rule';
/**
 * Whether `player` may open talks with `other`, in a meeting they lead (`personMeetingSteps`): they may when at least
 *  one rule answers and every answer is `true` (`mayOpenTalks`). A rule set in which only computer players open talks has
 *  no such rule, and an add-on can give it one.
 */
export declare class MayOpenTalks extends Rule<
  [player: Player, other: Player],
  boolean
> {}
export default MayOpenTalks;
