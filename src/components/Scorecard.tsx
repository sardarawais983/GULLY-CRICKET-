import React from 'react';
import { Team, Player } from '../types';
import { Target, Circle, Eye, Trophy } from 'lucide-react';

interface ScorecardProps {
  teamA: Team;
  teamB: Team;
  battingTeamIndex: number;
  onStrikeBatterId: string | null;
  offStrikeBatterId: string | null;
  currentBowlerId: string | null;
}

export default function Scorecard({
  teamA,
  teamB,
  battingTeamIndex,
  onStrikeBatterId,
  offStrikeBatterId,
  currentBowlerId,
}: ScorecardProps) {
  
  const battingTeam = battingTeamIndex === 0 ? teamA : teamB;
  const bowlingTeam = battingTeamIndex === 0 ? teamB : teamA;

  // Calculate Strike Rate
  const getSR = (runs: number, balls: number) => {
    if (balls === 0) return '0.0';
    return ((runs / balls) * 100).toFixed(1);
  };

  // Calculate bowling economy
  const getEco = (runs: number, balls: number) => {
    if (balls === 0) return '0.0';
    const overs = Math.floor(balls / 6) + (balls % 6) / 10;
    const decimalOvers = balls / 6;
    return (runs / decimalOvers).toFixed(2);
  };

  // Convert balls to custom overs string
  const getOversString = (balls: number) => {
    const overs = Math.floor(balls / 6);
    const remBalls = balls % 6;
    return `${overs}.${remBalls}`;
  };

  return (
    <div id="scorecard-root" className="bg-slate-900/40 border border-slate-700 rounded-xl p-6 shadow-xl space-y-6">
      
      {/* Header Summary */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-700 pb-4 gap-3">
        <div>
          <h2 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
            📊 Match Innings Report
          </h2>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1">
            Real-time player-by-player score and performance stats
          </p>
        </div>
        <div className="flex bg-slate-800 border border-slate-700 p-1 rounded">
          <div className="text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 bg-orange-650 bg-orange-600 text-white rounded">
            Active Innings: {battingTeam.name}
          </div>
        </div>
      </div>

      {/* Batting Team Table */}
      <div className="space-y-3">
        <div className="flex justify-between items-center bg-slate-950/40 px-4 py-2.5 rounded border border-slate-700/50">
          <h3 className="font-black text-xs text-orange-500 uppercase tracking-widest">
            🏏 {battingTeam.name} Batting
          </h3>
          <span className="text-xs text-slate-300 font-mono font-bold uppercase">
            Total: {battingTeam.runs}/{battingTeam.wickets} ({getOversString(battingTeam.balls)} Overs)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-350 min-w-[500px]">
            <thead>
              <tr className="border-b border-slate-700 text-slate-500 uppercase text-[10px] font-bold tracking-widest">
                <th className="py-2 px-2">Batter</th>
                <th className="py-2 px-2 text-center">Status</th>
                <th className="py-2 px-2 text-right text-slate-300 font-bold">Runs</th>
                <th className="py-2 px-2 text-right">Balls</th>
                <th className="py-2 px-2 text-right">4s</th>
                <th className="py-2 px-2 text-right">6s</th>
                <th className="py-2 px-2 text-right text-orange-400">S/R</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {battingTeam.players.map((player) => {
                const isOnStrike = player.id === onStrikeBatterId;
                const isOffStrike = player.id === offStrikeBatterId;
                const isBattingNow = isOnStrike || isOffStrike;

                let statusText = 'Did not bat';
                if (player.isOut) {
                  statusText = player.howOut?.type === 'runout' 
                    ? 'Run Out' 
                    : `Out (${player.howOut?.type || 'bowled'}) b. ${player.howOut?.bowlerName || ''}`;
                } else if (isBattingNow) {
                  statusText = isOnStrike ? 'Batting *' : 'Batting';
                } else if (player.hasBatted) {
                  statusText = 'Not Out';
                }

                return (
                  <tr 
                    key={player.id} 
                    className={`hover:bg-slate-800/50 transition ${isBattingNow ? 'bg-orange-500/5' : ''}`}
                  >
                    <td className="py-2.5 px-2 font-bold uppercase text-xs tracking-wide text-slate-200 flex items-center gap-1.5">
                      {player.name}
                      {isOnStrike && (
                        <span className="px-1.5 py-0.5 text-[9px] bg-orange-650 bg-orange-600 text-white rounded font-black tracking-widest uppercase">STRIKE</span>
                      )}
                      {isOffStrike && (
                        <span className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-450 border border-slate-700 rounded font-bold tracking-widest uppercase">STRIKE-GARD</span>
                      )}
                    </td>
                    <td className={`py-2.5 px-2 text-center text-xs font-medium uppercase tracking-wide ${isBattingNow ? 'text-orange-400 bg-orange-500/5' : 'text-slate-500'}`}>
                      {statusText}
                    </td>
                    <td className="py-2.5 px-2 text-right font-black text-white text-sm">
                      {player.runsScored}
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-400">{player.ballsFaced}</td>
                    <td className="py-2.5 px-2 text-right text-slate-450">{player.fours}</td>
                    <td className="py-2.5 px-2 text-right text-slate-450">{player.sixes}</td>
                    <td className="py-2.5 px-2 text-right text-orange-450 font-black text-xs font-mono">{getSR(player.runsScored, player.ballsFaced)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Extras readout */}
        <div className="bg-slate-950/20 rounded p-3.5 border border-slate-700/50 flex flex-col sm:flex-row justify-between items-start sm:items-center text-[10px] uppercase font-bold tracking-wider text-slate-400 gap-2">
          <span>Match Extras Summary</span>
          <div className="flex flex-wrap gap-4 font-mono text-xs">
            <span>Wide (wd): <strong className="text-orange-400 font-black">{battingTeam.wides}</strong></span>
            <span>No Ball (nb): <strong className="text-orange-400 font-black">{battingTeam.noBalls}</strong></span>
            <span>Leg Byes (lb): <strong className="text-orange-400 font-black">{battingTeam.legByes}</strong></span>
            <span>Byes (b): <strong className="text-orange-400 font-black">{battingTeam.byes}</strong></span>
            <span className="bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded text-orange-400">Total Extras: <strong>{battingTeam.wides + battingTeam.noBalls + battingTeam.legByes + battingTeam.byes}</strong></span>
          </div>
        </div>
      </div>

      {/* Bowling Team Table */}
      <div className="space-y-3">
        <div className="flex justify-between items-center bg-slate-950/40 px-4 py-2.5 rounded border border-slate-700/50">
          <h3 className="font-black text-xs text-orange-500 uppercase tracking-widest">
            🎳 {bowlingTeam.name} Bowling
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-350 min-w-[500px]">
            <thead>
              <tr className="border-b border-slate-700 text-slate-500 uppercase text-[10px] font-bold tracking-widest">
                <th className="py-2.5 px-2">Bowler</th>
                <th className="py-2.5 px-2 text-center">Overs</th>
                <th className="py-2.5 px-2 text-right text-slate-300 font-bold">Runs</th>
                <th className="py-2.5 px-2 text-right text-orange-400 font-bold">Wickets</th>
                <th className="py-2.5 px-2 text-right">Maidens</th>
                <th className="py-2.5 px-2 text-right text-orange-400 font-mono">Econ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {bowlingTeam.players.map((player) => {
                const isActiveBowler = player.id === currentBowlerId;
                const bowledOvers = getOversString(player.ballsBowled);

                return (
                  <tr 
                    key={player.id} 
                    className={`hover:bg-slate-800/50 transition ${isActiveBowler ? 'bg-orange-500/5' : ''}`}
                  >
                    <td className="py-2.5 px-2 font-bold uppercase text-xs tracking-wide text-slate-200 flex items-center gap-1.5">
                      {player.name}
                      {isActiveBowler && (
                        <span className="px-1.5 py-0.5 text-[9px] bg-orange-650 bg-orange-600 text-white rounded font-black tracking-widest uppercase animate-pulse">BOWLING</span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-center font-mono font-bold text-sm text-slate-300">
                      {bowledOvers}
                    </td>
                    <td className="py-2.5 px-2 text-right font-black text-white text-sm">
                      {player.runsConceded}
                    </td>
                    <td className="py-2.5 px-2 text-right font-black text-orange-500 text-sm">
                      {player.wickets}
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-450">{player.maidens}</td>
                    <td className="py-2.5 px-2 text-right text-orange-450 font-black text-xs font-mono">{getEco(player.runsConceded, player.ballsBowled)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
