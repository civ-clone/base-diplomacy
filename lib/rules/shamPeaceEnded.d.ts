import Dependencies from '../Dependencies';
import Expired from '@civ-clone/core-diplomacy/Rules/Declaration/Expired';
/**
 * `<prefix>:declaration/expired/sham-peace`: a sham peace ends with its peace, unless its holder ended the peace itself
 *  (`dropShamPeace`), whose sham is left to mark the next battle as a sneak attack (`sneakAttack`). A peace the other
 *  player broke, or one ended by no one, leaves nothing to sneak-attack: as Civ1 clears its flag 0x200 when the victim
 *  attacks first. Late (`Low`), after the announcement, which a standing sham keeps quiet (`expiredRules`).
 */
export declare const shamPeaceEndedRules: (
  prefix: string,
  dependencies: Dependencies
) => Expired[];
export default shamPeaceEndedRules;
