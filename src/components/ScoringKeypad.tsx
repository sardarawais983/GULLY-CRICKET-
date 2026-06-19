import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ShieldAlert, Trash2, Check, RefreshCw, X } from 'lucide-react';
import { ExtraType, Team, Player } from '../types';

interface ScoringKeypadProps {
  battingTeam: Team;
  bowlingTeam: Team;
  onStrikeBatterId: string | null;
  offStrikeBatterId: string | null;
  currentBowlerId: string | null;
  onScoreBall: (scoreArgs: {
    runs: number;
    extraType: ExtraType;
    extraRuns: number;
    isWicket: boolean;
    wicketType?: 'bowled' | 'caught' | 'runout' | 'lbw' | 'stumped' | 'hitwicket';
    dismissedBatterId?: string;
  }) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export default function ScoringKeypad({
  battingTeam,
  bowlingTeam,
  onStrikeBatterId,
  offStrikeBatterId,
  currentBowlerId,
  onScoreBall,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}: ScoringKeypadProps) {
  
  const [showWicketModal, setShowWicketModal] = useState(false);
  const [wicketType, setWicketType] = useState<'bowled' | 'caught' | 'runout' | 'lbw' | 'stumped' | 'hitwicket'>('bowled');
  const [dismissedBatterId, setDismissedBatterId] = useState<string>('');

  const onStrikeBatter = battingTeam.players.find(p => p.id === onStrikeBatterId);
  const offStrikeBatter = battingTeam.players.find(p => p.id === offStrikeBatterId);

  // Initialize dismissed batter
  const handleWicketButtonClick = () => {
    if (onStrikeBatterId) {
      setDismissedBatterId(onStrikeBatterId);
    }
    setWicketType('bowled');
    setShowWicketModal(true);
  };

  const submitWicket = () => {
    onScoreBall({
      runs: 0,
      extraType: null,
      extraRuns: 0,
      isWicket: true,
      wicketType,
      dismissedBatterId,
    });
    setShowWicketModal(false);
  };

  const handleSimpleRuns = (runs: number) => {
    onScoreBall({
      runs,
      extraType: null,
      extraRuns: 0,
      isWicket: false,
    });
  };

  const handleExtra = (type: ExtraType) => {
    if (type === 'wd' || type === 'nb') {
      // Wide/No Ball counts as 1 extra run, ball is rebowled
      onScoreBall({
        runs: 0,
        extraType: type,
        extraRuns: 1,
        isWicket: false,
      });
    } else if (type === 'lb' || type === 'b') {
      // Leg bye / bye counts as runs scored without batter credit, ball is bowled
      onScoreBall({
        runs: 1, // default 1 run bye
        extraType: type,
        extraRuns: 1,
        isWicket: false,
      });
    }
  };

  return (
    <div id="scoring-keypad-root" className="bg-slate-900/40 border border-slate-700 rounded-xl p-6 shadow-xl space-y-4">
      
      {/* Undo / Redo Actions bar */}
      <div className="flex justify-between items-center bg-slate-950/20 px-4 py-2.5 rounded border border-slate-700/50 mb-1">
        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">History Actions:</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="text-[10px] font-bold uppercase tracking-wider py-1.5 px-3 bg-slate-800 hover:bg-slate-705 border border-slate-705 border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 transition rounded"
          >
            ↩️ Undo
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            className="text-[10px] font-bold uppercase tracking-wider py-1.5 px-3 bg-slate-800 hover:bg-slate-705 border border-slate-705 border-slate-700 disabled:opacity-30 disabled:cursor-not-allowed text-slate-300 transition rounded"
          >
            ↪️ Redo
          </button>
        </div>
      </div>

      {/* Grid containing EXTRAS, WICKET, and RUNS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Col 1: EXTRAS */}
        <div className="bg-slate-950/20 border border-slate-700 p-4 rounded flex flex-col justify-between">
          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">
            Extras (Re-bowl wd / nb)
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleExtra('wd')}
              className="py-3 bg-slate-800 hover:bg-orange-500/10 border border-slate-700 hover:border-orange-500 text-slate-205 hover:text-orange-400 font-extrabold rounded transition-all text-xs flex flex-col items-center justify-center gap-0.5"
            >
              <span className="text-xs">WD</span>
              <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Wide (+1)</span>
            </button>
            <button
              type="button"
              onClick={() => handleExtra('nb')}
              className="py-3 bg-slate-800 hover:bg-orange-500/10 border border-slate-700 hover:border-orange-500 text-slate-205 hover:text-orange-400 font-extrabold rounded transition-all text-xs flex flex-col items-center justify-center gap-0.5"
            >
              <span className="text-xs">NB</span>
              <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">No Ball (+1)</span>
            </button>
            <button
              type="button"
              onClick={() => handleExtra('lb')}
              className="py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-extrabold rounded transition-all text-xs flex flex-col items-center justify-center gap-0.5"
            >
              <span className="text-xs">LB</span>
              <span className="text-[9px] text-slate-505 text-slate-500 font-bold uppercase tracking-wider font-normal">Leg Bye</span>
            </button>
            <button
              type="button"
              onClick={() => handleExtra('b')}
              className="py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-extrabold rounded transition-all text-xs flex flex-col items-center justify-center gap-0.5"
            >
              <span className="text-xs">B</span>
              <span className="text-[9px] text-slate-505 text-slate-500 font-bold uppercase tracking-wider font-normal">Bye</span>
            </button>
          </div>
        </div>

        {/* Col 2: WICKET (Big Action) */}
        <div className="bg-slate-950/20 border border-slate-700 p-4 rounded flex flex-col justify-between">
          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">
            Dismissal / Out
          </label>
          <button
            type="button"
            onClick={handleWicketButtonClick}
            className="w-full flex-grow py-5 bg-red-950/15 hover:bg-red-950/30 border border-red-500/40 hover:border-red-555 hover:border-red-500 text-red-400 hover:text-red-300 rounded font-black text-xs uppercase tracking-widest transition-all flex flex-col items-center justify-center gap-1.5 shadow-lg shadow-red-950/10"
          >
            <span className="text-xl">☝️</span>
            <span>WICKET (WKT)</span>
            <span className="text-[9px] text-slate-500 font-bold tracking-wider uppercase">Out Event Recorder</span>
          </button>
        </div>

        {/* Col 3: RUNS (Primary Scorer) */}
        <div className="bg-slate-950/20 border border-slate-700 p-4 rounded flex flex-col justify-between">
          <label className="block text-[10px] font-bold text-slate-500 tracking-widest uppercase mb-3">
            Runs Scored (Bat runs)
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => handleSimpleRuns(0)}
              className="col-span-2 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-400 hover:text-slate-200 font-extrabold rounded transition text-xs uppercase tracking-wider"
            >
              DOT (0)
            </button>
            <button
              type="button"
              onClick={() => handleSimpleRuns(1)}
              className="py-3 bg-slate-800 hover:bg-orange-651 hover:bg-orange-600 border border-slate-700 hover:border-orange-500 hover:text-white text-slate-300 font-extrabold rounded transition text-xs"
            >
              1
            </button>
            <button
              type="button"
              onClick={() => handleSimpleRuns(2)}
              className="py-3 bg-slate-800 hover:bg-orange-651 hover:bg-orange-600 border border-slate-700 hover:border-orange-500 hover:text-white text-slate-300 font-extrabold rounded transition text-xs"
            >
              2
            </button>
            <button
              type="button"
              onClick={() => handleSimpleRuns(3)}
              className="py-3 bg-slate-800 hover:bg-orange-651 hover:bg-orange-600 border border-slate-700 hover:border-orange-500 hover:text-white text-slate-300 font-extrabold rounded transition text-xs"
            >
              3
            </button>
            <button
              type="button"
              onClick={() => handleSimpleRuns(4)}
              className="py-3 bg-orange-600 hover:bg-orange-500 text-white font-black rounded transition text-xs flex flex-col items-center justify-center shadow-md border border-orange-500"
            >
              <span>4</span>
              <span className="text-[8px] text-white/80 font-bold uppercase tracking-wider">Four</span>
            </button>
            <button
              type="button"
              onClick={() => handleSimpleRuns(5)}
              className="py-3 bg-slate-800 hover:bg-orange-651 hover:bg-orange-600 border border-slate-700 hover:border-orange-500 hover:text-white text-slate-300 font-extrabold rounded transition text-xs"
            >
              5
            </button>
            <button
              type="button"
              onClick={() => handleSimpleRuns(6)}
              className="col-span-2 py-3 bg-orange-600 hover:bg-orange-500 text-white font-black rounded transition text-xs flex flex-col items-center justify-center shadow-lg shadow-orange-950/20 border border-orange-555 border-orange-500 animate-pulse"
            >
              <span>6</span>
              <span className="text-[8px] text-white/90 font-black tracking-widest uppercase">Sixer!</span>
            </button>
          </div>
        </div>

