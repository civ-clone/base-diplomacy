import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
/**
 * Whether `player` has an embassy of its own with `other`: an `Embassy` it holds there, established by a Diplomat or
 *  given in talks. Not one a wonder gives (`TemporaryEmbassy`, `HasEmbassy`), which doesn't stop a Diplomat
 *  establishing one, and lapses. One way, as an `Embassy` is.
 */
export declare const hasOwnEmbassy: (
  {
    interactionRegistry,
  }: {
    interactionRegistry: InteractionRegistry;
  },
  player: Player,
  other: Player
) => boolean;
/**
 * Whether `player` has an embassy with `other`: one of its own (`hasOwnEmbassy`), or a `TemporaryEmbassy` it holds
 *  there (a wonder that acts as an embassy with everyone, say, civ-clone/web-renderer#2050), or, failing those, any
 *  `HasEmbassy` rule answering `true`. One way, as an `Embassy` is. With no `ruleRegistry`, or no `HasEmbassy` rule,
 *  only the records count.
 */
export declare const hasEmbassy: (
  {
    interactionRegistry,
    ruleRegistry,
  }: {
    interactionRegistry: InteractionRegistry;
    ruleRegistry?: RuleRegistry | undefined;
  },
  player: Player,
  other: Player
) => boolean;
export default hasEmbassy;
