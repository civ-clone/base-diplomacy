import MayOpenTalks from '../Rules/MayOpenTalks';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';

/** Whether `player` may open talks with `other`: at least one `MayOpenTalks` rule answers, and every answer is `true`. */
export const mayOpenTalks = (
  { ruleRegistry }: { ruleRegistry: RuleRegistry },
  player: Player,
  other: Player
): boolean => {
  const answers = ruleRegistry.process(MayOpenTalks, player, other);

  return answers.length > 0 && answers.every((answer) => answer);
};

export default mayOpenTalks;
