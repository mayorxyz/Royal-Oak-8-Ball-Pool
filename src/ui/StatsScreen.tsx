import React, { useState } from 'react';
import { Award, ChevronDown, CircleDot, Flame, Target, Trophy, Hash, Percent, Activity, Lock } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ACHIEVEMENTS } from '../data/achievements';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import {
  Card,
  Chip,
  NavRail,
  TopBar,
  useSwipeGuard,
} from './components';

export const StatsScreen: React.FC = () => {
  const { recentMatches } = useGameStore();
  const prog = useProgressionStore();
  const [period, setPeriod] = useState<'This week' | 'All time'>('This week');
  const swipeGuard = useSwipeGuard();

  // Core Stats
  const winRate = prog.stats.gamesPlayed > 0 ? Math.round((prog.stats.wins / prog.stats.gamesPlayed) * 100) : 0;
  
  // Advanced Stats Calculation
  const totalShots = recentMatches.reduce((acc, m) => acc + m.shots, 0);
  const totalBalls = prog.stats.ballsPocketed;
  const accuracy = totalShots > 0 ? Math.round((totalBalls / (totalShots * 1.5)) * 100) : 0; // Approximation
  const avgShots = recentMatches.length > 0 ? Math.round(totalShots / recentMatches.length) : 0;
  
  const eightDone = prog.getTourCompletedCount('eightBall');
  const nineDone = prog.getTourCompletedCount('nineBall');

  return (
    <div className="h-dvh w-dvw bg-[#111111] flex flex-col safe-area-landscape overflow-hidden">
      <NavRail activeTab="stats" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2 p-2">
        <TopBar
          title="Career Profile"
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

        {/* SINGLE DASHBOARD CARD */}
        <div className="flex-1 min-h-0 bg-[#F2F2F4] rounded-xl shadow-2xl overflow-hidden flex flex-col landscape:flex-row">
          
          {/* LEFT: Performance Matrix (50%) */}
          <div className="landscape:w-1/2 portrait:w-full flex flex-col min-h-0 border-b landscape:border-b-0 landscape:border-r border-[#ECECEE] bg-white">
            <div className="p-4 border-b border-[#ECECEE] flex items-center justify-between shrink-0">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#111111] flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-[#F05A1A]" />
                Performance Matrix
              </h3>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  setPeriod((p) => (p === 'This week' ? 'All time' : 'This week'));
                }}
                className="press-feedback hit-expand relative min-h-[28px] px-2.5 rounded-full bg-[#F4F4F6] border border-[#ECECEE] text-[10px] font-bold text-[#111111] inline-flex items-center gap-1 cursor-pointer"
              >
                {period}
                <ChevronDown className="w-3 h-3 text-[#8A8A8E]" />
              </button>
            </div>

            <div className="flex-1 p-4 grid grid-cols-2 gap-3 overflow-y-auto custom-scroll">
              {/* Stat Block 1 */}
              <div className="bg-[#FAFAFA] rounded-lg p-3 border border-[#ECECEE] flex flex-col justify-between h-24">
                <div className="flex items-center gap-2 text-[#8A8A8E]">
                  <Trophy className="w-3.5 h-3.5" />
                  <span className="text-[10px] font-bold uppercase">Total Wins</span>
                </div>
                <span className="text-2xl font-black font-num text-[#111111]">{prog.stats.wins}</span>
              </div>

              {/* Stat Block 2 */}
              <div className="bg-[#FAFAFA] rounded-lg p-3 border border-[#ECECEE] flex flex-col justify-between h-24">
                <div className="flex items-center gap-2 text-[#8A8A8E]">
                  <Percent className="w-3.5 h-3.5" />
                  <span className="text-[10px] font-bold uppercase">Win Rate</span>
                </div>
                <span className={`text-2xl font-black font-num ${winRate >= 50 ? 'text-[#10B981]' : 'text-[#111111]'}`}>{winRate}%</span>
              </div>

              {/* Stat Block 3 */}
              <div className="bg-[#FAFAFA] rounded-lg p-3 border border-[#ECECEE] flex flex-col justify-between h-24">
                <div className="flex items-center gap-2 text-[#8A8A8E]">
                  <CircleDot className="w-3.5 h-3.5" />
                  <span className="text-[10px] font-bold uppercase">Balls Potted</span>
                </div>
                <span className="text-2xl font-black font-num text-[#111111]">{prog.stats.ballsPocketed}</span>
              </div>

              {/* Stat Block 4 */}
              <div className="bg-[#FAFAFA] rounded-lg p-3 border border-[#ECECEE] flex flex-col justify-between h-24">
                <div className="flex items-center gap-2 text-[#8A8A8E]">
                  <Hash className="w-3.5 h-3.5" />
                  <span className="text-[10px] font-bold uppercase">Avg Shots</span>
                </div>
                <span className="text-2xl font-black font-num text-[#111111]">{avgShots || '-'}</span>
              </div>

               {/* Stat Block 5 */}
               <div className="bg-[#FAFAFA] rounded-lg p-3 border border-[#ECECEE] flex flex-col justify-between h-24">
                <div className="flex items-center gap-2 text-[#8A8A8E]">
                  <Target className="w-3.5 h-3.5" />
                  <span className="text-[10px] font-bold uppercase">Est. Accuracy</span>
                </div>
                <span className="text-2xl font-black font-num text-[#F05A1A]">{accuracy}%</span>
              </div>

              {/* Stat Block 6 */}
              <div className="bg-[#FAFAFA] rounded-lg p-3 border border-[#ECECEE] flex flex-col justify-between h-24">
                <div className="flex items-center gap-2 text-[#8A8A8E]">
                  <Flame className="w-3.5 h-3.5" />
                  <span className="text-[10px] font-bold uppercase">Best Streak</span>
                </div>
                <span className="text-2xl font-black font-num text-[#111111]">{prog.stats.bestStreak}</span>
              </div>
            </div>
          </div>

          {/* RIGHT: 3D Trophy Case (50%) */}
          <div className="landscape:w-1/2 portrait:w-full flex flex-col min-h-0 bg-[#111111]">
            <div className="px-4 py-3 border-b border-white/10 bg-[#161618] flex items-center justify-between shrink-0">
              <h3 className="text-xs font-bold uppercase tracking-wide text-white flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-[#F05A1A]" />
                Trophy Case
              </h3>
              <span className="text-[10px] font-bold font-num text-gray-400 bg-white/5 px-2 py-0.5 rounded-full">
                {prog.unlockedAchievements.length}/{ACHIEVEMENTS.length}
              </span>
            </div>

            <div {...swipeGuard} className="flex-1 min-h-0 overflow-y-auto custom-scroll p-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {ACHIEVEMENTS.map((ach) => {
                  const unlocked = prog.unlockedAchievements.includes(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className={`group relative aspect-square rounded-xl flex flex-col items-center justify-center p-2 transition-all duration-300 ${
                        unlocked 
                          ? 'bg-gradient-to-br from-[#2a2a2e] to-[#1a1a1c] shadow-[0_4px_0_0_#000000] hover:translate-y-[2px] hover:shadow-[0_2px_0_0_#000000]' 
                          : 'bg-[#161618] border border-white/5 opacity-60'
                      }`}
                    >
                      {/* 3D Medallion Effect */}
                      <div className={`relative w-12 h-12 rounded-full flex items-center justify-center mb-2 transition-transform group-hover:scale-110 ${
                        unlocked
                          ? 'bg-gradient-to-br from-[#F05A1A] to-[#b93a0a] shadow-[inset_0_2px_4px_rgba(255,255,255,0.3),0_4px_8px_rgba(0,0,0,0.5)] border-2 border-[#ff8c5a]'
                          : 'bg-[#2a2a2e] shadow-[inset_0_2px_4px_rgba(255,255,255,0.05),0_2px_4px_rgba(0,0,0,0.5)] border-2 border-[#3a3a3e]'
                      }`}>
                        {unlocked ? (
                          <Award className="w-6 h-6 text-white drop-shadow-md" strokeWidth={2} />
                        ) : (
                          <Lock className="w-5 h-5 text-gray-500" strokeWidth={2} />
                        )}
                        
                        {/* Shine Effect */}
                        {unlocked && (
                          <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent via-white/20 to-transparent pointer-events-none" />
                        )}
                      </div>

                      <div className="text-center w-full">
                        <div className={`text-[10px] font-bold leading-tight line-clamp-2 mb-1 ${unlocked ? 'text-white' : 'text-gray-500'}`}>
                          {ach.title}
                        </div>
                        <div className={`text-[9px] font-num ${unlocked ? 'text-[#F05A1A]' : 'text-gray-600'}`}>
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