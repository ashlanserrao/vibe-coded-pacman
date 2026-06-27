import { useState, useEffect } from 'react';
import { GameEngine } from './game/Engine';
import { StartScreen } from './components/StartScreen';
import { GameBoard } from './components/GameBoard';
import { Scoreboard } from './components/Scoreboard';
import { SkinSelector, SKINS } from './components/SkinSelector';
import { DebugPanel } from './components/DebugPanel';
import type { Skin } from './types';

type Screen = 'start' | 'game' | 'gameover' | 'leaderboard' | 'skins';

function App() {
  const [activeScreen, setActiveScreen] = useState<Screen>('start');
  const [selectedMapId, setSelectedMapId] = useState<string>('classic_neon');
  const [selectedSkin, setSelectedSkin] = useState<Skin>(SKINS[0]);
  const [engine, setEngine] = useState<GameEngine | null>(null);
  
  // Force panel visual update during ticks
  const [tickTrigger, setTickTrigger] = useState(0);

  // Initialize engine when starting a game
  const handleStartGame = () => {
    const newEngine = new GameEngine(selectedMapId);
    setEngine(newEngine);
    setActiveScreen('game');
  };

  // Keep state matching React updates if engine updates inside tick
  useEffect(() => {
    if (!engine || activeScreen !== 'game') return;

    const interval = setInterval(() => {
      if (engine.state === 'PLAYING') {
        setTickTrigger(t => t + 1);
      }
    }, 150); // Refresh visual state every ~150ms for side panels

    return () => clearInterval(interval);
  }, [engine, activeScreen]);

  const handleGameOver = () => {
    setActiveScreen('gameover');
  };

  const handleLevelClear = () => {
    if (engine) {
      engine.nextLevel();
    }
  };

  return (
    <div className="min-h-screen bg-[#020205] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.15),rgba(255,255,255,0))] flex flex-col items-center justify-center p-4">
      {/* Decorative floating grids */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />

      {/* Screen Router */}
      <main className="w-full max-w-5xl z-10 flex flex-col items-center justify-center">
        {activeScreen === 'start' && (
          <StartScreen
            selectedMapId={selectedMapId}
            onSelectMap={setSelectedMapId}
            onStartGame={handleStartGame}
            onViewSkins={() => setActiveScreen('skins')}
            onViewLeaderboard={() => setActiveScreen('leaderboard')}
          />
        )}

        {activeScreen === 'skins' && (
          <SkinSelector
            selectedSkinId={selectedSkin.id}
            onSelectSkin={setSelectedSkin}
            onBack={() => setActiveScreen('start')}
          />
        )}

        {activeScreen === 'leaderboard' && (
          <Scoreboard onBack={() => setActiveScreen('start')} />
        )}

        {activeScreen === 'game' && engine && (
          <div className="flex flex-col md:flex-row items-center md:items-start justify-center gap-6 w-full max-w-4xl transition-all duration-500">
            {/* Game Canvas container */}
            <div className="flex-1 flex justify-center">
              <GameBoard
                engine={engine}
                selectedSkin={selectedSkin}
                onGameOver={handleGameOver}
                onLevelClear={handleLevelClear}
              />
            </div>

            {/* Diagnostics overlay panel on debug state */}
            {engine.aiDebug && (
              <div className="w-full md:w-auto animate-[fadeIn_0.3s_ease-out]">
                <DebugPanel engine={engine} key={tickTrigger} />
              </div>
            )}
          </div>
        )}

        {activeScreen === 'gameover' && engine && (
          <div className="glass-panel text-white p-8 rounded-2xl border border-white/10 max-w-md w-full text-center shadow-2xl animate-bounce-short">
            <h2 className="text-4xl font-black tracking-widest text-red-500 mb-2 drop-shadow-[0_0_10px_rgba(239,68,68,0.2)]">
              GAME OVER
            </h2>
            <p className="text-slate-400 text-sm mb-4">
              Your ghosts adapted to your pathing strategies!
            </p>

            <div className="bg-slate-950/80 p-4 rounded-xl border border-white/5 mb-6 font-mono">
              <div className="text-slate-500 text-xs">FINAL SCORE</div>
              <div className="text-3xl font-black text-yellow-400 mt-1">{engine.score}</div>
              <div className="text-[10px] text-cyan-400 mt-2">Level Completed: {engine.level}</div>
            </div>

            <div className="flex flex-col gap-3">
              <button
                onClick={handleStartGame}
                className="w-full py-3 font-bold text-slate-950 bg-gradient-to-r from-yellow-400 to-amber-500 hover:from-yellow-300 hover:to-amber-400 rounded-xl transition-all duration-300 transform active:scale-95 shadow-lg shadow-yellow-500/10"
              >
                PLAY AGAIN
              </button>
              <button
                onClick={() => setActiveScreen('start')}
                className="w-full py-3 font-bold text-slate-300 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-xl border border-slate-700 transition-all duration-300 transform active:scale-95"
              >
                RETURN TO LOBBY
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
