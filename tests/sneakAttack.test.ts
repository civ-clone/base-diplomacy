import { dropShamPeace, sneakAttack } from '../lib/shamPeace';
import Action from '@civ-clone/core-unit/Action';
import Deal from '@civ-clone/core-deal/Deal';
import EndTreatyTerm from '@civ-clone/base-deal-term-end-treaty/EndTreatyTerm';
import Engine from '@civ-clone/core-engine/Engine';
import TermCarriedOut from '@civ-clone/core-deal/Rules/TermCarriedOut';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import ShamPeace from '@civ-clone/library-diplomacy/Declarations/ShamPeace';
import Player from '@civ-clone/core-player/Player';
import Unit from '@civ-clone/core-unit/Unit';
import {
  activeDeclarations,
  cancelAlliance,
  makeAlliance,
  makePeace,
} from '../lib/declareWar';
import defeatedRules from '../lib/rules/defeated';
import expiredRules from '../lib/rules/expired';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import shamPeaceEndedRules from '../lib/rules/shamPeaceEnded';
import termRules from '../lib/rules/terms';
import { expect } from 'chai';
import position from './lib/position';

// civ-clone/web-renderer#2283: the first battle after a computer player drops a sham peace is a sneak attack, told to
//  the player attacked once, as Civ1 does (v474.05, civd `BATTLE.C`).
describe('defeatedRules', (): void => {
  const setUp = () => {
    const built = position([{}, {}, {}]),
      { dependencies, interactionRegistry, players, ruleRegistry } = built,
      [a, b, c] = players,
      emitted: unknown[][] = [],
      engine = {
        emit: (...args: unknown[]): boolean => (emitted.push(args), true),
      },
      [rule] = defeatedRules('x', dependencies, engine),
      unitOf = (player: Player) =>
        Object.assign(Object.create(Unit.prototype), {
          player: () => player,
        }) as Unit,
      // `attacker`'s unit attacks `defender`'s, and `winner` wins.
      battle = (attacker: Player, defender: Player, attackerWins = true) => {
        const attacking = unitOf(attacker),
          defending = unitOf(defender),
          action = Object.assign(Object.create(Action.prototype), {
            unit: () => attacking,
          }) as Action;

        if (attackerWins) {
          rule.process(defending, attacking, action);
        } else {
          rule.process(attacking, defending, action);
        }

        return action;
      };

    makePeace(dependencies, a, b);
    interactionRegistry.register(
      new ShamPeace(a, b, new Never(), ruleRegistry)
    );

    return { a, b, c, battle, dependencies, emitted };
  };

  it('tells the player attacked of a sneak attack at the first battle after a dropped sham peace, and once', (): void => {
    const { a, b, battle, dependencies, emitted } = setUp();

    // While the peace stands, nothing.
    battle(a, b);

    expect(emitted).length(0);

    dropShamPeace(dependencies, a, () => 0, 0.5);

    // Whichever side wins.
    const action = battle(a, b, false);

    expect(emitted).eql([['player:sneak-attacked', b, a, action]]);
    expect(sneakAttack(dependencies, a, b)).null;
    expect(activeDeclarations(dependencies, ShamPeace, a, b)).length(0);

    battle(a, b);

    expect(emitted).length(1);
  });

  it('says nothing where the player it was kept with attacked first, and ends it so', (): void => {
    const { a, b, battle, dependencies, emitted } = setUp();

    dropShamPeace(dependencies, a, () => 0, 0.5);
    battle(b, a);
    battle(a, b);

    expect(emitted).length(0);
    expect(activeDeclarations(dependencies, ShamPeace, a, b)).length(0);
  });

  it('reads nothing from a loss with no attack', (): void => {
    const { a, b, dependencies, emitted } = setUp(),
      [rule] = defeatedRules('x', dependencies, {
        emit: (...args: unknown[]): boolean => (emitted.push(args), true),
      });

    dropShamPeace(dependencies, a, () => 0, 0.5);
    rule.process(
      Object.create(Unit.prototype) as Unit,
      Object.create(Unit.prototype) as Unit,
      null as unknown as Action
    );

    expect(emitted).length(0);
    expect(sneakAttack(dependencies, a, b)).not.null;
  });

  it("isn't changed by a battle with anyone else", (): void => {
    const { a, b, c, battle, dependencies, emitted } = setUp();

    dropShamPeace(dependencies, a, () => 0, 0.5);
    battle(a, c);
    battle(c, b);

    expect(emitted).length(0);
    expect(sneakAttack(dependencies, a, b)).not.null;
  });
});

