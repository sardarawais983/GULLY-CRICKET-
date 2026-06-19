import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, RefreshCw, Volume2, VolumeX, Mic, Plus, Users, Shield, 
  Compass, ArrowLeftRight, Play, Award, RotateCcw, AlertCircle 
} from 'lucide-react';

import { Team, Player, MatchSettings, TossState, BallEvent, Over, ExtraType, RecordedCommentary } from './types';
import MatchSetup from './components/MatchSetup';
import Scorecard from './components/Scorecard';
import AudioCommentaryManager from './components/AudioCommentaryManager';
import ScoringKeypad from './components/ScoringKeypad';
import { generateCommentary } from './utils/commentaryGenerator';

interface MatchCheckpoint {
  teamA: Team;
  teamB: Team;
  currentInnings: 1 | 2;
  battingTeamIndex: number;
  bowlingTeamIndex: number;
  onStrikeBatterId: string | null;
  offStrikeBatterId: string | null;
  currentBowlerId: string | null;
  currentOverBalls: BallEvent[];
  completedOvers: Over[];
  commentaryText: string;
  matchEnded: boolean;
  winner: string | null;
}

export default function App() {
  // Game Setup state
  const [matchStarted, setMatchStarted] = useState(false);
  const [teamA, setTeamA] = useState<Team | null>(null);
  const [teamB, setTeamB] = useState<Team | null>(null);
  const [settings, setSettings] = useState<MatchSettings>({ overs: 6, playersPerTeam: 6 });
  const [toss, setToss] = useState<TossState | null>(null);

  // Match Play States
  const [currentInnings, setCurrentInnings] = useState<1 | 2>(1);
  const [battingTeamIndex, setBattingTeamIndex] = useState<number>(0); // 0 or 1
  const [bowlingTeamIndex, setBowlingTeamIndex] = useState<number>(1); // 1 or 0
  
  const [onStrikeBatterId, setOnStrikeBatterId] = useState<string | null>(null);
  const [offStrikeBatterId, setOffStrikeBatterId] = useState<string | null>(null);
  const [currentBowlerId, setCurrentBowlerId] = useState<string | null>(null);

  // Tracking current over status
  const [currentOverBalls, setCurrentOverBalls] = useState<BallEvent[]>([]);
  const [completedOvers, setCompletedOvers] = useState<Over[]>([]);

  // Commentary state
  const [liveCommentaryText, setLiveCommentaryText] = useState<string>('');
  const [recordedCommentaries, setRecordedCommentaries] = useState<RecordedCommentary[]>([]);

  // Sound Controls
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Undo / Redo History arrays
  const [undoStack, setUndoStack] = useState<MatchCheckpoint[]>([]);
  const [redoStack, setRedoStack] = useState<MatchCheckpoint[]>([]);

  // Target to chase in Inning 2
  const [firstInningsScore, setFirstInningsScore] = useState<number>(0);
  const [matchEnded, setMatchEnded] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);

  // Modal displays
  const [showOverFinishedModal, setShowOverFinishedModal] = useState(false);
  const [showInningsFinishedModal, setShowInningsFinishedModal] = useState(false);

  // Setup match on completion of Setup steps
  const handleStartMatch = (initialTeamA: Team, initialTeamB: Team, matchSettings: MatchSettings, tossState: TossState) => {
    setTeamA(initialTeamA);
    setTeamB(initialTeamB);
    setSettings(matchSettings);
    setToss(tossState);

    // Set batting and bowling team indexes based on toss winner & choice
    // e.g. If Toss Winner is Team A and wants to Bat -> Batting Team Index is 0 (Team A is index 0)
    const isWinnerTeamA = tossState.winnerName === initialTeamA.name;
    const battingIndex = isWinnerTeamA 
      ? (tossState.decision === 'bat' ? 0 : 1)
      : (tossState.decision === 'bat' ? 1 : 0);

    setBattingTeamIndex(battingIndex);
    setBowlingTeamIndex(battingIndex === 0 ? 1 : 0);

    setMatchStarted(true);
  };

  const getBattingTeam = (): Team => {
    if (!teamA || !teamB) throw new Error("Teams not initialized");
    return battingTeamIndex === 0 ? teamA : teamB;
  };

  const getBowlingTeam = (): Team => {
    if (!teamA || !teamB) throw new Error("Teams not initialized");
    return bowlingTeamIndex === 0 ? teamA : teamB;
  };

  // Helper selectors for players who haven't batted yet
  const getAvailableBatters = (): Player[] => {
    const batTeam = getBattingTeam();
    return batTeam.players.filter(p => !p.hasBatted && !p.isOut && p.id !== onStrikeBatterId && p.id !== offStrikeBatterId);
  };

  // Get eligible bowlers (cannot bowl previous over if any)
  const getAvailableBowlers = (): Player[] => {
    const bowlTeam = getBowlingTeam();
    const lastOverBowlerName = completedOvers.length > 0 
      ? completedOvers[completedOvers.length - 1].bowlerName 
      : null;
    return bowlTeam.players.filter(p => p.name !== lastOverBowlerName);
  };

  // Safe wrapper for trigger checkpoint state save
  const captureCheckpointState = (): MatchCheckpoint => ({
    teamA: JSON.parse(JSON.stringify(teamA)),
    teamB: JSON.parse(JSON.stringify(teamB)),
    currentInnings,
    battingTeamIndex,
    bowlingTeamIndex,
    onStrikeBatterId,
    offStrikeBatterId,
    currentBowlerId,
    currentOverBalls: [...currentOverBalls],
    completedOvers: [...completedOvers],
    commentaryText: liveCommentaryText,
    matchEnded,
    winner,
  });

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    
    // Save current as redo point
    const currentPoint = captureCheckpointState();
    setRedoStack([currentPoint, ...redoStack]);

    // Restore from stack top
    const prevPoint = undoStack[0];
    setUndoStack(undoStack.slice(1));

    setTeamA(prevPoint.teamA);
    setTeamB(prevPoint.teamB);
    setCurrentInnings(prevPoint.currentInnings);
    setBattingTeamIndex(prevPoint.battingTeamIndex);
    setBowlingTeamIndex(prevPoint.bowlingTeamIndex);
    setOnStrikeBatterId(prevPoint.onStrikeBatterId);
    setOffStrikeBatterId(prevPoint.offStrikeBatterId);
    setCurrentBowlerId(prevPoint.currentBowlerId);
    setCurrentOverBalls(prevPoint.currentOverBalls);
    setCompletedOvers(prevPoint.completedOvers);
    setLiveCommentaryText(prevPoint.commentaryText);
    setMatchEnded(prevPoint.matchEnded);
    setWinner(prevPoint.winner);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;

    // Save current as undo point
    const currentPoint = captureCheckpointState();
    setUndoStack([currentPoint, ...undoStack]);

    const nextPoint = redoStack[0];
    setRedoStack(redoStack.slice(1));

    setTeamA(nextPoint.teamA);
    setTeamB(nextPoint.teamB);
    setCurrentInnings(nextPoint.currentInnings);
    setBattingTeamIndex(nextPoint.battingTeamIndex);
    setBowlingTeamIndex(nextPoint.bowlingTeamIndex);
    setOnStrikeBatterId(nextPoint.onStrikeBatterId);
    setOffStrikeBatterId(nextPoint.offStrikeBatterId);
    setCurrentOverBalls(nextPoint.currentOverBalls);
    setCompletedOvers(nextPoint.completedOvers);
    setLiveCommentaryText(nextPoint.commentaryText);
    setMatchEnded(nextPoint.matchEnded);
    setWinner(nextPoint.winner);
  };

  // Main Event Scoring Handler
  const handleScoreBall = (scoreArgs: {
    runs: number;
    extraType: ExtraType;
    extraRuns: number;
    isWicket: boolean;
    wicketType?: 'bowled' | 'caught' | 'runout' | 'lbw' | 'stumped' | 'hitwicket';
    dismissedBatterId?: string;
  }) => {
    if (!teamA || !teamB || matchEnded) return;

    // Save checkpoint first
    const checkpoint = captureCheckpointState();
    setUndoStack([checkpoint, ...undoStack]);
    setRedoStack([]); // Clear redo upon new actions

    // Create deep copies to mutate
    const updatedTeamA = JSON.parse(JSON.stringify(teamA)) as Team;
    const updatedTeamB = JSON.parse(JSON.stringify(teamB)) as Team;

    const bIndex = battingTeamIndex;
    const boIndex = bowlingTeamIndex;

    const batTeam = bIndex === 0 ? updatedTeamA : updatedTeamB;
    const bowlTeam = boIndex === 0 ? updatedTeamA : updatedTeamB;

    const striker = batTeam.players.find(p => p.id === onStrikeBatterId);
    const nonStriker = batTeam.players.find(p => p.id === offStrikeBatterId);
    const bowler = bowlTeam.players.find(p => p.id === currentBowlerId);

    if (!striker || !bowler) {
      alert("Please configure both batsmen and a bowler before scoring!");
      return;
    }

    const { runs, extraType, extraRuns, isWicket, wicketType, dismissedBatterId } = scoreArgs;

    // Local stats trackers
    let recordedRuns = runs;
    let isRebowl = false;

    // Mark batsman who entered the pitch
    striker.hasBatted = true;
    if (nonStriker) nonStriker.hasBatted = true;
    bowler.hasBowled = true;

    // 1. Process Extras
    if (extraType) {
      if (extraType === 'wd') {
        batTeam.wides += 1;
        batTeam.runs += extraRuns;
        bowler.runsConceded += extraRuns;
        isRebowl = true;
      } else if (extraType === 'nb') {
        batTeam.noBalls += 1;
        batTeam.runs += extraRuns + runs;
        bowler.runsConceded += extraRuns + runs;
        striker.runsScored += runs;
        if (runs === 4) striker.fours += 1;
        if (runs === 6) striker.sixes += 1;
        isRebowl = true;
      } else if (extraType === 'lb' || extraType === 'b') {
        if (extraType === 'lb') batTeam.legByes += extraRuns;
        if (extraType === 'b') batTeam.byes += extraRuns;
        
        batTeam.runs += extraRuns;
        bowler.runsConceded += extraRuns;
        
        // Ball is counted, but striker doesn't get run credits
        striker.ballsFaced += 1;
        bowler.ballsBowled += 1;
      }
    } else {
      // Normal delivery scoring
      batTeam.runs += runs;
      bowler.runsConceded += runs;
      
      striker.runsScored += runs;
      striker.ballsFaced += 1;
      if (runs === 4) striker.fours += 1;
      if (runs === 6) striker.sixes += 1;

      bowler.ballsBowled += 1;
    }

    // 2. Process Dismissal / Wickets
    let finalWicketOccurred = false;
    let outBatterName = '';

    if (isWicket && wicketType) {
      batTeam.wickets += 1;
      finalWicketOccurred = true;

      const victimId = dismissedBatterId || onStrikeBatterId;
      const victim = batTeam.players.find(p => p.id === victimId);

      if (victim) {
        victim.isOut = true;
        victim.howOut = {
          type: wicketType,
          bowlerName: bowler.name
        };
        outBatterName = victim.name;

        // Bowler gets wickets credit (except run out)
        if (wicketType !== 'runout') {
          bowler.wickets += 1;
        }

        // Clean out states for dismissed players
        if (victim.id === onStrikeBatterId) {
          setOnStrikeBatterId(null);
        } else if (victim.id === offStrikeBatterId) {
          setOnStrikeBatterId(null); // Simple safety fallback
          setOffStrikeBatterId(null);
        }
      }
    }

    // Update active matching ball status
    const currentBallsInActiveOver = isRebowl ? currentOverBalls.length : currentOverBalls.length + 1;
    const comment = generateCommentary(
      striker.name,
      bowler.name,
      runs,
      extraType,
      isWicket,
      wicketType
    );

    const matchBallEvent: BallEvent = {
      id: Math.random().toString(36).substr(2, 9),
      ballNumber: currentBallsInActiveOver,
      batterName: striker.name,
      bowlerName: bowler.name,
      runs,
      extraType,
      extraRuns,
      isWicket,
      wicketType,
      commentaryText: comment,
    };

    const newOverBalls = [...currentOverBalls, matchBallEvent];
    setCurrentOverBalls(newOverBalls);
    setLiveCommentaryText(comment);

    // Apply incremental ball stats for bowling team
    if (!isRebowl) {
      batTeam.balls += 1;
    }

    // 3. Check for strike rotation on odd runs (if no wickets fell, or did and runner was intact)
    if (!isWicket && (runs === 1 || runs === 3 || runs === 5)) {
      const activeStrike = onStrikeBatterId;
      const activeNonStrike = offStrikeBatterId;
      setOnStrikeBatterId(activeNonStrike);
      setOffStrikeBatterId(activeStrike);
    }

    // 4. Over Finished Handling
    const actualDeliveries = newOverBalls.filter(b => b.extraType !== 'wd' && b.extraType !== 'nb').length;
    let isOverFinished = false;

    if (actualDeliveries === 6) {
      isOverFinished = true;
    }

    // Write-back updated team records
    setTeamA(updatedTeamA);
    setTeamB(updatedTeamB);

    // 5. Inning Completion checks
    const activeRunningBatTeam = bIndex === 0 ? updatedTeamA : updatedTeamB;
    const isAllOut = activeRunningBatTeam.wickets >= activeRunningBatTeam.players.length - 1;
    const totalMaxBalls = settings.overs * 6;
    const isOversLimitReached = activeRunningBatTeam.balls >= totalMaxBalls;

    // Check second innings victory checks
    let targetChased = false;
    if (currentInnings === 2 && activeRunningBatTeam.runs >= firstInningsScore) {
      targetChased = true;
    }

    if (targetChased) {
      // Second inning chasing team won!
      setWinner(activeRunningBatTeam.name);
      setMatchEnded(true);
      return;
    }

    if (isAllOut || isOversLimitReached) {
      if (currentInnings === 1) {
        // Record Target Score
        const scoreToBeat = activeRunningBatTeam.runs + 1;
        setFirstInningsScore(scoreToBeat);
        
        // Push current over into completed storage
        const currentBowler = bowlTeam.players.find(p => p.id === currentBowlerId);
        const finalCompiledOver: Over = {
          overNumber: completedOvers.length + 1,
          bowlerName: currentBowler ? currentBowler.name : 'Unknown Bowler',
          balls: newOverBalls,
        };
        const nextCompletedOversList = [...completedOvers, finalCompiledOver];

        // Trigger Switch Innings Workflow
        handleEndFirstInnings(scoreToBeat, updatedTeamA, updatedTeamB, nextCompletedOversList);
      } else {
        // 2nd innings ended, target was NOT chased. Bowling team won!
        const targetBowlingTeam = bowlTeam;
        setWinner(targetBowlingTeam.name);
        setMatchEnded(true);
      }
      return;
    }

    // Post-over completion (non-innings complete) handles next over bowler selection reset
    if (isOverFinished) {
      // Push over into completed list
      const finalCompiledOver: Over = {
        overNumber: completedOvers.length + 1,
        bowlerName: bowler.name,
        balls: newOverBalls,
      };
      setCompletedOvers([...completedOvers, finalCompiledOver]);
      setCurrentOverBalls([]); // Clear current over track

      // Rotate strike automatically on over-completion
      const sId = onStrikeBatterId;
      const nsId = offStrikeBatterId;
      
      // Rotate if they were both assigned
      if (sId && nsId) {
        setOnStrikeBatterId(nsId);
        setOffStrikeBatterId(sId);
      } else if (nsId && !sId) {
        setOnStrikeBatterId(nsId);
        setOffStrikeBatterId(null);
      }

      // Reset bowler to choose another bowler
      setCurrentBowlerId(null);
      setShowOverFinishedModal(true);
    }
  };

  const handleEndFirstInnings = (
    targetScore: number, 
    latestTeamA: Team, 
    latestTeamB: Team, 
    lastCompletedOvers: Over[]
  ) => {
    // Switch innings states
    setCurrentInnings(2);
    setCompletedOvers([]);
    setCurrentOverBalls([]);

    // Swaps batsman & bowling indexes
    const prevBatIndex = battingTeamIndex;
    const nextBatIndex = prevBatIndex === 0 ? 1 : 0;
    setBattingTeamIndex(nextBatIndex);
    setBowlingTeamIndex(prevBatIndex);

    setOnStrikeBatterId(null);
    setOffStrikeBatterId(null);
    setCurrentBowlerId(null);

    setShowInningsFinishedModal(true);
  };

  // Switch Strike Manually (Subtle convenience tool!)
  const handleSwapStrike = () => {
    const sId = onStrikeBatterId;
    const nsId = offStrikeBatterId;
    setOnStrikeBatterId(nsId);
    setOffStrikeBatterId(sId);
  };

  // Recording triggers of manual Voice commentary
  const handleAddVoiceRecordOnBall = (audioUrl: string, duration: number) => {
    if (!teamA || !teamB) return;
    
    // Get label like Over 1.4
    const activeOversString = `${completedOvers.length}.${currentOverBalls.length}`;
    
    const record: RecordedCommentary = {
      id: Math.random().toString(36).substr(2, 9),
      matchId: 'gully-match-1',
      ballId: currentOverBalls.length > 0 ? currentOverBalls[currentOverBalls.length - 1].id : 'over-completed-event',
      ballLabel: `Over ${activeOversString}`,
      commentaryText: liveCommentaryText || "Live gully cricket audio moment!",
      audioUrl,
      duration,
      timestamp: Date.now()
    };

    setRecordedCommentaries([record, ...recordedCommentaries]);
  };

  const handleDeleteCommentary = (recordId: string) => {
    setRecordedCommentaries(recordedCommentaries.filter(r => r.id !== recordId));
  };

  const handleResetMatch = () => {
    if (window.confirm("Are you sure you want to end this match and return to team/player setup?")) {
      setMatchStarted(false);
      setTeamA(null);
      setTeamB(null);
      setToss(null);
      setCurrentInnings(1);
      setOnStrikeBatterId(null);
      setOffStrikeBatterId(null);
      setCurrentBowlerId(null);
      setCurrentOverBalls([]);
      setCompletedOvers([]);
      setLiveCommentaryText('');
      setRecordedCommentaries([]);
      setUndoStack([]);
      setRedoStack([]);
      setWinner(null);
      setMatchEnded(false);
    }
  };

  // Convert balls count to a customized read-friendly overs string
  const getOversString = (balls: number) => {
    const overs = Math.floor(balls / 6);
    const remBalls = balls % 6;
    return `${overs}.${remBalls}`;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans transition-all selection:bg-green-500 selection:text-slate-950">
      
      {/* Top Banner Toolbar */}
      <header className="bg-slate-900 border-b border-slate-800 py-3.5 px-4 md:px-8 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-orange-500" />
          <span className="font-mono text-xs uppercase bg-slate-950 border border-slate-700/80 rounded px-2.5 py-1 text-orange-500 font-black tracking-widest">
            Gully Cricket
          </span>
          {matchStarted && (
            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-orange-500/10 text-orange-400 border border-orange-500/20 rounded text-[9px] font-black uppercase tracking-widest">
              • Live Scores
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2 bg-slate-950 hover:bg-slate-800 rounded border border-slate-700 text-slate-400 hover:text-white transition"
            title="Toggle Commentary Audio readout"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-orange-500" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>
          
          {matchStarted && (
            <button
              onClick={handleResetMatch}
              className="py-1.5 px-3.5 bg-red-600/10 hover:bg-red-650/20 text-red-450 hover:text-red-400 rounded text-[10px] font-bold uppercase tracking-wider border border-red-500/30 transition flex items-center gap-1.5 animate-pulse"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Match
            </button>
          )}
        </div>
      </header>

      {/* Main Container viewport */}
      <main className="flex-grow flex flex-col">
        <AnimatePresence mode="wait">
          {!matchStarted ? (
            <motion.div
              key="setup"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="flex-grow w-full"
            >
              <MatchSetup onStartMatch={handleStartMatch} />
            </motion.div>
          ) : (
            <motion.div
              key="playboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-3 md:p-6 max-w-7xl mx-auto w-full space-y-4"
            >
              
              {/* Giant Live Score Board Header */}
              <div className="bg-slate-900/40 border border-slate-700 rounded-xl p-6 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 blur-3xl rounded-full"></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -invert pointer-events-none opacity-[0.02] select-none text-9xl font-black tracking-widest text-orange-500">
                  GULLY
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  
                  {/* Left Big Numbers info (Runs / Wickets) */}
                  <div className="md:col-span-4 space-y-1.5 flex flex-col justify-center border-b md:border-b-0 md:border-r border-slate-800 pb-4 md:pb-0 pr-0 md:pr-4">
                    <span className="text-[10px] text-orange-505 text-orange-500 font-black uppercase tracking-widest flex items-center gap-1.5">
                      🏏 {getBattingTeam().name} BATTING
                    </span>
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-5xl md:text-6xl font-black text-white tracking-tighter leading-none">
                        {getBattingTeam().runs}
                      </span>
                      <span className="text-3xl md:text-4xl font-light text-slate-500">/</span>
                      <span className="text-4xl md:text-5xl font-black text-orange-500">
                        {getBattingTeam().wickets}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-[10px] uppercase tracking-wider text-slate-500 pt-1 font-bold">
                      <span>Overs: <strong className="text-slate-200">{getOversString(getBattingTeam().balls)} / {settings.overs}</strong></span>
                      <span>Run Rate: <strong className="text-slate-200">
                        {getBattingTeam().balls > 0 
                          ? ((getBattingTeam().runs / getBattingTeam().balls) * 6).toFixed(2) 
                          : '0.00'}
                      </strong></span>
                    </div>
                  </div>

                  {/* Middle active batsman & bowler tracker */}
                  <div className="md:col-span-5 space-y-3">
                    
                    {/* Batsmen lineup */}
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs font-semibold text-slate-450">
                        <span>Batsman in Action</span>
                        <span>Runs (Balls)</span>
                      </div>
                      
                      <div className="space-y-1.5">
                        {/* On strike batsmen */}
                        <div className="flex justify-between items-center bg-slate-950/40 p-2.5 rounded border border-slate-700">
                          <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></span>
                            {onStrikeBatterId ? (
                              <span className="font-bold text-sm text-slate-100 flex items-center gap-1.5">
                                {getBattingTeam().players.find(p => p.id === onStrikeBatterId)?.name}
                                <span className="text-[9px] bg-orange-500/10 text-orange-400 border border-orange-500/20 font-black px-1.5 py-0.5 rounded">STRIKE</span>
                              </span>
                            ) : (
                              <span className="text-xs text-yellow-450 italic font-medium">Click "Choose Batter" below ⬇️</span>
                            )}
                          </div>
                          {onStrikeBatterId && (
                            <div className="text-sm font-mono font-black text-white">
                              {getBattingTeam().players.find(p => p.id === onStrikeBatterId)?.runsScored}
                              <span className="text-slate-450 font-normal text-xs"> ({getBattingTeam().players.find(p => p.id === onStrikeBatterId)?.ballsFaced})</span>
                            </div>
                          )}
                        </div>

                        {/* Off strike batsmen */}
                        <div className="flex justify-between items-center bg-slate-950/20 p-2.5 rounded border border-slate-800">
                          <div className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-600"></span>
                            {offStrikeBatterId ? (
                              <span className="font-bold text-sm text-slate-300">
                                {getBattingTeam().players.find(p => p.id === offStrikeBatterId)?.name}
                              </span>
                            ) : (
                              <span className="text-xs text-yellow-450 italic font-medium">Click "Choose Batter" below ⬇️</span>
                            )}
                          </div>
                          {offStrikeBatterId && (
                            <div className="text-sm font-mono font-black text-slate-300">
                              {getBattingTeam().players.find(p => p.id === offStrikeBatterId)?.runsScored}
                              <span className="text-slate-450 font-normal text-xs"> ({getBattingTeam().players.find(p => p.id === offStrikeBatterId)?.ballsFaced})</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Manual strike rotate button */}
                      {onStrikeBatterId && offStrikeBatterId && (
                        <div className="flex justify-end pr-1">
                          <button
                            type="button"
                            onClick={handleSwapStrike}
                            className="text-[9px] uppercase tracking-widest flex items-center gap-1 font-black text-orange-400 hover:text-white bg-orange-500/10 py-1.5 px-3 border border-orange-500/20 rounded transition"
                          >
                            <ArrowLeftRight className="w-3 h-3 text-orange-500" /> Swap Strike
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Bowler tracker */}
                    <div className="border-t border-slate-850 pt-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-450 font-semibold">Active Bowler:</span>
                        {currentBowlerId ? (
                          <span className="text-xs font-black text-slate-200">
                            {getBowlingTeam().players.find(p => p.id === currentBowlerId)?.name}
                          </span>
                        ) : (
                          <span className="text-xs text-yellow-450 italic font-medium">Select Bowler below ⬇️</span>
                        )}
                      </div>
                      
                      {currentBowlerId && (
                        <div className="text-xs font-mono text-slate-400 font-bold">
                          {getOversString(getBowlingTeam().players.find(p => p.id === currentBowlerId)?.ballsBowled || 0)} - 
                          {getBowlingTeam().players.find(p => p.id === currentBowlerId)?.runsConceded} - 
                          <span className="text-orange-500 font-black">{getBowlingTeam().players.find(p => p.id === currentBowlerId)?.wickets}</span>
                        </div>
                      )}
                    </div>

                  </div>

                  {/* Right: Target info / Match Progress */}
                  <div className="md:col-span-3 bg-slate-950/20 border border-slate-700 rounded p-4 h-full flex flex-col justify-center text-center gap-1">
                    {currentInnings === 2 ? (
                      <div className="space-y-1">
                        <p className="text-[10px] uppercase tracking-widest text-orange-500 font-black">🌟 TARGET CHASE MODE</p>
                        <h4 className="text-3xl font-extrabold text-white font-mono">{firstInningsScore} Runs</h4>
                        <div className="text-slate-400 text-xs mt-1 leading-snug font-semibold">
                          {getBattingTeam().name} needs <strong className="text-orange-400 font-bold">{firstInningsScore - getBattingTeam().runs}</strong> runs of <strong className="text-orange-400 font-bold">{(settings.overs * 6) - getBattingTeam().balls}</strong> balls left!
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-0.5 text-center">
                        <Trophy className="w-5 h-5 text-orange-550 text-orange-550 text-orange-500 mx-auto animate-bounce mb-1" />
                        <span className="text-[10px] tracking-widest text-slate-500 font-bold block uppercase">1st Innings Power</span>
                        <p className="text-xs text-slate-300 leading-normal max-w-40 mx-auto mt-1 font-semibold">
                          Build a huge target for <span className="text-orange-400 font-bold">{getBowlingTeam().name}</span> to chase!
                        </p>
                      </div>
                    )}
                  </div>

                </div>

                {/* Over Tracker Circles */}
                <div className="mt-5 border-t border-slate-850 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-400 font-mono">This Over:</span>
                    <div className="flex flex-wrap gap-2">
                      {currentOverBalls.length === 0 ? (
                        <div className="text-xs text-slate-500 font-medium italic">Ready for first delivery...</div>
                      ) : (
                        currentOverBalls.map((b) => {
                          const isWkt = b.isWicket;
                          const isBoundary = b.runs === 4 || b.runs === 6;
                          const isExtra = b.extraType !== null;
                          
                          let bgClass = "bg-slate-800 text-slate-300";
                          let labelText = `${b.runs}`;

                          if (isWkt) {
                            bgClass = "bg-red-600 text-white border border-red-500 font-black rounded";
                            labelText = "W";
                          } else if (b.runs === 6) {
                            bgClass = "bg-orange-605 bg-orange-600 text-white font-black animate-pulse rounded border border-orange-500";
                            labelText = "6";
                          } else if (b.runs === 4) {
                            bgClass = "bg-orange-500 text-white font-bold rounded border border-orange-400";
                            labelText = "4";
                          } else if (isExtra) {
                            bgClass = "bg-slate-800 text-orange-400 border border-slate-700 rounded";
                            labelText = b.extraType === 'wd' ? 'Wd' : b.extraType === 'nb' ? 'Nb' : `${b.runs}${b.extraType}`;
                          }

                          return (
                            <div 
                              key={b.id} 
                              className={`w-7 h-7 rounded flex items-center justify-center text-xs font-bold font-mono transition-transform hover:scale-105 shadow-inner ${bgClass}`}
                              title={b.commentaryText}
                            >
                              {labelText}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="text-xs font-mono font-bold text-slate-450">
                    Partnership: <span className="text-white">
                      {/* Estimate active Partnership scoring */}
                      {getBattingTeam().runs} runs ({getBattingTeam().balls} balls)
                    </span>
                  </div>
                </div>

              </div>

              {/* Player Chooser block (displays conditional widgets if players are not selected) */}
              <AnimatePresence>
                {(!onStrikeBatterId || !offStrikeBatterId || !currentBowlerId) && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="bg-slate-950/25 border border-slate-700 rounded p-5 space-y-4 shadow-xl"
                  >
                    <div className="flex items-center gap-2 text-orange-500">
                      <AlertCircle className="w-4 h-4 animate-bounce" />
                      <h4 className="font-bold text-xs uppercase tracking-widest">Match Action Selectors Required</h4>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      
                      {/* On strike chooser */}
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-450 tracking-wider block">1. Selected Striker (Batsman)</label>
                        {onStrikeBatterId ? (
                          <div className="p-2 bg-slate-900 rounded-xl text-xs font-bold text-green-400">
                            ✅ {getBattingTeam().players.find(p => p.id === onStrikeBatterId)?.name} is striking
                          </div>
                        ) : (
                          <select
                            onChange={(e) => setOnStrikeBatterId(e.target.value || null)}
                            className="w-full bg-slate-900 border border-amber-500/30 text-xs py-2 px-3.5 rounded-xl text-white outline-none focus:ring-1 focus:ring-amber-500"
                          >
                            <option value="">-- Choose Striker --</option>
                            {getAvailableBatters().map((bat) => (
                              <option key={bat.id} value={bat.id}>{bat.name} (not batted)</option>
                            ))}
                          </select>
                        )}
                      </div>

                      {/* Off strike chooser */}
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-450 tracking-wider block">2. Selected Non-Striker (Batsman)</label>
                        {offStrikeBatterId ? (
                          <div className="p-2 bg-slate-900 rounded-xl text-xs font-bold text-emerald-400">
                            ✅ {getBattingTeam().players.find(p => p.id === offStrikeBatterId)?.name} is on non-strike
                          </div>
                        ) : (
                          <select
                            onChange={(e) => setOffStrikeBatterId(e.target.value || null)}
                            className="w-full bg-slate-900 border border-amber-500/30 text-xs py-2 px-3.5 rounded-xl text-white outline-none focus:ring-1 focus:ring-amber-500"
                          >
                            <option value="">-- Choose Non-striker --</option>
                            {getAvailableBatters().map((bat) => (
                              <option key={bat.id} value={bat.id}>{bat.name} (not batted)</option>
                            ))}
                          </select>
                        )}
                      </div>

                      {/* Bowler chooser */}
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-slate-450 tracking-wider block">3. Selected Over Bowler</label>
                        {currentBowlerId ? (
                          <div className="p-2 bg-slate-900 rounded-xl text-xs font-bold text-red-400">
                            ✅ {getBowlingTeam().players.find(p => p.id === currentBowlerId)?.name} is bowling
                          </div>
                        ) : (
                          <select
                            onChange={(e) => setCurrentBowlerId(e.target.value || null)}
                            className="w-full bg-slate-900 border border-amber-500/30 text-xs py-2 px-3.5 rounded-xl text-white outline-none focus:ring-1 focus:ring-amber-500"
                          >
                            <option value="">-- Choose Bowler --</option>
                            {getAvailableBowlers().map((bowl) => (
                              <option key={bowl.id} value={bowl.id}>{bowl.name} (bowl stats: {bowl.wickets} wkt)</option>
                            ))}
                          </select>
                        )}
                      </div>

                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Live Play Action Zone */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                
                {/* Scoring input column */}
                <div className="lg:col-span-8">
                  <ScoringKeypad
                    battingTeam={getBattingTeam()}
                    bowlingTeam={getBowlingTeam()}
                    onStrikeBatterId={onStrikeBatterId}
                    offStrikeBatterId={offStrikeBatterId}
                    currentBowlerId={currentBowlerId}
                    onScoreBall={handleScoreBall}
                    onUndo={handleUndo}
                    onRedo={handleRedo}
                    canUndo={undoStack.length > 0}
                    canRedo={redoStack.length > 0}
                  />
                </div>

                {/* Commentary recording section */}
                <div className="lg:col-span-4">
                  <AudioCommentaryManager
                    currentBallLabel={`Over ${completedOvers.length}.${currentOverBalls.length + 1}`}
                    commentaryText={liveCommentaryText}
                    onAddVoiceRecord={handleAddVoiceRecordOnBall}
                    recordedCommentaries={recordedCommentaries}
                    onDeleteCommentary={handleDeleteCommentary}
                  />
                </div>

              </div>

              {/* Full Detailed scorecard report */}
              <div className="w-full mt-4">
                <Scorecard
                  teamA={teamA}
                  teamB={teamB}
                  battingTeamIndex={battingTeamIndex}
                  onStrikeBatterId={onStrikeBatterId}
                  offStrikeBatterId={offStrikeBatterId}
                  currentBowlerId={currentBowlerId}
                />
              </div>

            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* End Match Overlay Card */}
      {matchEnded && (
        <div className="fixed inset-0 bg-slate-950/90 z-50 flex items-center justify-center p-4 backdrop-blur-md">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-slate-900 border border-yellow-500/30 rounded-3xl p-8 max-w-lg w-full text-center space-y-6 shadow-2xl relative"
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-yellow-500 text-stone-950 p-4 rounded-full border-4 border-slate-900">
              <Trophy className="w-10 h-10 animate-bounce" />
            </div>

            <div className="pt-6">
              <span className="text-xs uppercase font-mono tracking-widest text-yellow-450 font-black">🏆 MATCH FINISHED RESULT 🏆</span>
              <h2 className="text-3xl font-extrabold text-white tracking-tight mt-1">
                {winner} IS VICTORIOUS!
              </h2>
              <p className="text-sm text-slate-400 mt-2 italic">
                Match concluded successfully offline on Gully Crix.
              </p>
            </div>

            {/* Showcase key stats */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3 font-mono text-xs">
              <div className="flex justify-between text-slate-400 border-b border-slate-900 pb-2">
                <span>{teamA?.name} score:</span>
                <span className="text-white font-extrabold">{teamA?.runs}/{teamA?.wickets} ({getOversString(teamA?.balls || 0)} ov)</span>
              </div>
              <div className="flex justify-between text-slate-400 pb-1">
                <span>{teamB?.name} score:</span>
                <span className="text-white font-extrabold">{teamB?.runs}/{teamB?.wickets} ({getOversString(teamB?.balls || 0)} ov)</span>
              </div>
            </div>

            {/* Commentary clips playback list summaries */}
            {recordedCommentaries.length > 0 && (
              <div className="text-left space-y-1.5">
                <span className="text-[10px] text-slate-450 uppercase font-black tracking-wider block">🎵 Recorded Highlights Playback ({recordedCommentaries.length} clips)</span>
                <div className="max-h-36 overflow-y-auto space-y-1 bg-slate-950/40 p-2.5 rounded-xl border border-slate-850">
                  {recordedCommentaries.map((clip) => (
                    <div key={clip.id} className="flex justify-between items-center text-xs text-slate-300 bg-slate-900 p-1.5 rounded">
                      <span>🎤 {clip.ballLabel} Commentary block</span>
                      <button
                        type="button"
                        onClick={() => {
                          const audio = new Audio(clip.audioUrl);
                          audio.play().catch(e => console.error(e));
                        }}
                        className="text-green-405 hover:text-green-300 font-extrabold"
                      >
                        Listen ▶️
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={() => {
                setMatchStarted(false);
                setTeamA(null);
                setTeamB(null);
                setWinner(null);
                setMatchEnded(false);
                setRecordedCommentaries([]);
                setUndoStack([]);
                setRedoStack([]);
                setCurrentOverBalls([]);
                setCompletedOvers([]);
              }}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 text-stone-950 py-3.5 rounded-2xl font-black text-sm transition tracking-wider shadow-lg"
            >
              🎉 SCRAP & SETUP NEW MATCH
            </button>
          </motion.div>
        </div>
      )}

      {/* Over Finished Intermediary Screen Popup */}
      {showOverFinishedModal && (
        <div className="fixed inset-0 bg-slate-950/80 z-45 flex items-center justify-center p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-slate-900 border border-slate-750 p-6 rounded-3xl text-center max-w-sm w-full space-y-4 shadow-xl"
          >
            <div className="bg-green-600/10 text-green-400 p-3 mx-auto w-12 h-12 rounded-full border border-green-500/20 flex items-center justify-center font-black">
              🏁
            </div>
            <h3 className="text-xl font-extrabold text-white">OVER COMPLETED!</h3>
            <p className="text-xs text-slate-400 leading-normal">
              First part of matches completed. Please select the next bowler for the upcoming over.
            </p>
            <button
              onClick={() => setShowOverFinishedModal(false)}
              className="w-full bg-slate-800 hover:bg-slate-750 text-slate-200 py-2.5 rounded-xl text-xs font-bold transition border border-slate-700"
            >
              Continue to next over
            </button>
          </motion.div>
        </div>
      )}

      {/* Innings Completed Transition Modal */}
      {showInningsFinishedModal && (
        <div className="fixed inset-0 bg-slate-950/85 z-45 flex items-center justify-center p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-slate-900 border border-yellow-500/20 p-6 rounded-3xl text-center max-w-md w-full space-y-5 shadow-2xl"
          >
            <span className="text-3xl">🏁</span>
            <div className="space-y-1">
              <span className="text-[10px] text-yellow-500 uppercase tracking-widest font-black leading-none font-mono">Completed Innings</span>
              <h3 className="text-xl font-extrabold text-white">INNINGS ENDED!</h3>
            </div>
            
            <p className="text-sm text-slate-350 bg-slate-950 border border-slate-850 p-3.5 rounded-xl font-mono">
              Target Score to Win: <strong className="text-yellow-405 text-lg font-black">{firstInningsScore} Runs</strong>
            </p>
            
            <p className="text-xs text-slate-400 leading-relaxed px-4">
              Teams are switching places. The bowling team gets ready to bat and chase the target. Configure your new lineups to resume scoring!
            </p>

            <button
              onClick={() => setShowInningsFinishedModal(false)}
              className="w-full bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-450 hover:to-amber-550 text-slate-950 py-3 rounded-2xl text-xs font-black transition-all shadow-lg"
            >
              Start Second Innings Chase!
            </button>
          </motion.div>
        </div>
      )}

    </div>
  );
}
