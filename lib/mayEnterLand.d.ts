import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
/** Whether `unit` may move onto its treaty partner's land without breaking the treaty: whether any `MayEnterLand` rule says so. */
export declare const mayEnterLand: (
  {
    ruleRegistry,
  }: {
    ruleRegistry: RuleRegistry;
  },
  unit: Unit,
  tile: Tile,
  partner: Player
) => boolean;
export default mayEnterLand;
