import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import MayOpenTalks from '../Rules/MayOpenTalks';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import { expect } from 'chai';
import { mayOpenTalks } from '../lib/mayOpenTalks';

describe('mayOpenTalks', (): void => {
  it('should be so once a rule says so and none says not, one way', (): void => {
    const ruleRegistry = new RuleRegistry(),
      [person, computer] = [new Player(ruleRegistry), new Player(ruleRegistry)],
      may = (): boolean[] => [
        mayOpenTalks({ ruleRegistry }, person, computer),
        mayOpenTalks({ ruleRegistry }, computer, person),
      ];

    expect(may()).eql([false, false]);

    ruleRegistry.register(
      new MayOpenTalks(
        new Criterion((player: Player): boolean => player === person),
        new Effect((): boolean => true)
      )
    );
    expect(may()).eql([true, false]);

    ruleRegistry.register(new MayOpenTalks(new Effect((): boolean => false)));
    expect(may()).eql([false, false]);
  });
});
