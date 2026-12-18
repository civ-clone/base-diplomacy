import Dependencies from '../Dependencies';
import TermCarriedOut from '@civ-clone/core-deal/Rules/TermCarriedOut';
/** What gives the terms that change a treaty, whose own packages don't say: peace made, and a treaty ended by its giver. */
export declare const getRules: (
  prefix: string,
  dependencies: Dependencies
) => TermCarriedOut[];
export default getRules;
