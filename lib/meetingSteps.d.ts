import { Meeting } from './meeting';
import { MeetingDeals } from './meetingDeals';
import Advance from '@civ-clone/core-science/Advance';
import Dependencies from './Dependencies';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
export type Next = (negotiation: Negotiation) => IAction | null;
export type MeetingStep = [(negotiation: Negotiation) => boolean, Next];
export interface MeetingStepRules {
  meeting: (negotiation: Negotiation) => Meeting;
  isHuman?: (player: Player) => boolean;
  hasSenate: (player: Player, other: Player) => boolean;
  overruled?: (player: Player, other: Player) => boolean;
  carriesOnAfterPeace?: boolean;
  envoyAudience?: (negotiation: Negotiation) => boolean;
  mayDemand?: (negotiation: Negotiation) => boolean;
  warCall?: (negotiation: Negotiation) => WarCallTerms | null;
  deals?: MeetingDeals;
  advanceTaken: (
    player: Player,
    advance: typeof Advance,
    negotiation: Negotiation
  ) => IAction;
  takenBy: (proposal: any, player: Player) => typeof Advance | null;
}
export interface WarCallTerms {
  against: Player;
  gift: Gold | null;
}
export interface MeetingStepNumbers {
  openKnowledge: number;
  provokingTribute: number;
  goldUnit: number;
  advanceGiftFear: number;
  goldGift: (fear: number) => number;
  quietFear?: number;
}
export declare const meetingSteps: (
  dependencies: Dependencies,
  rules: MeetingStepRules,
  numbers: MeetingStepNumbers
) => MeetingStep[];
export default meetingSteps;
