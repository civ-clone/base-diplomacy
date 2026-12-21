import Criterion from '@civ-clone/core-rule/Criterion';
import Declaration from '@civ-clone/core-diplomacy/Declaration';
import Dependencies from '../Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import Expired from '@civ-clone/core-diplomacy/Rules/Declaration/Expired';
import Low from '@civ-clone/core-rule/Priorities/Low';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import Player from '@civ-clone/core-player/Player';
import ShamPeace from '@civ-clone/library-diplomacy/Declarations/ShamPeace';
import { activeDeclarations } from '../declareWar';

/**
 * `<prefix>:declaration/expired/sham-peace`: a sham peace ends with its peace, unless its holder ended the peace itself
 *  (`dropShamPeace`), whose sham is left to mark the next battle as a sneak attack (`sneakAttack`). A peace the other
 *  player broke, or one ended by no one, leaves nothing to sneak-attack: as Civ1 clears its flag 0x200 when the victim
 *  attacks first. Late (`Low`), after the announcement, which a standing sham keeps quiet (`expiredRules`).
 */
export const shamPeaceEndedRules = (
  prefix: string,
  dependencies: Dependencies
): Expired[] => [
  new Expired(
    `${prefix}:declaration/expired/sham-peace`,
    new Low(),
    new Criterion(
      (declaration: Declaration): boolean => declaration instanceof Peace
    ),
    new Effect((peace: Peace, by: Player | null = null): void => {
      const [one, other] = peace.players();

      [
        [one, other],
        [other, one],
      ].forEach(([holder, against]: Player[]): void =>
        (
          activeDeclarations(
            dependencies,
            ShamPeace,
            holder,
            against
          ) as ShamPeace[]
        )
          .filter((sham) => sham.holder() === holder && holder !== by)
          .forEach((sham) => sham.expire(by))
      );
    })
  ),
];

export default shamPeaceEndedRules;
