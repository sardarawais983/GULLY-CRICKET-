export interface Player {
  id: string;
  name: string;
  // Batting stats
  runsScored: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  howOut?: {
    type: string;
    bowlerName?: string;
  };
  hasBatted: boolean;
  // Bowling stats
  oversBowled: number;
  ballsBowled: number;
  runsConceded: number;
  wickets: number;
  maidens: number;
  hasBowled: boolean;
}

export interface Team {
  name: string;
  color: string;
  players: Player[];
  runs: number;
  wickets: number;
  balls: number;
  wides: number;
  noBalls: number;
  legByes: number;
  byes: number;
}

export type ExtraType = 'wd' | 'nb' | 'lb' | 'b' | null;

export interface BallEvent {
  id: string;
  ballNumber: number; // 1 to 6
  batterName: string;
  bowlerName: string;
  runs: number;
  extraType: ExtraType;
  extraRuns: number;
  isWicket: boolean;
  wicketType?: 'bowled' | 'caught' | 'runout' | 'lbw' | 'stumped' | 'hitwicket';
  commentaryText: string;
  audioUrl?: string; // Voice commentary recording URL
  audioDuration?: number; // Duration of recording in seconds
}

export interface Over {
  overNumber: number;
  bowlerName: string;
  balls: BallEvent[];
}

export interface TossState {
  isCompleted: boolean;
  calledBy: string; // 'Team A' or 'Team B'
  choice: 'heads' | 'tails';
  winnerName: string;
  decision: 'bat' | 'bowl';
}

export interface MatchSettings {
  overs: number;
  playersPerTeam: number;
}

export interface RecordedCommentary {
  id: string;
  matchId: string;
  ballId: string;
  ballLabel: string; // e.g., "Over 1.3"
  commentaryText: string;
  audioUrl: string;
  duration: number;
  timestamp: number;
}
