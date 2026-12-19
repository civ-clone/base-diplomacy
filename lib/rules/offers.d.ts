import Dependencies from '../Dependencies';
import MayOffer from '../../Rules/MayOffer';
import OfferBinds from '../../Rules/OfferBinds';
import Player from '@civ-clone/core-player/Player';
import TermAvailable from '@civ-clone/core-deal/Rules/TermAvailable';
export interface OfferRules {
  senateAccepts: (player: Player, other: Player) => boolean;
}
/**
 * What two players may offer each other outside a meeting (`lib/offers`): peace, while they aren't at peace, once they've
 *  met. A Senate accepts it for its player.
 */
export declare const getRules: (
  prefix: string,
  dependencies: Dependencies,
  { senateAccepts }: OfferRules
) => (MayOffer | OfferBinds | TermAvailable)[];
export default getRules;
