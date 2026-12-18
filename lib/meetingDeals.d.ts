import Advance from '@civ-clone/core-science/Advance';
import Deal from '@civ-clone/core-deal/Deal';
import Dependencies from './Dependencies';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
/**
 * The deal each proposal of a meeting puts (`meetingSteps`), or `null` to put none. `by` proposes it to `other`.
 */
export interface MeetingDeals {
  /** `other` ends its peace with `enemy`. */
  cancelTreaty(by: Player, other: Player, enemy: Player): Deal | null;
  /** An advance each way, each picked by the player who learns it. */
  exchange(by: Player, other: Player): Deal | null;
  /** The two make peace, `by` pays `gift` if there is one, and `other` ends its peace with `enemy`. */
  joinWar(
    by: Player,
    other: Player,
    enemy: Player,
    gift: Gold | null
  ): Deal | null;
  /** The two make peace, and `by` gives any `gifts`. */
  peace(by: Player, other: Player, gifts?: (Advance | Gold)[]): Deal | null;
  /** `other` gives `tribute`. */
  tribute(by: Player, other: Player, tribute: Advance | Gold): Deal | null;
}
/** A deal's term for gold, or an advance, that `from` gives `to`. */
export declare const giftTerm: (
  gift: Advance | Gold,
  from: Player,
  to: Player
) => Term;
/** Those deals, each `null` where the game doesn't have every kind of term in it (`TermInRules`). */
export declare const meetingDeals: ({
  ruleRegistry,
}: Pick<Dependencies, 'ruleRegistry'>) => MeetingDeals;
export default meetingDeals;
