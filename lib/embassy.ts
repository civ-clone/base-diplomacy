import Embassy from '@civ-clone/base-unit-action-establish-embassy/Embassy';
import HasEmbassy from '../Rules/HasEmbassy';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import TemporaryEmbassy from '../TemporaryEmbassy';

/**
 * Whether `player` has an embassy of its own with `other`: an `Embassy` it holds there, established by a Diplomat or
 *  given in talks. Not one a wonder gives (`TemporaryEmbassy`, `HasEmbassy`), which doesn't stop a Diplomat
 *  establishing one, and lapses. One way, as an `Embassy` is.
 */
export const hasOwnEmbassy = (
  { interactionRegistry }: { interactionRegistry: InteractionRegistry },
  player: Player,
  other: Player
): boolean =>
  interactionRegistry
    .getByPlayers(player, other)
    .some(
      (interaction) =>
        interaction instanceof Embassy &&
        (interaction as unknown as Embassy).holder() === player
    );

/**
 * Whether `player` has an embassy with `other`: one of its own (`hasOwnEmbassy`), or a `TemporaryEmbassy` it holds
 *  there (a wonder that acts as an embassy with everyone, say, civ-clone/web-renderer#2050), or, failing those, any
 *  `HasEmbassy` rule answering `true`. One way, as an `Embassy` is. With no `ruleRegistry`, or no `HasEmbassy` rule,
 *  only the records count.
 */
export const hasEmbassy = (
  {
    interactionRegistry,
    ruleRegistry,
  }: {
    interactionRegistry: InteractionRegistry;
    ruleRegistry?: RuleRegistry;
  },
  player: Player,
  other: Player
): boolean =>
  hasOwnEmbassy({ interactionRegistry }, player, other) ||
  interactionRegistry
    .getByPlayers(player, other)
    .some(
      (interaction) =>
        interaction instanceof TemporaryEmbassy &&
        interaction.holder() === player
    ) ||
  (ruleRegistry !== undefined &&
    ruleRegistry
      .process(HasEmbassy, player, other)
      .some((answer: boolean): boolean => answer));

export default hasEmbassy;
