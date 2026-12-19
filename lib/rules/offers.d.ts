import Defeated from '@civ-clone/core-player/Rules/Defeated';
import Dependencies from '../Dependencies';
import MayOffer from '../../Rules/MayOffer';
import OfferBinds from '../../Rules/OfferBinds';
import Player from '@civ-clone/core-player/Player';
import TermAvailable from '@civ-clone/core-deal/Rules/TermAvailable';
import TermOffered from '../../Rules/TermOffered';
export interface OfferRules {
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
export declare const getRules: (
  prefix: string,
  dependencies: Dependencies,
  { senateAccepts }: OfferRules
) => (Defeated | MayOffer | OfferBinds | TermAvailable | TermOffered)[];
export default getRules;
