import Criterion from '@civ-clone/core-rule/Criterion';
import Deal from '@civ-clone/core-deal/Deal';
import Dependencies from '../Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import MayOffer from '../../Rules/MayOffer';
import Offer from '../../Offer';
import OfferBinds from '../../Rules/OfferBinds';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
import TermAvailable from '@civ-clone/core-deal/Rules/TermAvailable';
import { atPeace, haveMet } from '../standing';

export interface OfferRules {
  // Whether the Senate of `player` makes it accept peace from `other`.
  senateAccepts: (player: Player, other: Player) => boolean;
}

/**
 * What two players may offer each other outside a meeting (`lib/offers`): peace, while they aren't at peace, once they've
 *  met. A Senate accepts it for its player.
 */
export const getRules = (
  prefix: string,
  dependencies: Dependencies,
  { senateAccepts }: OfferRules
): (MayOffer | OfferBinds | TermAvailable)[] => [
  new MayOffer(
    `${prefix}:may-offer/have-met`,
    new Effect((player: Player, other: Player): boolean =>
      haveMet(dependencies, player, other)
    )
  ),
  new TermAvailable(
    `${prefix}:term/available/offered`,
    new Criterion(
      (term: Term, deal: Deal, putAs: unknown): boolean =>
        putAs instanceof Offer
    ),
    new Effect(
      (term: Term): boolean =>
        term instanceof PeaceTerm &&
        !atPeace(dependencies, term.from(), term.to())
    )
  ),
  new OfferBinds(
    `${prefix}:offer-binds/senate-accepts-peace`,
    new Criterion((offer: Offer): boolean =>
      offer
        .deal()
        .terms()
        .some((term) => term instanceof PeaceTerm)
    ),
    new Effect((offer: Offer): boolean => senateAccepts(offer.to(), offer.by()))
  ),
];

export default getRules;
