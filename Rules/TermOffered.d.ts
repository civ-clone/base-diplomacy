import Deal from '@civ-clone/core-deal/Deal';
import Offer from '../Offer';
import Rule from '@civ-clone/core-rule/Rule';
import Term from '@civ-clone/core-deal/Term';
/**
 * Whether the giver may put `term` on an offer (`lib/offers`): they may when at least one rule answers and every answer is
 *  `true`, so a game's players can offer each other no more than it says. An add-on adds what else they may.
 */
export declare class TermOffered extends Rule<
  [term: Term, deal: Deal, offer: Offer],
  boolean
> {}
export default TermOffered;
