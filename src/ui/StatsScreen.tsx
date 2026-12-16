import React from 'react';
import { Award, Lock } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ACHIEVEMENTS } from '../data/achievements';
import type { AchievementTier } from '../economy/config';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { formatDollar } from '../utils/format';
import { Chip, NavRail, PagedGrid, TopBar } from './components';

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
  const navigate = useGameStore((s) => s.navigate);
  const prog = useProgressionStore();

  const eightDone = prog.getTourCompletedCount('eightBall');
  const nineDone = prog.getTourCompletedCount('nineBall');

  return (
    <div className="h-dvh w-dvw pool-cinematic-screen bg-[#0a0a0c] flex flex-row safe-area-landscape gap-2 overflow-hidden">
      <NavRail activeTab={null} />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 overflow-hidden">
        <TopBar
          title="Achievements"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('menu');
          }}
          className="[&_h1]:text-white"
          rightContent={
            <div className="flex items-center gap-1.5">
              <Chip variant="dark" className="bg-white/10 border border-white/10 text-white font-num">
                8B <span className="text-[#F05A1A] font-bold">{eightDone}</span>/100
              </Chip>
              <Chip variant="dark" className="bg-white/10 border border-white/10 text-white font-num">
                9B <span className="text-[#F05A1A] font-bold">{nineDone}</span>/100
              </Chip>
            </div>
          }
        />

        {/* Paged Trophy Case */}
        <div className="flex-1 min-h-0 bg-[#121215] rounded-[16px] shadow-2xl overflow-hidden flex flex-col border border-white/8">
          <div className="px-3 py-1.5 border-b border-white/8 flex items-center justify-between shrink-0 bg-[#16161A]">
            <h3 className="text-[11px] font-black uppercase tracking-widest text-gray-300 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#F05A1A]" />
              Trophy Case
            </h3>
            <span className="text-[11px] font-bold font-num text-gray-400 bg-white/6 px-2 py-0.5 rounded-full border border-white/8">
              {prog.unlockedAchievements.length}/{ACHIEVEMENTS.length} unlocked
            </span>
          </div>

          <div className="flex-1 min-h-0 p-2 flex flex-col overflow-hidden">
            <PagedGrid
              items={ACHIEVEMENTS}
              getKey={(ach) => ach.id}
              theme="dark"
              minItemWidth={118}
              minItemHeight={82}
              minCols={3}
              maxCols={5}
              minRows={2}
              maxRows={3}
              gap={8}
              pageLabel="Swipe or tap arrows to browse medals"
              renderItem={(ach) => {
                const unlocked = prog.unlockedAchievements.includes(ach.id);
                const theme = TIER_THEME[ach.tier];

                return (
                  <div
                    title={unlocked ? ach.description : `How to unlock: ${ach.description}`}
                    className={`relative w-full h-full rounded-xl p-1.5 flex flex-col items-center justify-center gap-1 overflow-hidden ${
                      unlocked
                        ? 'bg-gradient-to-b from-[#1f1f24] to-[#141418] border border-white/12'
                        : 'bg-[#111114] border border-white/6 opacity-85'
                    }`}
                  >
                    <span
                      className="absolute top-1 right-1 px-1.5 py-[1px] rounded text-[8px] font-black uppercase tracking-wider pointer-events-none"
                      style={{
                        color: theme.color,
                        backgroundColor: theme.soft,
                        border: `1px solid ${theme.border}`,
                      }}
                    >
                      {theme.label}
                    </span>

                    <div
                      className="relative rounded-full flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 shrink-0"
                      style={
                        unlocked
                          ? {
                              background: `radial-gradient(circle at 30% 30%, ${theme.medal.light} 0%, ${theme.medal.mid} 35%, ${theme.medal.dark} 100%)`,
                              border: `1px solid ${theme.medal.rim}`,
                              boxShadow: `inset 0 1px 1px rgba(255,255,255,0.8), 0 0 10px ${theme.glow}`,
                            }
                          : {
                              background: 'radial-gradient(circle at 50% 50%, #1a1a1c 0%, #0f0f11 100%)',
                              border: `1px solid ${theme.border}`,
                            }
                      }
                    >
                      {unlocked ? (
                        <Award
                          className="w-4 h-4 sm:w-5 sm:h-5 relative z-10"
                          strokeWidth={2.2}
                          style={{ color: theme.medal.icon }}
                        />
                      ) : (
                        <Lock className="w-3.5 h-3.5 relative z-10" strokeWidth={2} style={{ color: theme.color }} />
                      )}
                    </div>

                    <div className="text-center w-full min-w-0 px-0.5">
                      <div className={`text-[10px] sm:text-[11px] font-bold leading-tight truncate ${unlocked ? 'text-white' : 'text-gray-300'}`}>
                        {ach.title}
                      </div>
                      <div
                        className={`text-[9px] font-num font-black leading-none mt-0.5 ${
                          unlocked ? 'text-[#F05A1A]' : 'text-[#22C55E]'
                        }`}
                      >
                        {unlocked ? 'UNLOCKED' : `+${formatDollar(ach.rewardCoins)}`}
                      </div>
                    </div>
                  </div>
                );
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};