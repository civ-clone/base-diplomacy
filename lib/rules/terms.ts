import { activeDeclarations, makePeace } from '../declareWar';
import Deal from '@civ-clone/core-deal/Deal';
import Dependencies from '../Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import EndTreatyTerm from '@civ-clone/base-deal-term-end-treaty/EndTreatyTerm';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Term from '@civ-clone/core-deal/Term';
import TermCarriedOut from '@civ-clone/core-deal/Rules/TermCarriedOut';
import { termIs } from '@civ-clone/core-deal/criteria';

/** What gives the terms that change a treaty, whose own packages don't say: peace made, and a treaty ended by its giver. */
export const getRules = (
  prefix: string,
  dependencies: Dependencies
): TermCarriedOut[] => [
  new TermCarriedOut(
    `${prefix}:term/carried-out/peace`,
    termIs(PeaceTerm),
    new Effect((term: Term, deal: Deal): void =>
      makePeace(dependencies, deal.by(), deal.other())
    )
  ),
  new TermCarriedOut(
    `${prefix}:term/carried-out/end-treaty`,
    termIs(EndTreatyTerm),
    new Effect((term: Term): void => {
      const ending = term as EndTreatyTerm;

      activeDeclarations(
        dependencies,
        ending.treaty(),
        ending.from(),
        ending.with()
      ).forEach((treaty) => treaty.expire(ending.from()));
    })
  ),
];

export default getRules;
