import Offer from '../Offer';
import Rule from '@civ-clone/core-rule/Rule';
/**
 * Whether an offer is accepted for the player it's put to, who has no say, as a Senate makes its player accept peace. It
 *  is if any rule says so. Asked as it's put to them.
 */
export declare class OfferBinds extends Rule<[offer: Offer], boolean> {}
export default OfferBinds;
