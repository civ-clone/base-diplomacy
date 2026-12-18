import Advance from '@civ-clone/core-science/Advance';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import Deal from '@civ-clone/core-deal/Deal';
import Dependencies from './Dependencies';
import EndTreatyTerm from '@civ-clone/base-deal-term-end-treaty/EndTreatyTerm';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import OpenTerm from '@civ-clone/core-deal/OpenTerm';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
import { TermType } from '@civ-clone/core-deal/Term';
import { inRules } from '@civ-clone/core-deal/terms';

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
export const giftTerm = (
  gift: Advance | Gold,
  from: Player,
  to: Player
): Term =>
  gift instanceof Gold
    ? new GoldTerm(from, to, gift.value())
    : new AdvanceTerm(from, to, gift.sourceClass<typeof Advance>());

/** Those deals, each `null` where the game doesn't have every kind of term in it (`TermInRules`). */
export const meetingDeals = ({
  ruleRegistry,
}: Pick<Dependencies, 'ruleRegistry'>): MeetingDeals => {
  // An open term is in the rules with the kinds it can be filled in with.
  const kindsOf = (term: Term): TermType[] =>
      term instanceof OpenTerm
        ? term.kinds()
        : [term.sourceClass() as TermType],
    deal = (by: Player, other: Player, ...terms: Term[]): Deal | null =>
      terms.flatMap(kindsOf).every((kind) => inRules(kind, ruleRegistry))
        ? new Deal(by, other, ...terms)
        : null;

  return {
    cancelTreaty: (by, other, enemy) =>
      deal(by, other, new EndTreatyTerm(other, by, enemy, Peace)),
    exchange: (by, other) =>
      deal(
        by,
        other,
        new OpenTerm(by, other, [AdvanceTerm], other),
        new OpenTerm(other, by, [AdvanceTerm], by)
      ),
    joinWar: (by, other, enemy, gift) =>
      deal(
        by,
        other,
        ...(gift === null ? [] : [giftTerm(gift, by, other)]),
        new PeaceTerm(by, other),
        new PeaceTerm(other, by),
        new EndTreatyTerm(other, by, enemy, Peace)
      ),
    peace: (by, other, gifts = []) =>
      deal(
        by,
        other,
        ...gifts.map((gift) => giftTerm(gift, by, other)),
        new PeaceTerm(by, other),
        new PeaceTerm(other, by)
      ),
    tribute: (by, other, tribute) =>
      deal(by, other, giftTerm(tribute, other, by)),
  };
};

export default meetingDeals;
