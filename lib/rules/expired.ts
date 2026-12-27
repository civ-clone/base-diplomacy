import Criterion from '@civ-clone/core-rule/Criterion';
import Declaration from '@civ-clone/core-diplomacy/Declaration';
import Effect from '@civ-clone/core-rule/Effect';
import Engine from '@civ-clone/core-engine/Engine';
import Expired from '@civ-clone/core-diplomacy/Rules/Declaration/Expired';
import Player from '@civ-clone/core-player/Player';
import ShamPeace from '@civ-clone/library-diplomacy/Declarations/ShamPeace';
import { isDroppingShamPeace } from '../shamPeace';

/**
 * `<prefix>:declaration/expired/announce`: the engine's listeners hear of a treaty that ended, and who ended it (`by`,
 *  if anyone did: whoever breaks a treaty isn't told they've been attacked). A peace dropped by a player that only
 *  pretended to keep it ends unannounced (`turnStartRules`), as does the pretence itself. One that ends any other way,
 *  even with a pretence standing, is announced (civ-clone/web-renderer#2285).
 */
export const expiredRules = (prefix: string, engine: Engine): Expired[] => [
  new Expired(
    `${prefix}:declaration/expired/announce`,
    new Criterion(
      (declaration: Declaration): boolean =>
        !(declaration instanceof ShamPeace) && !isDroppingShamPeace(declaration)
    ),
    new Effect((declaration: Declaration, by: Player | null = null) => {
      engine.emit('diplomacy:declaration-expired', declaration, by);

      declaration
        .players()
        .forEach((player) =>
          engine.emit('player:declaration-expired', player, declaration, by)
        );
    })
  ),
];

export default expiredRules;
