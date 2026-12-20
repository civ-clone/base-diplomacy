import Action from '@civ-clone/core-unit/Action';
import Defeated from '@civ-clone/core-unit/Rules/Defeated';
import Dependencies from '../Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import Engine from '@civ-clone/core-engine/Engine';
import High from '@civ-clone/core-rule/Priorities/High';
import Unit from '@civ-clone/core-unit/Unit';
import { sneakAttack } from '../shamPeace';

/**
 * `<prefix>:unit/defeated/sneak-attack`: the first battle between a player that dropped a sham peace and the player it
 *  kept it with (`dropShamPeace`). Where the attacker dropped it, the player attacked hears of a sneak attack
 *  (`player:sneak-attacked`, with the player attacked, the attacker and the attack), as Civ1 says "Sneak attack by
 *  <nation> forces!" (v474.05, civd `BATTLE.C`). Either way the sham goes, so it's told once: where the other attacked
 *  first, without a word. A unit's `Defeated` rules follow every battle, whichever side lost (`Attack`), and this comes
 *  early (`High`), before what the loss sets off is told.
 */
export const defeatedRules = (
  prefix: string,
  dependencies: Dependencies,
  engine: Pick<Engine, 'emit'>
): Defeated[] => [
  new Defeated(
    `${prefix}:unit/defeated/sneak-attack`,
    new High(),
    new Effect((unit: Unit, by: Unit, action: Action | null): void => {
      // Only a battle has an attack to read.
      if (!(action instanceof Action)) {
        return;
      }

      const attacker = action.unit().player(),
        defender = (action.unit() === unit ? by : unit).player();

      if (attacker === defender) {
        return;
      }

      const dropped = sneakAttack(dependencies, attacker, defender),
        droppedByDefender = sneakAttack(dependencies, defender, attacker);

      droppedByDefender?.expire(attacker);

      if (dropped === null) {
        return;
      }

      dropped.expire(attacker);

      engine.emit('player:sneak-attacked', defender, attacker, action);
    })
  ),
];

export default defeatedRules;
