import React from 'react';
import type { ScoreEntry } from '../types';
import { MAPS } from '../game/MapConfig';

interface ScoreboardProps {
  onBack: () => void;
}

export const Scoreboard: React.FC<ScoreboardProps> = ({ onBack }) => {
  const getHighScores = (): ScoreEntry[] => {
    try {
      return JSON.parse(localStorage.getItem('pacman_highscores') || '[]');
    } catch {
      return [];
    }
  };

  const scores = getHighScores();

  const getMapName = (mapId: string) => {
    return MAPS.find(m => m.id === mapId)?.name || 'Unknown';
  };

  const handleClear = () => {
    if (window.confirm('Clear all scoreboard records?')) {
      localStorage.setItem('pacman_highscores', '[]');
      window.location.reload();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[500px] text-white p-6 max-w-xl mx-auto">
      {/* Title */}
      <div className="text-center mb-6 relative">
        <h2 className="text-3xl font-black uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 drop-shadow-[0_0_15px_rgba(34,211,238,0.2)]">
          HIGH SCORE LEADERBOARD
        </h2>
        <div className="text-xs uppercase tracking-widest text-slate-400 mt-1 font-semibold font-mono">
          Top Tactical Grid Runs
        </div>
      </div>

      {/* Table Container */}
      <div className="glass-panel w-full p-4 mb-6 rounded-xl border border-white/10 shadow-xl shadow-black/35 overflow-hidden">
        {scores.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">
            No entries recorded yet. Complete a game run to register your score!
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 uppercase text-[10px] tracking-wider font-semibold font-mono">
                  <th className="py-2 px-3">Rank</th>
                  <th className="py-2 px-3">Player</th>
                  <th className="py-2 px-3">Score</th>
                  <th className="py-2 px-3">Level</th>
                  <th className="py-2 px-3">Tactical Map</th>
                  <th className="py-2 px-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {scores.map((entry, index) => (
                  <tr 
                    key={entry.id} 
                    className="border-b border-white/5 hover:bg-white/5 transition-colors duration-200 font-mono"
                  >
                    <td className="py-3 px-3 font-bold text-cyan-400">
                      #{index + 1}
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-200">
                      {entry.playerName}
                    </td>
                    <td className="py-3 px-3 font-bold text-yellow-400 text-base">
                      {entry.score.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-slate-300">
                      Lvl {entry.level}
                    </td>
                    <td className="py-3 px-3 text-slate-400 text-xs">
                      {getMapName(entry.mapId)}
                    </td>
                    <td className="py-3 px-3 text-slate-500 text-xs">
                      {entry.date}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Button controls */}
      <div className="flex gap-4 w-full">
        <button
          onClick={onBack}
          className="flex-1 py-3 font-bold text-slate-950 bg-white hover:bg-slate-200 rounded-lg shadow-lg transition-all duration-300 transform active:scale-95 text-center"
        >
          RETURN TO MAIN
        </button>
        {scores.length > 0 && (
          <button
            onClick={handleClear}
            className="px-4 py-3 font-bold text-red-400 bg-red-950/20 hover:bg-red-900/20 border border-red-500/20 rounded-lg transition-all duration-300"
          >
            Reset Scores
          </button>
        )}
      </div>
    </div>
  );
};
