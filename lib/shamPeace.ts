import Declaration from '@civ-clone/core-diplomacy/Declaration';
import Dependencies from './Dependencies';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import Player from '@civ-clone/core-player/Player';
import ShamPeace from '@civ-clone/library-diplomacy/Declarations/ShamPeace';
import { activeDeclarations } from './declareWar';

// The peaces being dropped by `dropShamPeace`, while they end. Any other way a peace ends by its holder (broken in
//  battle, given up in a deal) isn't a drop. Kept here, not on the peace, so it is no part of a save.
const dropping: WeakSet<Declaration> = new WeakSet();

// A computer player keeping a peace it means to break drops it, without a word, with chance `chance` each time it's
//  asked (`random` is only asked while the treaty stands). The treaty goes; the sham stays, with no treaty under it, to
//  mark the next battle between the two as a sneak attack (`sneakAttack`), as Civ1 does (v474.05, civd `DIPLOMAC.C`:
//  flag 0x100 becomes 0x200). A sham with no treaty under it is left as it is.
export const dropShamPeace = (
  dependencies: Dependencies,
  player: Player,
  random: () => number,
  chance: number
): void =>
  dependencies.interactionRegistry
    .getByPlayer(player)
    .filter(
      (interaction): interaction is ShamPeace =>
        interaction instanceof ShamPeace &&
        interaction.active() &&
        interaction.holder() === player
    )
    .forEach((sham: ShamPeace): void => {
      const treaties = activeDeclarations(
        dependencies,
        Peace,
        sham.holder(),
        sham.against()
      );

      if (treaties.length === 0 || random() >= chance) {
        return;
      }

      treaties.forEach((peace): void => {
        dropping.add(peace);

        try {
          peace.expire(sham.holder());
        } finally {
          dropping.delete(peace);
        }
      });
    });

/** Whether `peace` is ending because a player that only pretended to keep it is dropping it (`dropShamPeace`). */
export const isDroppingShamPeace = (peace: Declaration): boolean =>
  dropping.has(peace);

/**
 * The sham peace `attacker` dropped against `defender`, which marks the first battle between them since as a sneak
 *  attack (`dropShamPeace`), or `null` for none: a `ShamPeace` still active with no peace under it.
 */
export const sneakAttack = (
  dependencies: Dependencies,
  attacker: Player,
  defender: Player
): ShamPeace | null =>
  (
    activeDeclarations(
      dependencies,
      ShamPeace,
      attacker,
      defender
    ) as ShamPeace[]
  )
    .filter((sham) => sham.holder() === attacker)
    .find(
      () =>
        activeDeclarations(dependencies, Peace, attacker, defender).length === 0
    ) ?? null;

export default dropShamPeace;