// A sham peace whose peace the other player broke, or that no one ended, marks no sneak attack (review of
//  civ-clone/web-renderer#2283): only the holder's own drop does.
describe('shamPeaceEndedRules', (): void => {
  const setUp = () => {
    const { dependencies, interactionRegistry, players, ruleRegistry } =
        position([{}, {}]),
      [a, b] = players;

    const emitted: unknown[][] = [],
      engine = {
        emit: (...args: unknown[]): boolean => (emitted.push(args), true),
      } as unknown as Engine;

    ruleRegistry.register(
      ...shamPeaceEndedRules('x', dependencies),
      ...expiredRules('x', engine),
      ...termRules('x', dependencies)
    );
    makePeace(dependencies, a, b);
    interactionRegistry.register(
      new ShamPeace(a, b, new Never(), ruleRegistry)
    );

    const peace = (): Peace =>
      activeDeclarations(dependencies, Peace, a, b)[0] as Peace;

    return { a, b, dependencies, emitted, peace, ruleRegistry };
  };

  it('keeps the sham the holder dropped its peace for, without a word', (): void => {
    const { a, b, dependencies, emitted } = setUp();

    dropShamPeace(dependencies, a, () => 0, 0.5);

    expect(sneakAttack(dependencies, a, b)).not.null;
    expect(emitted).length(0);
  });

  // civ-clone/web-renderer#2285: as civ1-unit's `breakPeace` ends it, once the attack made under it is done.
  it('ends the sham with a peace the holder broke by attacking, and tells both players', (): void => {
    const { a, b, dependencies, emitted, peace } = setUp(),
      broken = peace();

    broken.expire(a);

    expect(sneakAttack(dependencies, a, b)).null;
    expect(activeDeclarations(dependencies, ShamPeace, a, b)).length(0);
    expect(emitted.map(([event]) => event)).eql([
      'diplomacy:declaration-expired',
      'player:declaration-expired',
      'player:declaration-expired',
    ]);
    expect(
      emitted.slice(1).map(([, player, , by]) => [player === a, by === a])
    ).eql([
      [true, true],
      [false, true],
    ]);
  });

  it('ends the sham with a peace the holder gave up in a deal, and tells both players', (): void => {
    const { a, b, dependencies, emitted, peace, ruleRegistry } = setUp(),
      given = peace();

    ruleRegistry.process(
      TermCarriedOut,
      new EndTreatyTerm(a, b, b, Peace),
      null as unknown as Deal
    );

    expect(given.active()).false;
    expect(sneakAttack(dependencies, a, b)).null;
    expect(activeDeclarations(dependencies, ShamPeace, a, b)).length(0);
    expect(emitted).length(3);
  });

  it('ends the sham with a peace the other player broke', (): void => {
    const { a, b, dependencies, peace } = setUp();

    peace().expire(b);

    expect(sneakAttack(dependencies, a, b)).null;
    expect(activeDeclarations(dependencies, ShamPeace, a, b)).length(0);
  });

  it('keeps the sham while a peace still stands, as when only an alliance is cancelled', (): void => {
    const { a, b, dependencies, peace } = setUp();

    makeAlliance(dependencies, a, b);
    cancelAlliance(dependencies, a, b);

    expect(activeDeclarations(dependencies, Peace, a, b)).length(1);
    expect(activeDeclarations(dependencies, ShamPeace, a, b)).length(1);

    peace().expire(a);

    expect(activeDeclarations(dependencies, ShamPeace, a, b)).length(0);
  });

  it('keeps the sham where its holder drops a peace and an alliance together', (): void => {
    const { a, b, dependencies } = setUp();

    makeAlliance(dependencies, a, b);
    dropShamPeace(dependencies, a, () => 0, 0.5);

    expect(activeDeclarations(dependencies, Peace, a, b)).length(0);
    expect(sneakAttack(dependencies, a, b)).not.null;
  });

  it('ends the sham with a peace no one ended', (): void => {
    const { a, b, dependencies, peace } = setUp();

    peace().expire();

    expect(activeDeclarations(dependencies, ShamPeace, a, b)).length(0);
  });
});