      </div>

      {/* Wicket Setup Modal Popup Overlay */}
      {showWicketModal && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#0f172a] border border-slate-700 rounded-lg p-6 w-full max-w-md shadow-2xl relative"
          >
            <button
              type="button"
              onClick={() => setShowWicketModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-sm font-black text-white flex items-center gap-2 mb-4 uppercase tracking-wider border-b border-slate-700 pb-3">
              🚨 Record Wicket / Dismissal
            </h3>

            <div className="space-y-4">
              
              {/* Batter select */}
              <div>
                <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-2">
                  Who Got Out? (Dismissed Batsman)
                </label>
                <div className="flex gap-2">
                  {onStrikeBatter && (
                    <button
                      type="button"
                      onClick={() => setDismissedBatterId(onStrikeBatter.id)}
                      className={`flex-grow py-2 px-3 text-xs font-bold uppercase tracking-wider rounded border transition ${
                        dismissedBatterId === onStrikeBatter.id
                          ? 'bg-red-500/10 border-red-500 text-red-400 font-black'
                          : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-750'
                      }`}
                    >
                      {onStrikeBatter.name} (On Strike)
                    </button>
                  )}
                  {offStrikeBatter && (
                    <button
                      type="button"
                      onClick={() => setDismissedBatterId(offStrikeBatter.id)}
                      className={`flex-grow py-2 px-3 text-xs font-bold uppercase tracking-wider rounded border transition ${
                        dismissedBatterId === offStrikeBatter.id
                          ? 'bg-red-500/10 border-red-500 text-red-400 font-black'
                          : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-750'
                      }`}
                    >
                      {offStrikeBatter.name} (Off Strike)
                    </button>
                  )}
                </div>
              </div>

              {/* Wicket Type Select */}
              <div>
                <label className="block text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-2">
                  Wicket Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'bowled', label: '🥣 Bowled' },
                    { id: 'caught', label: '🧤 Caught' },
                    { id: 'runout', label: '👟 Run Out' },
                    { id: 'lbw', label: '🦵 LBW' },
                    { id: 'stumped', label: '🏏 Stumped' },
                    { id: 'hitwicket', label: '💥 Hit Wicket' }
                  ].map((type) => (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => setWicketType(type.id as any)}
                      className={`py-2 px-3 text-xs font-bold uppercase tracking-wide rounded text-left border transition ${
                        wicketType === type.id
                          ? 'bg-orange-555 bg-orange-600 border-orange-500 text-white'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-755 hover:bg-slate-750'
                      }`}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-3 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setShowWicketModal(false)}
                  className="flex-grow py-2 px-4 rounded text-xs font-bold uppercase tracking-wider bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-300 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={submitWicket}
                  className="flex-grow py-2 px-4 rounded text-xs font-black uppercase tracking-widest bg-red-651 bg-red-600 hover:bg-red-500 text-white transition flex items-center justify-center gap-1.5 shadow-lg shadow-red-950/20 border border-red-500"
                >
                  <Check className="w-4 h-4" /> Confirm Out!
                </button>
              </div>

            </div>
          </motion.div>
        </div>
      )}

    </div>
  );
}
