import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import MayEnterLand from '../Rules/MayEnterLand';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
import { expect } from 'chai';
import mayEnterLand from '../lib/mayEnterLand';

describe('mayEnterLand', (): void => {
  const unit = {} as Unit,
    tile = {} as Tile,
    partner = {} as Player,
    other = {} as Player;

  it('should be for a rule to say: any one lets the unit in', (): void => {
    const ruleRegistry = new RuleRegistry(),
      asked = (whose: Player): boolean =>
        mayEnterLand({ ruleRegistry }, unit, tile, whose);

    expect(asked(partner)).to.equal(false);

    ruleRegistry.register(
      new MayEnterLand(new Effect((): boolean => false)),
      new MayEnterLand(
        new Criterion(
          (_: Unit, __: Tile, whose: Player): boolean => whose === partner
        ),
        new Effect((): boolean => true)
      )
    );

    expect(asked(partner)).to.equal(true);
    expect(asked(other)).to.equal(false);
  });
});
