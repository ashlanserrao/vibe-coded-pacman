import React, { useState } from 'react';
import { MAPS } from '../game/MapConfig';

interface StartScreenProps {
  selectedMapId: string;
  onSelectMap: (mapId: string) => void;
  onStartGame: () => void;
  onViewSkins: () => void;
  onViewLeaderboard: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  selectedMapId,
  onSelectMap,
  onStartGame,
  onViewSkins,
  onViewLeaderboard
}) => {
  const [playerName, setPlayerName] = useState(
    localStorage.getItem('pacman_player_name') || 'PAC-MAN'
  );

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.substring(0, 12).toUpperCase();
    setPlayerName(val);
    localStorage.setItem('pacman_player_name', val);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[500px] text-white p-6 max-w-2xl mx-auto">
      {/* Title block with double glows */}
      <div className="text-center mb-8 relative">
        <h1 className="text-5xl font-black uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-amber-300 to-yellow-500 drop-shadow-[0_0_20px_rgba(251,191,36,0.3)] select-none">
          ADAPTIVE PAC-MAN
        </h1>
        <div className="text-xs uppercase tracking-[0.25em] text-slate-400 mt-2 font-semibold font-mono">
          Ghost AI Strategy Pattern Core
        </div>
      </div>

      {/* Profile Card */}
      <div className="glass-panel w-full p-5 mb-6 rounded-xl border border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="w-full md:w-auto">
          <label className="block text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1.5 font-mono">
            Player Profile Code
          </label>
          <input
            type="text"
            value={playerName}
            onChange={handleNameChange}
            placeholder="ENTER NAME"
            className="w-full md:w-56 bg-slate-950/80 border border-white/15 focus:border-yellow-400 rounded-lg px-4 py-2 text-yellow-400 font-bold text-center tracking-wider outline-none transition-all duration-300 font-mono shadow-inner shadow-black"
          />
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <button
            onClick={onViewSkins}
            className="flex-1 md:flex-initial px-5 py-2.5 rounded-lg text-sm font-bold bg-slate-800/80 border border-slate-700 hover:border-yellow-400 hover:text-yellow-400 transition-all duration-300 shadow-md flex items-center justify-center gap-2"
          >
            🎨 Custom Skins
          </button>
          <button
            onClick={onViewLeaderboard}
            className="flex-1 md:flex-initial px-5 py-2.5 rounded-lg text-sm font-bold bg-slate-800/80 border border-slate-700 hover:border-cyan-400 hover:text-cyan-400 transition-all duration-300 shadow-md flex items-center justify-center gap-2"
          >
            🏆 Leaderboard
          </button>
        </div>
      </div>

      {/* Map Selector Title */}
      <div className="w-full mb-3 text-left">
        <h3 className="text-xs uppercase tracking-wider text-slate-400 font-bold font-mono">
          Select Tactical Maze Grid
        </h3>
      </div>

      {/* Maps Grids */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mb-8">
        {MAPS.map(map => {
          const isSelected = map.id === selectedMapId;
          return (
            <div
              key={map.id}
              onClick={() => onSelectMap(map.id)}
              className={`cursor-pointer rounded-xl p-4 transition-all duration-300 flex flex-col justify-between border select-none ${isSelected ? 'bg-slate-900/60 border-yellow-400 shadow-lg shadow-yellow-500/10' : 'bg-slate-950/40 border-white/10 hover:border-white/20 hover:bg-slate-900/20'}`}
              style={{
                boxShadow: isSelected ? `0 0 15px ${map.wallGlowColor}` : 'none'
              }}
            >
              <div>
                <div className="flex justify-between items-center mb-1">
                  <h4 className="font-bold text-base" style={{ color: map.themeColor }}>
                    {map.name}
                  </h4>
                  {isSelected && (
                    <span className="text-[10px] bg-yellow-400 text-slate-950 px-2 py-0.5 rounded font-black tracking-widest font-mono">
                      ACTIVE
                    </span>
                  )}
                </div>
                <p className="text-slate-400 text-xs leading-relaxed">{map.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* CTA Trigger */}
      <button
        onClick={onStartGame}
        className="w-full py-4 text-lg font-black uppercase tracking-widest text-slate-950 bg-gradient-to-r from-yellow-400 to-amber-500 hover:from-yellow-300 hover:to-amber-400 rounded-xl shadow-xl shadow-yellow-500/25 transition-all duration-300 transform active:scale-95 border border-yellow-300 hover:border-yellow-200"
      >
        START TACTICAL RUN 🕹️
      </button>
    </div>
  );
};
