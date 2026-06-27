import React, { useEffect, useRef, useState } from 'react';
import { GameEngine } from '../game/Engine';
import { sfx } from '../game/SoundEffects';
import type { Direction, Skin } from '../types';
import { MAPS } from '../game/MapConfig';

interface GameBoardProps {
  engine: GameEngine;
  selectedSkin: Skin;
  onGameOver: () => void;
  onLevelClear: () => void;
}

export const GameBoard: React.FC<GameBoardProps> = ({
  engine,
  selectedSkin,
  onGameOver,
  onLevelClear
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [debugToggle, setDebugToggle] = useState(engine.aiDebug);
  const [muteToggle, setMuteToggle] = useState(sfx.getIsMuted());
  const requestRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);
  const [score, setScore] = useState(engine.score);
  const [level, setLevel] = useState(engine.level);
  const [lives, setLives] = useState(engine.lives);

  // Mouth animation angle
  const mouthAngleRef = useRef(0.2);
  const mouthClosingRef = useRef(false);

  // Ghost wave animation
  const ghostWaveRef = useRef(0);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      let dir: Direction = 'NONE';
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          dir = 'UP';
          e.preventDefault();
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          dir = 'DOWN';
          e.preventDefault();
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          dir = 'LEFT';
          e.preventDefault();
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          dir = 'RIGHT';
          e.preventDefault();
          break;
        case ' ':
          // Spacebar to pause
          togglePause();
          e.preventDefault();
          break;
      }
      if (dir !== 'NONE') {
        engine.player.nextDirection = dir;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [engine]);

  const togglePause = () => {
    setIsPaused(prev => {
      const next = !prev;
      if (next) {
        engine.state = 'PAUSED';
      } else {
        engine.state = 'PLAYING';
      }
      return next;
    });
  };

  const handleMute = () => {
    const muted = sfx.toggleMute();
    setMuteToggle(muted);
  };

  const handleDebug = () => {
    engine.aiDebug = !engine.aiDebug;
    setDebugToggle(engine.aiDebug);
  };

  // Main canvas rendering loop
  useEffect(() => {
    engine.state = 'PLAYING';
    setIsPaused(false);

    const renderLoop = (timestamp: number) => {
      if (!canvasRef.current) return;
      
      // Control ticks frequency (cap updates to ~60fps)
      if (timestamp - lastTimeRef.current >= 16) {
        lastTimeRef.current = timestamp;
        
        if (engine.state === 'PLAYING') {
          engine.tick();
          setScore(engine.score);
          setLevel(engine.level);
          setLives(engine.lives);

          // Check level boundaries
          const currentState = engine.state as string;
          if (currentState === 'GAMEOVER') {
            onGameOver();
            return;
          } else if (currentState === 'LEVEL_CLEAR') {
            onLevelClear();
          }
        }
        
        // Update visual cycles
        updateAnimations();
        drawGame();
      }

      requestRef.current = requestAnimationFrame(renderLoop);
    };

    requestRef.current = requestAnimationFrame(renderLoop);
    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [engine, selectedSkin]);

  const updateAnimations = () => {
    // Animate Pacman Mouth
    if (mouthClosingRef.current) {
      mouthAngleRef.current -= 0.05;
      if (mouthAngleRef.current <= 0.02) {
        mouthClosingRef.current = false;
      }
    } else {
      mouthAngleRef.current += 0.05;
      if (mouthAngleRef.current >= 0.4) {
        mouthClosingRef.current = true;
      }
    }

    // Animate Ghost Skirt skirt waves
    ghostWaveRef.current += 0.15;
  };

  const drawGame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tileSize = 26; // Match board size
    const width = engine.cols * tileSize;
    const height = engine.rows * tileSize;

    // Make canvas sharp
    canvas.width = width;
    canvas.height = height;

    // Background
    ctx.fillStyle = '#06060f';
    ctx.fillRect(0, 0, width, height);

    // 1. Draw Grid Path/Walls
    drawMaze(ctx, tileSize);

    // 2. Draw AI debug heatmap (translucent overlay)
    if (debugToggle) {
      drawAIHeatmap(ctx, tileSize);
    }

    // 3. Draw Dots & Power Pellets
    drawPellets(ctx, tileSize);

    // 4. Draw Ghost targets & predictions
    if (debugToggle) {
      drawAIDebugLines(ctx, tileSize);
    }

    // 5. Draw Player
    drawPlayer(ctx, tileSize);

    // 6. Draw Ghosts
    drawGhosts(ctx, tileSize);
  };

  const drawMaze = (ctx: CanvasRenderingContext2D, size: number) => {
    const themeColor = MAPS.find(m => m.id === engine.mapId)?.themeColor || '#00f3ff';

    ctx.save();
    ctx.strokeStyle = themeColor;
    ctx.lineWidth = 3;
    ctx.shadowColor = themeColor;
    ctx.shadowBlur = 6;

    for (let r = 0; r < engine.rows; r++) {
      for (let c = 0; c < engine.cols; c++) {
        if (engine.grid[r][c] === '#') {
          // Draw wall tile
          const cx = c * size;
          const cy = r * size;
          
          ctx.strokeStyle = themeColor;
          ctx.fillStyle = '#0f0f2d';
          ctx.fillRect(cx + 2, cy + 2, size - 4, size - 4);
          ctx.strokeRect(cx + 2, cy + 2, size - 4, size - 4);
        }
      }
    }
    ctx.restore();
  };

  const drawPellets = (ctx: CanvasRenderingContext2D, size: number) => {
    ctx.save();
    for (let r = 0; r < engine.rows; r++) {
      for (let c = 0; c < engine.cols; c++) {
        const tile = engine.grid[r][c];
        const cx = c * size + size / 2;
        const cy = r * size + size / 2;

        if (tile === '.') {
          // Standard Dot
          ctx.fillStyle = '#ffd54f';
          ctx.shadowColor = '#ffd54f';
          ctx.shadowBlur = 4;
          ctx.beginPath();
          ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (tile === 'o') {
          // Power Pellet (pulse animation)
          const pulse = Math.sin(Date.now() / 150) * 1.5 + 7;
          ctx.fillStyle = '#ff5722';
          ctx.shadowColor = '#ff5722';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  };

  const drawPlayer = (ctx: CanvasRenderingContext2D, size: number) => {
    const p = engine.player;
    const cx = p.x * size + size / 2;
    const cy = p.y * size + size / 2;
    const radius = size * 0.45;

    ctx.save();
    ctx.shadowColor = selectedSkin.glowColor;
    ctx.shadowBlur = 10;

    // Get mouth opening angle
    const angle = mouthAngleRef.current * Math.PI;

    // Rotation angle based on movement direction
    let rotation = 0;
    if (p.direction === 'UP') rotation = -Math.PI / 2;
    else if (p.direction === 'DOWN') rotation = Math.PI / 2;
    else if (p.direction === 'LEFT') rotation = Math.PI;
    else if (p.direction === 'RIGHT') rotation = 0;

    ctx.translate(cx, cy);
    ctx.rotate(rotation);

    // Custom Skin Renderers
    if (selectedSkin.id === 'cyber_neon') {
      // Hexagonal Neon Core
      ctx.strokeStyle = selectedSkin.color;
      ctx.lineWidth = 3.5;
      ctx.fillStyle = 'rgba(15, 10, 30, 0.85)';
      ctx.beginPath();
      // Draw a wedge-shaped hexagon for mouth open
      for (let i = 0; i < 6; i++) {
        const phi = (i * Math.PI) / 3;
        // Skip path around mouth wedge
        if (phi > angle && phi < Math.PI * 2 - angle) {
          const hx = Math.cos(phi) * radius;
          const hy = Math.sin(phi) * radius;
          if (i === 0 || (phi - Math.PI/3) <= angle) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cyber Eye
      ctx.fillStyle = selectedSkin.eyeColor;
      ctx.beginPath();
      ctx.arc(radius * 0.25, -radius * 0.4, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (selectedSkin.id === 'robo_pac') {
      // Rounded Robo Square
      ctx.fillStyle = selectedSkin.color;
      ctx.strokeStyle = '#90a4ae';
      ctx.lineWidth = 2.5;
      
      ctx.beginPath();
      ctx.roundRect(-radius, -radius, radius * 2, radius * 2, 5);
      ctx.fill();
      ctx.stroke();

      // Red eye visor line
      ctx.fillStyle = '#ff1744';
      ctx.shadowColor = '#ff1744';
      ctx.shadowBlur = 6;
      ctx.fillRect(-radius * 0.4, -radius * 0.4, radius * 1.2, 5);
    } else if (selectedSkin.id === 'spooky_ghost') {
      // Spooky floaty shape
      ctx.fillStyle = selectedSkin.color;
      ctx.beginPath();
      ctx.arc(0, -radius * 0.2, radius, Math.PI, 0, false);
      ctx.lineTo(radius, radius * 0.8);
      // Floaty spikes at bottom
      const wave = Math.sin(Date.now() / 100) * 3;
      ctx.lineTo(radius * 0.66, radius * 0.5 + wave);
      ctx.lineTo(radius * 0.33, radius * 0.8);
      ctx.lineTo(0, radius * 0.5 + wave);
      ctx.lineTo(-radius * 0.33, radius * 0.8);
      ctx.lineTo(-radius * 0.66, radius * 0.5 + wave);
      ctx.lineTo(-radius, radius * 0.8);
      ctx.closePath();
      ctx.fill();

      // Spooky hollow eyes
      ctx.fillStyle = selectedSkin.eyeColor;
      ctx.beginPath();
      ctx.arc(radius * 0.3, -radius * 0.2, 3.5, 0, Math.PI * 2);
      ctx.arc(-radius * 0.3, -radius * 0.2, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Classic Pacman Wedge
      ctx.fillStyle = selectedSkin.color;
      ctx.beginPath();
      ctx.arc(0, 0, radius, angle, Math.PI * 2 - angle);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();

      // Black Eye
      ctx.fillStyle = selectedSkin.eyeColor;
      ctx.beginPath();
      ctx.arc(radius * 0.25, -radius * 0.5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  const drawGhosts = (ctx: CanvasRenderingContext2D, size: number) => {
    engine.ghosts.forEach(g => {
      const cx = g.x * size + size / 2;
      const cy = g.y * size + size / 2;
      const radius = size * 0.45;

      ctx.save();
      ctx.shadowBlur = 8;

      if (g.state === 'FRIGHTENED') {
        const isFlicker = engine.frightenedTimer < 120 && Math.floor(engine.frightenedTimer / 10) % 2 === 0;
        ctx.fillStyle = isFlicker ? '#ffffff' : '#1a237e'; // flicker blue/white
        ctx.shadowColor = isFlicker ? '#ffffff' : '#1a237e';
      } else if (g.state === 'EATEN') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0)'; // Invisible ghost body, only eyes
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = g.color;
        ctx.shadowColor = g.color;
      }

      if (g.state !== 'EATEN') {
        // Draw Ghost Shape (skirt waves)
        ctx.beginPath();
        ctx.arc(cx, cy - radius * 0.1, radius, Math.PI, 0, false);
        ctx.lineTo(cx + radius, cy + radius);
        
        // 3 bottom waves animate using ghostWaveRef
        const waveOffset = Math.sin(ghostWaveRef.current) * 2;
        ctx.lineTo(cx + radius * 0.66, cy + radius - 3 + waveOffset);
        ctx.lineTo(cx + radius * 0.33, cy + radius);
        ctx.lineTo(cx, cy + radius - 3 + waveOffset);
        ctx.lineTo(cx - radius * 0.33, cy + radius);
        ctx.lineTo(cx - radius * 0.66, cy + radius - 3 + waveOffset);
        ctx.lineTo(cx - radius, cy + radius);

        ctx.closePath();
        ctx.fill();
      }

      // Draw Eyeballs
      ctx.fillStyle = '#ffffff';
      const eyeR = radius * 0.3;
      const pupilR = radius * 0.12;
      const eyeDist = radius * 0.35;
      const eyeY = cy - radius * 0.2;

      // Look offset vector
      let lookX = 0;
      let lookY = 0;
      if (g.direction === 'UP') lookY = -2;
      else if (g.direction === 'DOWN') lookY = 2;
      else if (g.direction === 'LEFT') lookX = -2;
      else if (g.direction === 'RIGHT') lookX = 2;

      // Draw Left Eye
      ctx.beginPath();
      ctx.arc(cx - eyeDist, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();
      // Draw Right Eye
      ctx.beginPath();
      ctx.arc(cx + eyeDist, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();

      // Pupils
      ctx.fillStyle = g.state === 'FRIGHTENED' ? '#ff3d00' : '#0d47a1'; // Orange eyes when frightened
      ctx.beginPath();
      ctx.arc(cx - eyeDist + lookX, eyeY + lookY, pupilR, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + eyeDist + lookX, eyeY + lookY, pupilR, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });
  };

  const drawAIHeatmap = (ctx: CanvasRenderingContext2D, size: number) => {
    ctx.save();
    for (let r = 0; r < engine.rows; r++) {
      for (let c = 0; c < engine.cols; c++) {
        const heat = engine.patternAI.heatmap[r][c];
        if (heat > 0) {
          // Opacity maps to visit counts
          const opacity = Math.min(heat / 25, 0.45);
          ctx.fillStyle = `rgba(186, 104, 200, ${opacity})`;
          ctx.fillRect(c * size + 1, r * size + 1, size - 2, size - 2);
        }
      }
    }
    ctx.restore();
  };

  const drawAIDebugLines = (ctx: CanvasRenderingContext2D, size: number) => {
    ctx.save();

    // 1. Draw prediction overlays
    engine.predictions.forEach((pred, idx) => {
      const px = pred.x * size + size / 2;
      const py = pred.y * size + size / 2;
      
      // Draw pulsing predictive target zone
      const radius = size * 0.4 + Math.sin(Date.now() / 100 + idx) * 2;
      ctx.strokeStyle = '#ffd54f';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Text label for prediction steps
      ctx.fillStyle = '#ffd54f';
      ctx.font = '8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${(idx + 1) * 4} steps`, px, py - radius - 2);
    });

    // 2. Draw destination links from each ghost to their current target tile
    engine.ghosts.forEach(g => {
      if (g.state === 'EATEN') return;
      const gx = g.x * size + size / 2;
      const gy = g.y * size + size / 2;
      const tx = g.targetX * size + size / 2;
      const ty = g.targetY * size + size / 2;

      ctx.strokeStyle = g.color;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 5]);

      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      // Draw a target box at target tile
      ctx.fillStyle = g.color;
      ctx.fillRect(tx - 3, ty - 3, 6, 6);
    });

    ctx.restore();
  };

  return (
    <div className="flex flex-col items-center select-none" ref={containerRef}>
      {/* HUD Panel */}
      <div className="hud-panel glass-panel flex justify-between items-center w-full px-6 py-3 mb-4 rounded-xl border border-white/10 text-white shadow-lg shadow-black/40">
        <div className="flex gap-6">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Score</div>
            <div className="text-2xl font-bold font-mono neon-text-yellow">{score}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">Level</div>
            <div className="text-2xl font-bold font-mono text-cyan-400">{level}</div>
          </div>
        </div>

        {/* Lives Display */}
        <div className="flex gap-3 items-center">
          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mr-1">Lives:</div>
          <div className="flex gap-1.5">
            {Array.from({ length: Math.max(0, lives) }).map((_, i) => (
              <div 
                key={i} 
                className="w-4 h-4 rounded-full border border-black/50"
                style={{ 
                  backgroundColor: selectedSkin.color,
                  boxShadow: `0 0 8px ${selectedSkin.glowColor}`
                }}
              />
            ))}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex gap-2">
          <button 
            onClick={handleDebug} 
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all duration-300 ${debugToggle ? 'bg-purple-600 text-white shadow-purple-500/30 shadow-md border border-purple-400/30' : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'}`}
          >
            {debugToggle ? 'Debug ON' : 'Debug OFF'}
          </button>
          
          <button 
            onClick={togglePause} 
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-slate-400 hover:text-white border border-slate-700 transition-all duration-300"
          >
            {isPaused ? 'Resume' : 'Pause'}
          </button>

          <button 
            onClick={handleMute} 
            className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 text-slate-400 hover:text-white border border-slate-700 transition-all duration-300"
            title="Toggle Sound"
          >
            {muteToggle ? '🔇' : '🔊'}
          </button>
        </div>
      </div>

      {/* Main Game Screen Board wrapper */}
      <div className="relative border-4 border-cyan-500/20 rounded-2xl p-1 bg-black/60 shadow-2xl shadow-cyan-950/20">
        <canvas 
          ref={canvasRef} 
          className="rounded-xl block"
          style={{ maxWidth: '100%', height: 'auto' }}
        />

        {/* Frightened Indicator Floater */}
        {engine.frightenedTimer > 0 && (
          <div className="absolute top-4 left-4 glass-panel px-3 py-1 text-[11px] font-mono font-bold tracking-widest text-orange-400 rounded-md border border-orange-500/20 flex items-center gap-1.5 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-orange-500"></span>
            GHOSTS VULNERABLE: {Math.ceil(engine.frightenedTimer / 60)}s
          </div>
        )}

        {/* Overlay Screens */}
        {isPaused && (
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm rounded-xl flex flex-col justify-center items-center text-white">
            <h2 className="text-4xl font-extrabold tracking-widest mb-2 neon-text-cyan animate-pulse">GAME PAUSED</h2>
            <p className="text-slate-400 text-sm">Press Space or click Resume to continue</p>
          </div>
        )}
      </div>

      <div className="text-[11px] text-slate-500 mt-3 font-medium">
        Use WASD or Arrow Keys to navigate. Press Space to pause.
      </div>
    </div>
  );
};
