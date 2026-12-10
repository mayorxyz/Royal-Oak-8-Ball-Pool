import React, { useState } from 'react';
import { Award, ChevronDown, CircleDot, Flame, Target, Trophy } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ACHIEVEMENTS } from '../data/achievements';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import {
  BarChart,
  Card,
  Chip,
  NavRail,
  PairedBarDatum,
  StatTile,
  TopBar,
  useSwipeGuard,
} from './components';

export const StatsScreen: React.FC = () => {
  const { recentMatches } = useGameStore();
  const prog = useProgressionStore();
  const [period, setPeriod] = useState<'This week' | 'All time'>('This week');
  const swipeGuard = useSwipeGuard();

  const winRate =
    prog.stats.gamesPlayed > 0
      ? Math.round((prog.stats.wins / prog.stats.gamesPlayed) * 100)
      : 0;

  const avgShots =
    recentMatches.length > 0
      ? Math.round(
          recentMatches.reduce((acc, m) => acc + m.shots, 0) / recentMatches.length
        )
      : prog.stats.gamesPlayed > 0
      ? Math.max(4, Math.round(prog.stats.ballsPocketed / prog.stats.gamesPlayed) + 4)
      : 0;

  const eightDone = prog.getTourCompletedCount('eightBall');
  const nineDone = prog.getTourCompletedCount('nineBall');

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const todayIdx = (new Date().getDay() + 6) % 7;
  const baseFactor = period === 'All time' ? Math.max(1, Math.round(prog.stats.gamesPlayed / 4)) : 1;

  const chartData: PairedBarDatum[] = days.map((label, idx) => {
    const isToday = idx === todayIdx;
    const played = isToday
      ? Math.max(recentMatches.length, prog.stats.gamesPlayed > 0 ? 1 : 0)
      : idx < todayIdx && prog.stats.gamesPlayed > idx
      ? baseFactor
      : 0;
    const won = isToday
      ? recentMatches.filter((m) => m.won).length || (prog.stats.wins > 0 ? 1 : 0)
      : idx < todayIdx && prog.stats.wins > idx
      ? Math.max(0, Math.round(baseFactor * (winRate / 100)))
      : 0;

    return {
      label,
      baseline: played,
      highlight: won,
    };
  });

  return (
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-2.5 overflow-hidden">
      <NavRail activeTab="stats" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2.5 h-compact:gap-2 overflow-hidden">
        <TopBar
          title="Stats"
          leftMode="none"
          rightContent={
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <Chip variant="neutral" className="px-2 sm:px-2.5 py-1">
                8B {eightDone}
                <span className="hidden sm:inline">/100</span>
              </Chip>
              <Chip variant="neutral" className="px-2 sm:px-2.5 py-1">
                9B {nineDone}
                <span className="hidden sm:inline">/100</span>
              </Chip>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  setPeriod((p) => (p === 'This week' ? 'All time' : 'This week'));
                }}
                className="press-feedback hit-expand relative min-h-[40px] px-2.5 sm:px-3 rounded-full bg-white border border-[#ECECEE] text-[12px] font-medium text-[#111111] inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>{period}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#8A8A8E]" strokeWidth={1.75} />
              </button>
            </div>
          }
        />

        <div className="flex-1 min-h-0 flex flex-col gap-2.5 h-compact:gap-2 portrait:overflow-y-auto landscape:overflow-hidden custom-scroll">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5 shrink-0">
            <StatTile
              icon={<Trophy className="w-4 h-4" strokeWidth={1.75} />}
              value={prog.stats.wins}
              label="Matches won"
              accent
            />
            <StatTile
              icon={<Target className="w-4 h-4" strokeWidth={1.75} />}
              value={`${winRate}%`}
              label="Win rate"
            />
            <StatTile
              icon={<CircleDot className="w-4 h-4" strokeWidth={1.75} />}
              value={prog.stats.ballsPocketed}
              label="Balls potted"
            />
            <StatTile
              icon={<Flame className="w-4 h-4" strokeWidth={1.75} />}
              value={avgShots > 0 ? avgShots : prog.stats.bestStreak}
              label={avgShots > 0 ? 'Avg shots' : 'Best streak'}
            />
          </div>

          <Card className="landscape:flex-1 portrait:min-h-[210px] min-h-0 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-1 shrink-0">
              <h2 className="text-[14px] font-semibold text-[#111111] truncate">Match activity</h2>
              <span className="text-[12px] text-[#8A8A8E] shrink-0">
                {prog.unlockedAchievements.length}/{ACHIEVEMENTS.length} unlocked
              </span>
            </div>
            <BarChart data={chartData} baselineLabel="Played" highlightLabel="Wins" />
          </Card>

          <div
            {...swipeGuard}
            className="shrink-0 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
          >
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = prog.unlockedAchievements.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`shrink-0 flex items-center gap-2 px-3 py-2 rounded-[14px] border bg-white ${
                    unlocked ? 'border-[#F05A1A]/35' : 'border-[#ECECEE]'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      unlocked
                        ? 'bg-[#FFF1EA] text-[#F05A1A]'
                        : 'bg-[#F4F4F6] text-[#8A8A8E]'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold text-[#111111] whitespace-nowrap">
                      {ach.title}
                    </div>
                    <div className="text-[12px] font-num text-[#8A8A8E] whitespace-nowrap">
                      {unlocked ? 'Earned' : `+${ach.rewardCoins} coins`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
