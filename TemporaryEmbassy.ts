import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import {
  Turn,
  instance as turnInstance,
} from '@civ-clone/core-turn-based-game/Turn';
import Interaction from '@civ-clone/core-diplomacy/Interaction';
import Player from '@civ-clone/core-player/Player';

/**
 * An embassy `holder()` has with `host()` only while `provider()` gives it: a wonder that acts as an embassy with
 *  everyone, say (civ-clone/web-renderer#2050). Whatever gives it removes it when that lapses. It's one way, as an
 *  `Embassy` is, and `hasEmbassy` counts it, but it isn't an `Embassy`: one of those is the player's own, which may
 *  make contact or stop a Diplomat establishing one, and this does neither (`hasOwnEmbassy` counts only an `Embassy`).
 *  `provider()` is a key the giver chooses, not the thing itself, so a save never refers to something since gone.
 *  `Created` runs inside `Interaction`'s constructor, before the fields below are set: read the players from
 *  `players()` there.
 */
export class TemporaryEmbassy extends Interaction {
  private _holder: Player;
  private _host: Player;
  private _provider: string;

  constructor(
    holder: Player,
    host: Player,
    provider: string,
    ruleRegistry: RuleRegistry = ruleRegistryInstance,
    turn: Turn = turnInstance
  ) {
    super(holder, host, ruleRegistry, turn);

    this._holder = holder;
    this._host = host;
    this._provider = provider;

    this.addKey('holder', 'host', 'provider');
  }

  holder(): Player {
    return this._holder;
  }

  host(): Player {
    return this._host;
  }

  provider(): string {
    return this._provider;
  }
}

export default TemporaryEmbassy;
