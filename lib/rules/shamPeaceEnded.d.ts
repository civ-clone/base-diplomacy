import Dependencies from '../Dependencies';
import Expired from '@civ-clone/core-diplomacy/Rules/Declaration/Expired';
/**
 * `<prefix>:declaration/expired/sham-peace`: a sham peace ends with its peace, unless its holder is dropping the peace
 *  (`dropShamPeace`), whose sham is left to mark the next battle as a sneak attack (`sneakAttack`). A peace the other
 *  player broke, or one ended by no one, leaves nothing to sneak-attack: as Civ1 clears its flag 0x200 when the victim
 *  attacks first. Nor does one its holder ended any other way (civ-clone/web-renderer#2285): attacking under it, which
 *  is the attack itself, or giving it up in a deal, which the other player knows of. While another peace
 *  still stands between the two (an alliance is a peace, and stands beside one), the sham stays with that. Late
 *  (`Low`), after the announcement (`expiredRules`).
 */
export declare const shamPeaceEndedRules: (
  prefix: string,
  dependencies: Dependencies
) => Expired[];
export default shamPeaceEndedRules;
