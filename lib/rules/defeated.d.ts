import Defeated from '@civ-clone/core-unit/Rules/Defeated';
import Dependencies from '../Dependencies';
import Engine from '@civ-clone/core-engine/Engine';
/**
 * `<prefix>:unit/defeated/sneak-attack`: the first battle between a player that dropped a sham peace and the player it
 *  kept it with (`dropShamPeace`). Where the attacker dropped it, the player attacked hears of a sneak attack
 *  (`player:sneak-attacked`, with the player attacked, the attacker and the attack), as Civ1 says "Sneak attack by
 *  <nation> forces!" (v474.05, civd `BATTLE.C`). Either way the sham goes, so it's told once: where the other attacked
 *  first, without a word. A unit's `Defeated` rules follow every battle, whichever side lost (`Attack`), and this comes
 *  early (`High`), before what the loss sets off is told.
 */
export declare const defeatedRules: (
  prefix: string,
  dependencies: Dependencies,
  engine: Pick<Engine, 'emit'>
) => Defeated[];
export default defeatedRules;
