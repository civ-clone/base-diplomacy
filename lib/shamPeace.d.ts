import Dependencies from './Dependencies';
import Player from '@civ-clone/core-player/Player';
import ShamPeace from '@civ-clone/library-diplomacy/Declarations/ShamPeace';
export declare const dropShamPeace: (
  dependencies: Dependencies,
  player: Player,
  random: () => number,
  chance: number
) => void;
/**
 * The sham peace `attacker` dropped against `defender`, which marks the first battle between them since as a sneak
 *  attack (`dropShamPeace`), or `null` for none: a `ShamPeace` still active with no peace under it.
 */
export declare const sneakAttack: (
  dependencies: Dependencies,
  attacker: Player,
  defender: Player
) => ShamPeace | null;
export default dropShamPeace;
