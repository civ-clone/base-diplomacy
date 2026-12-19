import Criterion from '@civ-clone/core-rule/Criterion';
import Deal from '@civ-clone/core-deal/Deal';
import Defeated from '@civ-clone/core-player/Rules/Defeated';
import Dependencies from '../Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import MayOffer from '../../Rules/MayOffer';
import Offer from '../../Offer';
import OfferBinds from '../../Rules/OfferBinds';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Player from '@civ-clone/core-player/Player';
import Term from '@civ-clone/core-deal/Term';
import TermAvailable from '@civ-clone/core-deal/Rules/TermAvailable';
import TermOffered from '../../Rules/TermOffered';
import { atPeace, haveMet } from '../standing';
import { termIs } from '@civ-clone/core-deal/criteria';
import { dropOffers } from '../offers';

export interface OfferRules {
  // Whether the Senate of `player` makes it accept peace from `other`.
  senateAccepts: (player: Player, other: Player) => boolean;
}

/**
 * What two players may offer each other outside a meeting (`lib/offers`): peace, while they aren't at peace, once they've
 *  met. A Senate accepts it for its player, where it's all there is on the offer. Another package adds what else they may
 *  with `TermOffered` rules of its own.
 *
 * Nothing here knows who is a person. Whoever runs a game with people and computer players has to say who may send whom
 *  one, with a `MayOffer` rule of its own, as a computer player would be sent peace without its leader being asked.
 */
export const getRules = (
  prefix: string,
  dependencies: Dependencies,
  { senateAccepts }: OfferRules
): (Defeated | MayOffer | OfferBinds | TermAvailable | TermOffered)[] => [
  new Defeated(
    `${prefix}:player/defeated/drop-offers`,
    new Effect((player: Player): void => dropOffers(dependencies, player))
  ),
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
    new Effect((term: Term, deal: Deal, putAs: unknown): boolean => {
      const answers = dependencies.ruleRegistry.process(
        TermOffered,
        term,
        deal,
        putAs as Offer
      );

      return answers.length > 0 && answers.every((answer) => answer);
    })
  ),
  new TermOffered(
    `${prefix}:term/offered/peace`,
    termIs(PeaceTerm),
    new Effect(
      (term: Term): boolean => !atPeace(dependencies, term.from(), term.to())
    )
  ),
  new OfferBinds(
    `${prefix}:offer-binds/senate-accepts-peace`,
    new Criterion((offer: Offer): boolean =>
      offer
        .deal()
        .terms()
        .every((term) => term instanceof PeaceTerm)
    ),
    new Effect((offer: Offer): boolean => senateAccepts(offer.to(), offer.by()))
  ),
];

export default getRules;
