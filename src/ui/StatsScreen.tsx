import React from 'react';
import { Award, Lock } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import type { AchievementTier } from '../economy/config';
import { useProgressionStore } from '../store/useProgressionStore';
import { Chip, NavRail, TopBar, useSwipeGuard } from './components';

const TIER_THEME: Record<
  AchievementTier,
  {
    label: string;
    color: string;
    soft: string;
    border: string;
    glow: string;
    medal: { light: string; mid: string; dark: string; rim: string; icon: string };
  }
> = {
  bronze: {
    label: 'Bronze',
    color: '#D08A4E',
    soft: 'rgba(208, 138, 78, 0.16)',
    border: 'rgba(208, 138, 78, 0.48)',
    glow: 'rgba(208, 138, 78, 0.35)',
    medal: { light: '#FFE3C0', mid: '#C77B3A', dark: '#62300D', rim: '#F3C08C', icon: '#351806' },
  },
  silver: {
    label: 'Silver',
    color: '#C9CED8',
    soft: 'rgba(201, 206, 216, 0.14)',
    border: 'rgba(201, 206, 216, 0.42)',
    glow: 'rgba(201, 206, 216, 0.28)',
    medal: { light: '#FFFFFF', mid: '#C4CAD3', dark: '#626B78', rim: '#F1F5FA', icon: '#252B33' },
  },
  gold: {
    label: 'Gold',
    color: '#FFC21A',
    soft: 'rgba(255, 194, 26, 0.16)',
    border: 'rgba(255, 194, 26, 0.5)',
    glow: 'rgba(255, 194, 26, 0.38)',
    medal: { light: '#FFF4B0', mid: '#F2BF24', dark: '#8E6200', rim: '#FFE785', icon: '#3A2900' },
  },
  platinum: {
    label: 'Platinum',
    color: '#9BE8FF',
    soft: 'rgba(155, 232, 255, 0.14)',
    border: 'rgba(155, 232, 255, 0.45)',
    glow: 'rgba(155, 232, 255, 0.3)',
    medal: { light: '#F2FEFF', mid: '#9BE8FF', dark: '#2E7E96', rim: '#D6F9FF', icon: '#082A33' },
  },
};

