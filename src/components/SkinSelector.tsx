import React, { useEffect, useState } from 'react';
import type { Skin, ScoreEntry } from '../types';

export const SKINS: Skin[] = [
  {
    id: 'classic_yellow',
    name: 'Classic Yellow',
    description: 'The legendary retro muncher. Pure yellow arcade bliss.',
    unlocked: true,
    unlockRequirement: 'Available by default',
    color: '#ffd54f',
    eyeColor: '#000000',
    glowColor: 'rgba(253, 224, 71, 0.4)'
  },
  {
    id: 'cyber_neon',
    name: 'Cyber Neon',
    description: 'Neon purple frame with a glowing cyan cyber-core.',
    unlocked: false,
    unlockRequirement: 'Reach 5,000 Points highscore',
    color: '#a855f7',
    eyeColor: '#22d3ee',
    glowColor: 'rgba(168, 85, 247, 0.4)'
  },
  {
    id: 'robo_pac',
    name: 'Robo-Pac',
    description: 'Metallic chassis with a glowing red scanning laser visor.',
    unlocked: false,
    unlockRequirement: 'Reach 10,000 Points highscore',
    color: '#94a3b8',
    eyeColor: '#ef4444',
    glowColor: 'rgba(148, 163, 184, 0.4)'
  },
  {
    id: 'spooky_ghost',
    name: 'Spooky Ghost',
    description: 'A glowing white floaty ghost skin. Frighten your enemies!',
    unlocked: false,
    unlockRequirement: 'Eat 15 ghosts in a single session',
    color: '#f8fafc',
    eyeColor: '#334155',
    glowColor: 'rgba(248, 250, 252, 0.5)'
  }
];

interface SkinSelectorProps {
  selectedSkinId: string;
  onSelectSkin: (skin: Skin) => void;
  onBack: () => void;
}

export const SkinSelector: React.FC<SkinSelectorProps> = ({
  selectedSkinId,
  onSelectSkin,
  onBack
}) => {
  const [skins, setSkins] = useState<Skin[]>(SKINS);

  useEffect(() => {
    // Check unlock requirements
    let highscore = 0;
    try {
      const scores: ScoreEntry[] = JSON.parse(localStorage.getItem('pacman_highscores') || '[]');
      if (scores.length > 0) {
        highscore = Math.max(...scores.map(s => s.score));
      }
    } catch {}

    const ghostsEaten = Number(localStorage.getItem('ghosts_eaten_session') || '0');

    const updatedSkins = SKINS.map(skin => {
      if (skin.id === 'classic_yellow') {
        return { ...skin, unlocked: true };
      }
      if (skin.id === 'cyber_neon') {
        return { ...skin, unlocked: highscore >= 5000 };
      }
      if (skin.id === 'robo_pac') {
        return { ...skin, unlocked: highscore >= 10000 };
      }
      if (skin.id === 'spooky_ghost') {
        return { ...skin, unlocked: ghostsEaten >= 15 };
      }
      return skin;
    });

    setSkins(updatedSkins);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-[500px] text-white p-6 max-w-xl mx-auto">
      {/* Title */}
      <div className="text-center mb-6">
        <h2 className="text-3xl font-black uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-400 drop-shadow-[0_0_15px_rgba(245,158,11,0.25)]">
          PAC-MAN CUSTOM SKIN LAB
        </h2>
        <div className="text-xs uppercase tracking-widest text-slate-400 mt-1 font-semibold font-mono">
          Achieve milestones to unlock cosmetic skins
        </div>
      </div>

      {/* Grid of Skins */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mb-6">
        {skins.map(skin => {
          const isSelected = skin.id === selectedSkinId;
          return (
            <div
              key={skin.id}
              onClick={() => {
                if (skin.unlocked) {
                  onSelectSkin(skin);
                }
              }}
              className={`relative rounded-xl p-4 transition-all duration-300 border flex flex-col justify-between select-none ${
                !skin.unlocked
                  ? 'bg-slate-950/70 border-white/5 opacity-55 cursor-not-allowed'
                  : isSelected
                  ? 'bg-slate-900/60 border-yellow-400 shadow-md cursor-pointer'
                  : 'bg-slate-950/40 border-white/10 hover:border-white/20 hover:bg-slate-900/10 cursor-pointer'
              }`}
              style={{
                boxShadow: isSelected ? `0 0 15px ${skin.glowColor}` : 'none'
              }}
            >
              {/* Unlock Requirement Label (if locked) */}
              {!skin.unlocked && (
                <div className="absolute inset-0 bg-black/55 backdrop-blur-[1px] rounded-xl flex flex-col items-center justify-center p-3 text-center z-10">
                  <div className="text-lg mb-1">🔒 LOCKED</div>
                  <div className="text-[10px] text-slate-300 font-semibold font-mono uppercase bg-slate-950/90 border border-white/10 px-2 py-1 rounded">
                    {skin.unlockRequirement}
                  </div>
                </div>
              )}

              <div className="flex gap-4 items-center">
                {/* Visual Avatar preview */}
                <div 
                  className="w-12 h-12 rounded-full border border-black/40 flex items-center justify-center shadow-lg relative"
                  style={{
                    backgroundColor: skin.color,
                    boxShadow: `0 0 12px ${skin.glowColor}`
                  }}
                >
                  {skin.id === 'robo_pac' ? (
                    // visor
                    <div className="w-8 h-2 bg-red-600 rounded-sm shadow-sm shadow-red-500 animate-pulse" />
                  ) : skin.id === 'cyber_neon' ? (
                    // inner core
                    <div className="w-5 h-5 rounded-full border border-cyan-400 bg-cyan-950/80" />
                  ) : skin.id === 'spooky_ghost' ? (
                    // ghost eyes
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-800" />
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-800" />
                    </div>
                  ) : (
                    // standard eye
                    <div className="absolute top-2.5 right-2.5 w-1.5 h-1.5 rounded-full bg-black" />
                  )}
                </div>

                <div className="flex-1">
                  <h4 className="font-bold text-base text-slate-100 flex items-center gap-2">
                    {skin.name}
                    {isSelected && skin.unlocked && (
                      <span className="text-[9px] bg-yellow-400 text-slate-950 px-1.5 py-0.5 rounded font-black tracking-widest font-mono">
                        SELECTED
                      </span>
                    )}
                  </h4>
                  <p className="text-slate-400 text-xs leading-snug mt-1">{skin.description}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Back button */}
      <button
        onClick={onBack}
        className="w-full py-3.5 font-bold text-slate-950 bg-white hover:bg-slate-200 rounded-lg shadow-lg transition-all duration-300 transform active:scale-95 text-center"
      >
        RETURN TO MAIN
      </button>
    </div>
  );
};
