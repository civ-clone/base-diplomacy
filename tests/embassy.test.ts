import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Embassy from '@civ-clone/base-unit-action-establish-embassy/Embassy';
import HasEmbassy from '../Rules/HasEmbassy';
import Player from '@civ-clone/core-player/Player';
import { expect } from 'chai';
import TemporaryEmbassy from '../TemporaryEmbassy';
import hasEmbassy, { hasOwnEmbassy } from '../lib/embassy';
import position from './lib/position';

describe('hasEmbassy', (): void => {
  it('is an Embassy held there, one way', (): void => {
    const { dependencies, interactionRegistry, players, ruleRegistry } =
        position([{}, {}]),
      [a, b] = players;

    expect(hasEmbassy(dependencies, a, b)).false;

    interactionRegistry.register(new Embassy(a, b, ruleRegistry));

    expect(hasEmbassy(dependencies, a, b)).true;
    expect(hasEmbassy(dependencies, b, a)).false;
    expect(hasEmbassy({ interactionRegistry }, a, b)).true;
  });

  it('is also any HasEmbassy rule answering yes', (): void => {
    const { dependencies, interactionRegistry, players, ruleRegistry } =
        position([{}, {}, {}]),
      [a, b, c] = players;

    ruleRegistry.register(
      new HasEmbassy(
        new Criterion((player: Player) => player === a),
        new Effect(() => true)
      ),
      new HasEmbassy(new Effect(() => false))
    );

    expect(hasEmbassy(dependencies, a, b)).true;
    expect(hasEmbassy(dependencies, a, c)).true;
    expect(hasEmbassy(dependencies, b, a)).false;
    // Without the rules, only an Embassy counts.
    expect(hasEmbassy({ interactionRegistry }, a, b)).false;
  });

  it('is also a TemporaryEmbassy held there, one way, which is no embassy of its own', (): void => {
    const { dependencies, interactionRegistry, players, ruleRegistry } =
        position([{}, {}]),
      [a, b] = players,
      temporary = new TemporaryEmbassy(a, b, 'wonder', ruleRegistry);

    interactionRegistry.register(temporary);

    expect(temporary.holder()).equal(a);
    expect(temporary.host()).equal(b);
    expect(temporary.provider()).equal('wonder');
    expect(hasEmbassy(dependencies, a, b)).true;
    expect(hasEmbassy({ interactionRegistry }, a, b)).true;
    expect(hasEmbassy(dependencies, b, a)).false;
    expect(hasOwnEmbassy({ interactionRegistry }, a, b)).false;

    interactionRegistry.register(new Embassy(a, b, ruleRegistry));

    expect(hasOwnEmbassy({ interactionRegistry }, a, b)).true;
    expect(hasOwnEmbassy({ interactionRegistry }, b, a)).false;
  });
});