export const StatsScreen: React.FC = () => {
  const prog = useProgressionStore();
  const swipeGuard = useSwipeGuard();

  const eightDone = prog.getTourCompletedCount('eightBall');
  const nineDone = prog.getTourCompletedCount('nineBall');

  return (
    <div className="h-dvh w-dvw bg-[#0a0a0c] flex flex-col safe-area-landscape overflow-hidden">
      <NavRail activeTab={null} />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2 p-2">
        <TopBar
          title="Achievements"
          leftMode="none"
          rightContent={
            <div className="flex items-center gap-2">
              <Chip variant="neutral" className="bg-white/10 border-white/10 text-white font-num">
                8B <span className="text-[#F05A1A] font-bold">{eightDone}</span>/100
              </Chip>
              <Chip variant="neutral" className="bg-white/10 border-white/10 text-white font-num">
                9B <span className="text-[#F05A1A] font-bold">{nineDone}</span>/100
              </Chip>
            </div>
          }
        />

        {/* SINGLE DASHBOARD CARD - Optimized for Mobile Landscape */}
        <div className="flex-1 min-h-0 bg-[#161618] rounded-xl shadow-2xl overflow-hidden flex flex-col border border-white/5">

          {/* 3D Trophy Case - Hyper-Realistic Depth */}
          <div className="w-full flex flex-col min-h-0 bg-[#0f0f11]">
            <div className="px-3 py-2.5 border-b border-white/5 flex items-center justify-between shrink-0 bg-[#141416]">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-[#F05A1A]" />
                Trophy Case
              </h3>
              <span className="text-[9px] font-bold font-num text-gray-500 bg-white/5 px-2 py-0.5 rounded-full border border-white/5">
                {prog.unlockedAchievements.length}/{ACHIEVEMENTS.length}
              </span>
            </div>

            <div 
              {...swipeGuard} 
              className="flex-1 min-h-0 overflow-y-auto custom-scroll p-3"
            >
              {/* Responsive grid: 3 cols on mobile landscape, 4 on tablet, 6 on desktop */}
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
                {ACHIEVEMENTS.map((ach) => {
                  const unlocked = prog.unlockedAchievements.includes(ach.id);
                  const theme = TIER_THEME[ach.tier];
                  
                  return (
                    <div
                      key={ach.id}
                      title={unlocked ? ach.description : `How to unlock: ${ach.description}`}
                      className={`group relative rounded-xl flex flex-col items-center justify-center transition-all duration-300 ${
                        unlocked
                          ? 'p-2 bg-gradient-to-b from-[#1e1e20] to-[#141416] border border-white/10 shadow-[0_4px_12px_rgba(0,0,0,0.4)] hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(0,0,0,0.5)]'
                          : 'p-1.5 bg-[#111113] border border-white/5 opacity-80 hover:opacity-100'
                      }`}
                    >
                      {/* Tier Badge */}
                      <span
                        className="absolute top-1 right-1 px-1.5 py-[1px] rounded text-[6px] font-black uppercase tracking-wider pointer-events-none"
                        style={{ color: theme.color, backgroundColor: theme.soft, border: `1px solid ${theme.border}` }}
                      >
                        {theme.label}
                      </span>

                      {/* 3D Metallic Medallion with Realistic Depth */}
                      <div
                        className={`relative rounded-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105 ${
                          unlocked ? 'w-10 h-10 sm:w-12 sm:h-12' : 'w-8 h-8'
                        }`}
                        style={
                          unlocked
                            ? {
                                // Complex radial gradient for metallic bevel
                                background: `radial-gradient(circle at 30% 30%, ${theme.medal.light} 0%, ${theme.medal.mid} 35%, ${theme.medal.dark} 100%)`,
                                border: `1px solid ${theme.medal.rim}`,
                                // Multi-layer shadow: inner highlight, inner shadow, outer drop shadow, and glow
                                boxShadow: `
                                  inset 0 1px 1px rgba(255,255,255,0.8),
                                  inset 0 -2px 4px rgba(0,0,0,0.4),
                                  0 4px 6px rgba(0,0,0,0.5),
                                  0 0 12px ${theme.glow}
                                `,
                              }
                            : {
                                // Recessed empty slot look for locked
                                background: `radial-gradient(circle at 50% 50%, #1a1a1c 0%, #0f0f11 100%)`,
                                border: `1px solid ${theme.border}`,
                                boxShadow: `inset 0 2px 4px rgba(0,0,0,0.6), 0 1px 0 rgba(255,255,255,0.05)`,
                              }
                        }
                      >
                        {unlocked ? (
                          <Award
                            className="w-5 h-5 sm:w-6 sm:h-6 relative z-10"
                            strokeWidth={2.2}
                            style={{
                              color: theme.medal.icon,
                              filter: 'drop-shadow(0 1px 1px rgba(255,255,255,0.45))',
                            }}
                          />
                        ) : (
                          <Lock className="w-3.5 h-3.5 relative z-10" strokeWidth={2} style={{ color: theme.color }} />
                        )}

                        {/* Realistic Specular Shine & Glass Overlay (Unlocked Only) */}
                        {unlocked && (
                          <>
                            {/* Top highlight */}
                            <div className="absolute inset-0 rounded-full pointer-events-none overflow-hidden">
                              <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-white/40 to-transparent rounded-t-full" />
                              <div className="absolute bottom-0 right-0 w-2/3 h-2/3 bg-gradient-to-tl from-black/20 to-transparent rounded-br-full" />
                            </div>
                            {/* Inner engraved rim */}
                            <div
                              className="absolute inset-[2px] rounded-full border pointer-events-none"
                              style={{ borderColor: 'rgba(255,255,255,0.25)' }}
                            />
                            {/* Diagonal light streak */}
                            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent via-white/20 to-transparent pointer-events-none rotate-45" />
                          </>
                        )}
                      </div>

                      {/* Text Info */}
                      <div className="text-center w-full min-w-0 mt-1.5">
                        <div className={`text-[9px] sm:text-[10px] font-bold leading-tight line-clamp-2 ${unlocked ? 'text-white' : 'text-gray-300'}`}>
                          {ach.title}
                        </div>
                        {!unlocked && (
                          <div className="text-[7px] leading-tight line-clamp-2 text-gray-500 mt-0.5 px-1">
                            {ach.description}
                          </div>
                        )}
                        <div
                          className={`text-[8px] sm:text-[9px] font-num font-black leading-none mt-1 ${
                            unlocked ? 'text-[#F05A1A]' : ''
                          }`}
                          style={unlocked ? undefined : { color: theme.color }}
                        >
                          {unlocked ? 'UNLOCKED' : `${ach.rewardCoins} COINS`}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};