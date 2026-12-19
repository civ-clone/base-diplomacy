import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
/** Whether `player` may open talks with `other`: at least one `MayOpenTalks` rule answers, and every answer is `true`. */
export declare const mayOpenTalks: (
  {
    ruleRegistry,
  }: {
    ruleRegistry: RuleRegistry;
  },
  player: Player,
  other: Player
) => boolean;
export default mayOpenTalks;
