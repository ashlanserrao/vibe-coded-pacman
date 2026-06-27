import React from 'react';
import { GameEngine } from '../game/Engine';
import type { Direction } from '../types';

interface DebugPanelProps {
  engine: GameEngine;
}

export const DebugPanel: React.FC<DebugPanelProps> = ({ engine }) => {
  const stats = engine.patternAI.getStats();

  // Helper to color counts
  const getCellColor = (count: number) => {
    if (count === 0) return 'text-slate-600 bg-transparent';
    if (count < 3) return 'text-purple-300 bg-purple-950/20';
    if (count < 8) return 'text-purple-200 bg-purple-900/40';
    return 'text-yellow-300 bg-purple-700/60 font-bold';
  };

  const directions: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];

  // Count total filled heatmap cells
  const visitedCells = stats.heatmap.reduce(
    (total, row) => total + row.filter(val => val > 0).length,
    0
  );

  return (
    <div className="glass-panel p-5 rounded-xl border border-white/10 text-white w-full md:w-80 shadow-2xl flex flex-col gap-4 font-mono select-none">
      <div>
        <h3 className="text-sm uppercase tracking-wider text-purple-400 font-bold border-b border-purple-500/20 pb-2 mb-3">
          🔮 Adaptive AI Diagnostics
        </h3>
        
        {/* Pattern Certainty Gauge */}
        <div className="mb-4">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-400">Pattern Certainty:</span>
            <span className="text-yellow-400 font-bold">{stats.patternCertainty}%</span>
          </div>
          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-white/5">
            <div 
              className="bg-gradient-to-r from-purple-500 to-yellow-400 h-full transition-all duration-500"
              style={{ width: `${stats.patternCertainty}%` }}
            />
          </div>
        </div>

        {/* Heatmap visited statistics */}
        <div className="flex justify-between text-xs mb-2">
          <span className="text-slate-400">Visited Cells Heatmap:</span>
          <span className="text-cyan-400 font-bold">{visitedCells} Tiles</span>
        </div>

        {/* Turning Bias */}
        <div className="flex justify-between text-xs mb-2">
          <span className="text-slate-400">Turning Preference:</span>
          <span className="text-pink-400 font-bold">{stats.preferredTurning}</span>
        </div>
      </div>

      {/* Transition Counts Grid Table */}
      <div>
        <h4 className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2">
          Markov Direction Transitions
        </h4>
        <div className="grid grid-cols-5 gap-1 text-[10px] text-center bg-slate-950/60 p-1.5 rounded-lg border border-white/5">
          {/* Header */}
          <div className="text-slate-500 font-bold">FROM\TO</div>
          {directions.map(d => (
            <div key={d} className="text-slate-400 font-bold">{d[0]}</div>
          ))}

          {/* Table rows */}
          {directions.map(fromDir => (
            <React.Fragment key={fromDir}>
              <div className="text-slate-400 text-left font-bold pl-1">{fromDir[0]}</div>
              {directions.map(toDir => {
                const count = stats.directionTransitionCounts[fromDir]?.[toDir] || 0;
                return (
                  <div 
                    key={toDir} 
                    className={`py-1 rounded border border-white/5 transition-all ${getCellColor(count)}`}
                    title={`${fromDir} -> ${toDir}: ${count} times`}
                  >
                    {count}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Target Details */}
      <div>
        <h4 className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-2 border-b border-white/5 pb-1">
          Ghost Trajectories
        </h4>
        <div className="flex flex-col gap-2.5">
          {engine.ghosts.map(g => (
            <div key={g.type} className="flex justify-between text-[11px] items-center">
              <span className="font-bold flex items-center gap-1.5" style={{ color: g.color }}>
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: g.color }} />
                {g.type}
              </span>
              <div className="flex gap-2">
                <span className="text-slate-400 text-[10px]">
                  Pos: ({Math.round(g.x)}, {Math.round(g.y)})
                </span>
                <span className="text-slate-500 text-[10px]">→</span>
                <span className="text-yellow-400 text-[10px] font-bold">
                  ({g.targetX}, {g.targetY})
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
