import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Coins, Plus, Trash2, Trophy, ArrowRight, Eye, ShieldAlert } from 'lucide-react';
import { Team, Player, TossState, MatchSettings } from '../types';

interface MatchSetupProps {
  onStartMatch: (teamA: Team, teamB: Team, settings: MatchSettings, toss: TossState) => void;
}

const DEFAULT_TEAM_A_PLAYERS = ['Awais', 'Ali', 'Ahmad', 'Salman', 'Adeel', 'Hamza'];
const DEFAULT_TEAM_B_PLAYERS = ['Zain', 'Sajid', 'Bilal', 'Waqas', 'Usman', 'Raza'];

export default function MatchSetup({ onStartMatch }: MatchSetupProps) {
  const [teamAName, setTeamAName] = useState('Team A');
  const [teamBName, setTeamBName] = useState('Team B');
  const [teamAPlayers, setTeamAPlayers] = useState<string[]>(DEFAULT_TEAM_A_PLAYERS);
  const [teamBPlayers, setTeamBPlayers] = useState<string[]>(DEFAULT_TEAM_B_PLAYERS);
  
  // Player edit inputs
  const [newPlayerA, setNewPlayerA] = useState('');
  const [newPlayerB, setNewPlayerB] = useState('');

  // Match settings
  const [oversCount, setOversCount] = useState<number>(6);
  const [isCustomOvers, setIsCustomOvers] = useState(false);
  const [customOversInput, setCustomOversInput] = useState('');

  // Toss State
  const [tossCompleted, setTossCompleted] = useState(false);
  const [tossCaller, setTossCaller] = useState<'A' | 'B'>('A');
  const [tossChoice, setTossChoice] = useState<'heads' | 'tails'>('heads');
  const [isSpinning, setIsSpinning] = useState(false);
  const [tossWinner, setTossWinner] = useState<'A' | 'B' | null>(null);
  const [tossDecision, setTossDecision] = useState<'bat' | 'bowl' | null>(null);
  const [tossResultSide, setTossResultSide] = useState<'heads' | 'tails' | null>(null);

  const addPlayerA = () => {
    if (newPlayerA.trim() && !teamAPlayers.includes(newPlayerA.trim())) {
      setTeamAPlayers([...teamAPlayers, newPlayerA.trim()]);
      setNewPlayerA('');
    }
  };

  const addPlayerB = () => {
    if (newPlayerB.trim() && !teamBPlayers.includes(newPlayerB.trim())) {
      setTeamBPlayers([...teamBPlayers, newPlayerB.trim()]);
      setNewPlayerB('');
    }
  };

  const removePlayerA = (index: number) => {
    setTeamAPlayers(teamAPlayers.filter((_, i) => i !== index));
  };

  const removePlayerB = (index: number) => {
    setTeamBPlayers(teamBPlayers.filter((_, i) => i !== index));
  };

  const startToss = () => {
    setIsSpinning(true);
    setTossResultSide(null);
    setTossWinner(null);
    
    setTimeout(() => {
      const outcome = Math.random() < 0.5 ? 'heads' : 'tails';
      setTossResultSide(outcome);
      setIsSpinning(false);

      const callerWon = outcome === tossChoice;
      if (tossCaller === 'A') {
        setTossWinner(callerWon ? 'A' : 'B');
      } else {
        setTossWinner(callerWon ? 'B' : 'A');
      }
    }, 1500);
  };

  const handleStartGame = () => {
    if (!tossWinner || !tossDecision) return;

    // Build Player Objects
    const createPlayerObj = (name: string): Player => ({
      id: Math.random().toString(36).substr(2, 9),
      name,
      runsScored: 0,
      ballsFaced: 0,
      fours: 0,
      sixes: 0,
      isOut: false,
      hasBatted: false,
      oversBowled: 0,
      ballsBowled: 0,
      runsConceded: 0,
      wickets: 0,
      maidens: 0,
      hasBowled: false
    });

    const playersA = teamAPlayers.map(createPlayerObj);
    const playersB = teamBPlayers.map(createPlayerObj);

    const teamA: Team = {
      name: teamAName.trim() || 'Team A',
      color: '#16a34a', // Grass Green
      players: playersA,
      runs: 0,
      wickets: 0,
      balls: 0,
      wides: 0,
      noBalls: 0,
      legByes: 0,
      byes: 0,
    };

    const teamB: Team = {
      name: teamBName.trim() || 'Team B',
      color: '#dc2626', // Vibrant Red
      players: playersB,
      runs: 0,
      wickets: 0,
      balls: 0,
      wides: 0,
      noBalls: 0,
      legByes: 0,
      byes: 0,
    };

    const finalOvers = isCustomOvers ? parseInt(customOversInput) || 6 : oversCount;

    const tossState: TossState = {
      isCompleted: true,
      calledBy: tossCaller === 'A' ? teamAName : teamBName,
      choice: tossChoice,
      winnerName: tossWinner === 'A' ? teamAName : teamBName,
      decision: tossDecision
    };

    const settings: MatchSettings = {
      overs: finalOvers,
      playersPerTeam: Math.max(playersA.length, playersB.length)
    };

    onStartMatch(teamA, teamB, settings, tossState);
  };

  return (
    <div id="match-setup-root" className="min-h-screen bg-[#0f172a] text-slate-100 flex flex-col justify-between py-6 px-4 md:px-8">
      
      {/* Upper Title Section */}
      <div className="max-w-4xl mx-auto w-full text-center my-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-orange-500/10 border border-orange-500/20 text-orange-400 rounded-full text-xs font-mono mb-2">
          🏏 Gully Cricket Offline Match Scorer
        </div>
        <h1 className="text-4xl font-black tracking-tight uppercase">
          Gully Crix Scorer <span className="text-orange-500">v2.1</span>
        </h1>
        <p className="text-slate-400 text-sm mt-2 max-w-sm mx-auto font-medium">
          Score matches instantly, customize players, and record live voice commentary with offline storage.
        </p>
      </div>

      <div className="max-w-4xl mx-auto w-full grid grid-cols-1 md:grid-cols-2 gap-6 my-4 flex-grow">
        
        {/* Left Card: Team A configuration */}
        <div className="bg-slate-900/40 border border-slate-700 rounded-xl p-6 shadow-xl flex flex-col h-full justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-700 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-orange-500" />
                <h2 className="font-bold text-sm uppercase tracking-wider text-slate-200">First Team (Team A)</h2>
              </div>
              <span className="text-xs bg-slate-800 text-slate-400 font-mono px-2 py-0.5 rounded border border-slate-700">
                {teamAPlayers.length} Players
              </span>
            </div>

            <div className="mb-4">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Team Brand Name
              </label>
              <input
                type="text"
                value={teamAName}
                onChange={(e) => setTeamAName(e.target.value)}
                placeholder="e.g., Awais Warriors"
                className="w-full bg-slate-800 border border-slate-700 rounded p-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Customize Roster List
              </label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={newPlayerA}
                  onChange={(e) => setNewPlayerA(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') addPlayerA(); }}
                  placeholder="Player Name"
                  className="flex-grow bg-slate-800 border border-slate-700 rounded p-2 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500"
                />
                <button
                  type="button"
                  onClick={addPlayerA}
                  className="bg-orange-600 hover:bg-orange-500 text-white px-3 py-2 rounded text-sm transition font-bold"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-52 overflow-y-auto space-y-2 pr-1 p-2 bg-black/25 border border-slate-700/50 rounded">
                {teamAPlayers.map((player, index) => (
                  <div key={index} className="flex justify-between items-center text-sm bg-slate-800 p-2.5 rounded border border-slate-700 group">
                    <span className="font-bold uppercase text-xs tracking-wide text-slate-250">{player}</span>
                    <button
                      type="button"
                      onClick={() => removePlayerA(index)}
                      className="text-slate-500 hover:text-red-400 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Card: Team B configuration */}
        <div className="bg-slate-900/40 border border-slate-700 rounded-xl p-6 shadow-xl flex flex-col h-full justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-700 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-orange-500" />
                <h2 className="font-bold text-sm uppercase tracking-wider text-slate-200">Second Team (Team B)</h2>
              </div>
              <span className="text-xs bg-slate-800 text-slate-400 font-mono px-2 py-0.5 rounded border border-slate-700">
                {teamBPlayers.length} Players
              </span>
            </div>

            <div className="mb-4">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Team Brand Name
              </label>
              <input
                type="text"
                value={teamBName}
                onChange={(e) => setTeamBName(e.target.value)}
                placeholder="e.g., Zain Strikers"
                className="w-full bg-slate-800 border border-slate-700 rounded p-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Customize Roster List
              </label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={newPlayerB}
                  onChange={(e) => setNewPlayerB(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') addPlayerB(); }}
                  placeholder="Player Name"
                  className="flex-grow bg-slate-800 border border-slate-700 rounded p-2 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500"
                />
                <button
                  type="button"
                  onClick={addPlayerB}
                  className="bg-orange-600 hover:bg-orange-500 text-white px-3 py-2 rounded text-sm transition font-bold"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-52 overflow-y-auto space-y-2 pr-1 p-2 bg-black/25 border border-slate-700/50 rounded">
                {teamBPlayers.map((player, index) => (
                  <div key={index} className="flex justify-between items-center text-sm bg-slate-800 p-2.5 rounded border border-slate-700 group">
                    <span className="font-bold uppercase text-xs tracking-wide text-slate-250">{player}</span>
                    <button
                      type="button"
                      onClick={() => removePlayerB(index)}
                      className="text-slate-500 hover:text-red-400 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Match Settings & Overs Section */}
      <div className="max-w-4xl mx-auto w-full bg-slate-900/40 border border-slate-700 rounded-xl p-6 mb-6">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
          <span>⚙️</span> Match Rules & Overs
        </h3>
        
        <div className="flex flex-wrap gap-2 mb-4">
          {[2, 4, 6, 8, 10, 15, 20].map((ov) => (
            <button
              key={ov}
              type="button"
              onClick={() => {
                setOversCount(ov);
                setIsCustomOvers(false);
              }}
              className={`px-4 py-2 rounded text-xs font-bold uppercase transition-all border ${
                !isCustomOvers && oversCount === ov
                  ? 'bg-orange-655 bg-orange-605 bg-orange-600 border-orange-500 text-white'
                  : 'bg-slate-800 text-slate-300 border-slate-708 border-slate-700 hover:bg-slate-750'
              }`}
            >
              {ov} Overs
            </button>
          ))}
          <button
            type="button"
            onClick={() => setIsCustomOvers(true)}
            className={`px-4 py-2 rounded text-xs font-bold uppercase transition-all border ${
              isCustomOvers
                ? 'bg-orange-600 border-orange-500 text-white'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-750'
            }`}
          >
            Custom
          </button>
        </div>

        {isCustomOvers && (
          <div className="max-w-xs mt-2 relative">
            <input
              type="number"
              min="1"
              max="100"
              placeholder="Enter Custom Overs count"
              value={customOversInput}
              onChange={(e) => setCustomOversInput(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded py-2 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500"
            />
          </div>
        )}
      </div>

      {/* Coin Toss Setup Modal-like Accordion */}
      <div className="max-w-4xl mx-auto w-full bg-slate-900/40 border border-slate-700 rounded-xl p-6 relative overflow-hidden mb-6">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-orange-500"></div>
        <div className="flex items-center gap-2.5 mb-4 border-b border-slate-700 pb-3">
          <Coins className="w-5 h-5 text-orange-500" />
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Flip the Coin (Toss)</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Who Is Calling?</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTossCaller('A')}
                  disabled={isSpinning || tossCompleted}
                  className={`flex-grow py-2 rounded text-xs uppercase font-bold border transition ${
                    tossCaller === 'A'
                      ? 'bg-orange-500/10 border-orange-500 text-orange-400'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-750'
                  }`}
                >
                  {teamAName}
                </button>
                <button
                  type="button"
                  onClick={() => setTossCaller('B')}
                  disabled={isSpinning || tossCompleted}
                  className={`flex-grow py-2 rounded text-xs uppercase font-bold border transition ${
                    tossCaller === 'B'
                      ? 'bg-orange-500/10 border-orange-500 text-orange-400'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-755'
                  }`}
                >
                  {teamBName}
                </button>
              </div>
            </div>

            <div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Their Call Prediction</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTossChoice('heads')}
                  disabled={isSpinning || tossCompleted}
                  className={`flex-grow py-2 rounded text-xs uppercase font-bold border transition ${
                    tossChoice === 'heads'
                      ? 'bg-orange-500/10 border-orange-500 text-orange-400'
                      : 'bg-slate-805 bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-750'
                  }`}
                >
                  🪙 Heads
                </button>
                <button
                  type="button"
                  onClick={() => setTossChoice('tails')}
                  disabled={isSpinning || tossCompleted}
                  className={`flex-grow py-2 rounded text-xs uppercase font-bold border transition ${
                    tossChoice === 'tails'
                      ? 'bg-orange-500/10 border-orange-500 text-orange-400'
                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-750'
                  }`}
                >
                  🏏 Tails
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={startToss}
              disabled={isSpinning || tossCompleted}
              className="w-full bg-orange-600 hover:bg-orange-500 text-white py-3 rounded font-black uppercase text-xs tracking-widest transition flex items-center justify-center gap-2 shadow-xl shadow-orange-900/20 disabled:opacity-50"
            >
              <Coins className="w-5 h-5 animate-pulse" />
              {isSpinning ? 'Coin is in the air...' : 'Toss the Coin!'}
            </button>
          </div>

          <div className="flex flex-col items-center justify-center bg-black/20 p-4 rounded-lg border border-slate-700 h-full min-h-48 text-center">
            <AnimatePresence mode="wait">
              {isSpinning ? (
                <motion.div
                  key="spinning"
                  animate={{ rotateY: [0, 360, 720, 1080, 1440] }}
                  transition={{ duration: 1.5, ease: "easeInOut" }}
                  className="w-20 h-20 bg-gradient-to-tr from-orange-500 to-amber-500 rounded-full flex items-center justify-center border-4 border-orange-355 border-orange-300 shadow-orange-500/20 shadow-xl"
                >
                  <span className="text-3xl">🪙</span>
                </motion.div>
              ) : tossResultSide ? (
                <motion.div
                  key="result"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex flex-col items-center gap-3"
                >
                  <div className="w-24 h-24 bg-slate-800 rounded-full flex items-center justify-center border-4 border-orange-555 border-orange-500 shadow-xl">
                    <span className="text-xs font-black text-white uppercase tracking-widest">
                      {tossResultSide === 'heads' ? 'HEADS' : 'TAILS'}
                    </span>
                  </div>
                  
                  <div className="mt-2">
                    <p className="text-xs font-bold uppercase text-slate-300">
                      🍀 <span className="text-orange-500 font-extrabold">{tossWinner === 'A' ? teamAName : teamBName}</span> won the toss!
                    </p>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1.5">What do they choose to do?</p>
                    
                    <div className="flex gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTossDecision('bat');
                          setTossCompleted(true);
                        }}
                        className={`px-4 py-2 text-xs uppercase font-extrabold rounded transition border ${
                          tossDecision === 'bat'
                            ? 'bg-orange-600 border-orange-500 text-white'
                            : 'bg-slate-800 text-slate-350 border-slate-700 hover:bg-slate-700'
                        }`}
                      >
                        Bat First
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTossDecision('bowl');
                          setTossCompleted(true);
                        }}
                        className={`px-4 py-2 text-xs uppercase font-extrabold rounded transition border ${
                          tossDecision === 'bowl'
                            ? 'bg-orange-600 border-orange-500 text-white'
                            : 'bg-slate-800 text-slate-355 border-slate-700 hover:bg-slate-700'
                        }`}
                      >
                        Bowl First
                      </button>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="text-slate-500 flex flex-col items-center gap-2">
                  <Coins className="w-10 h-10 stroke-1 text-slate-651 text-slate-600" />
                  <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Flip coin to determine who plays first</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Start Button */}
      <div className="max-w-4xl mx-auto w-full mb-6">
        <button
          type="button"
          onClick={handleStartGame}
          disabled={!tossCompleted || !tossDecision}
          className="w-full bg-orange-600 hover:bg-orange-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-black py-4 px-6 rounded-lg shadow-xl shadow-orange-950/20 tracking-widest uppercase transition-all flex items-center justify-center gap-2"
        >
          <span>🎯</span> START OFFLINE MATCH
          <ArrowRight className="w-4 h-4 ml-1" />
        </button>
        {(!tossCompleted || !tossDecision) && (
          <p className="text-center text-slate-500 text-[10px] uppercase font-bold tracking-wider mt-2">
            Please flip the coin and select Bat/Bowl preference to unlock the scoreboard.
          </p>
        )}
      </div>

    </div>
  );
}
