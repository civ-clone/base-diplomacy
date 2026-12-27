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
import { isDroppingShamPeace } from '../shamPeace';

/**
 * `<prefix>:declaration/expired/sham-peace`: a sham peace ends with its peace, unless its holder is dropping the peace
 *  (`dropShamPeace`), whose sham is left to mark the next battle as a sneak attack (`sneakAttack`). A peace the other
 *  player broke, or one ended by no one, leaves nothing to sneak-attack: as Civ1 clears its flag 0x200 when the victim
 *  attacks first. Nor does one its holder ended any other way (civ-clone/web-renderer#2285): attacking under it, which
 *  is the attack itself, or giving it up in a deal, which the other player knows of. While another peace
 *  still stands between the two (an alliance is a peace, and stands beside one), the sham stays with that. Late
 *  (`Low`), after the announcement (`expiredRules`).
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

      if (activeDeclarations(dependencies, Peace, one, other).length > 0) {
        return;
      }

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
          .filter(
            (sham) =>
              sham.holder() === holder &&
              !(holder === by && isDroppingShamPeace(peace))
          )
          .forEach((sham) => sham.expire(by))
      );
    })
  ),
];

export default shamPeaceEndedRules;
