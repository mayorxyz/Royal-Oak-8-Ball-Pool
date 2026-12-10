import React, { useMemo, useState } from 'react';
import {
  Backpack,
  BarChart3,
  Bell,
  Calendar,
  Compass,
  Coins,
  Crown,
  Disc,
  Gift,
  Lock,
  Map,
  Play,
  ShoppingBag,
  Star,
  Target,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { dailyLoginReward } from '../economy/formulas';
import { ALL_TOURS, getGameMode } from '../modes';
import { StageDef, TourId } from '../modes/types';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Card, Chip, NavRail, SearchBar, Stepper } from './components';

export const MainMenu: React.FC = () => {
  const { navigate, openTour, startPractice, startTourStage, recentMatches } = useGameStore();
  const prog = useProgressionStore();
  const [search, setSearch] = useState('');
  const [dailyNotice, setDailyNotice] = useState<string | null>(null);

  const canClaimDaily = prog.canClaimDaily();
  const canFreeSpin = prog.canClaimFreeSpin();
  const activeClub = prog.getActiveClub();
  const nineBallUnlocked = prog.isNineBallTourUnlocked();

  const eightCount = prog.getTourCompletedCount('eightBall');
  const eightStars = prog.getTourTotalStars('eightBall');
  const nineCount = prog.getTourCompletedCount('nineBall');
  const nineStars = prog.getTourTotalStars('nineBall');

  const eightMode = getGameMode('eightBall');
  const nineMode = getGameMode('nineBall');

  const filteredStages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ tourId: TourId; stage: StageDef }> = [];
    for (const mode of ALL_TOURS) {
      for (const s of mode.stages) {
        if (
          s.title.toLowerCase().includes(q) ||
          s.subtitle.toLowerCase().includes(q) ||
          mode.shortLabel.toLowerCase().includes(q)
        ) {
          results.push({ tourId: mode.id, stage: s });
        }
        if (results.length >= 8) break;
      }
      if (results.length >= 8) break;
    }
    return results;
  }, [search]);

  const handleDailyClick = () => {
    soundEngine.playUiTap();
    if (!canClaimDaily) {
      setDailyNotice(`Already claimed · ${prog.dailyStreak}d streak`);
      window.setTimeout(() => setDailyNotice(null), 2400);
      return;
    }
    const res = prog.claimDailyBonus();
    if (res) {
      soundEngine.playWin();
      setDailyNotice(`+${res.coins} coins · Day ${res.streak} streak`);
      window.setTimeout(() => setDailyNotice(null), 2600);
    }
  };

  return (
    <div className="h-dvh w-screen bg-[#F2F2F4] flex safe-area-landscape gap-3 overflow-hidden">
      <NavRail activeTab="home" />

      {/* Main 2-column landscape grid */}
      <div className="flex-1 min-w-0 h-full grid grid-cols-12 gap-3 overflow-hidden">
        {/* Left Column */}
        <div className="col-span-7 h-full min-h-0 flex flex-col gap-2.5 h-compact:gap-2 overflow-hidden">
          <div className="shrink-0">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search tour stages or challenges"
              onFilterClick={() => {
                soundEngine.playUiTap();
                navigate('mode_select');
              }}
            />
          </div>

          {filteredStages.length > 0 ? (
            <Card className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
              <div className="flex items-center justify-between shrink-0">
                <span className="text-[13px] font-semibold text-[#111111]">
                  Matching stages ({filteredStages.length})
                </span>
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="text-[12px] text-[#8A8A8E] hover:text-[#111111] cursor-pointer px-2 py-1"
                >
                  Clear
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto custom-scroll divide-y divide-[#ECECEE] pr-1">
                {filteredStages.map(({ tourId, stage: st }) => {
                  const unlocked = prog.isStageUnlocked(tourId, st.id);
                  return (
                    <button
                      key={`${tourId}_${st.id}`}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        soundEngine.playUiTap();
                        startTourStage(tourId, st.id);
                      }}
                      className="w-full py-2 flex items-center justify-between text-left disabled:opacity-45 cursor-pointer"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-[14px] font-medium text-[#111111] truncate">
                          {tourId === 'nineBall' ? '9-Ball' : '8-Ball'} · W{st.world}.{st.stageNumber}{' '}
                          {st.title}
                        </div>
                        <div className="text-[12px] text-[#8A8A8E] truncate">{st.subtitle}</div>
                      </div>
                      <Chip variant={unlocked ? 'accent' : 'neutral'}>
                        {unlocked ? `+${st.rewardCoins}` : 'Locked'}
                      </Chip>
                    </button>
                  );
                })}
              </div>
            </Card>
          ) : (
            <Card className="flex-1 min-h-0 flex flex-col justify-between gap-2.5 h-compact:gap-2 overflow-hidden">
              <div className="flex items-center justify-between gap-2 shrink-0">
                <div>
                  <h2 className="text-[16px] h-compact:text-[15px] font-semibold text-[#111111] leading-none">
                    Tours
                  </h2>
                  <p className="text-[12px] text-[#8A8A8E] mt-1 leading-none">
                    100 stages each · Escalating pro rules & exclusive tables
                  </p>
                </div>
                <Chip variant="neutral" className="font-num">
                  {eightCount + nineCount}/200
                </Chip>
              </div>

              <div className="flex-1 min-h-0 grid grid-cols-2 gap-2.5">
                {/* 8-Ball Tour Tile */}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap();
                    openTour('eightBall');
                  }}
                  className="press-feedback h-full min-h-0 rounded-[18px] bg-[#111111] text-white p-3.5 h-compact:p-2.5 text-left flex flex-col justify-between cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-[#F05A1A] text-white text-[11px] font-semibold">
                      8-Ball Tour
                    </span>
                    <span className="text-[12px] font-semibold font-num text-white/80 inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]" strokeWidth={1.75} />
                      {eightStars}/300
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[24px] h-compact:text-[20px] font-bold font-num leading-none tracking-[-0.02em]">
                      {eightCount}
                      <span className="text-[14px] text-[#9A9A9A] font-medium">/100</span>
                    </div>
                    <div className="text-[11px] text-[#9A9A9A] truncate">
                      Solids & stripes · 10 halls
                    </div>
                  </div>
                </button>

                {/* 9-Ball Tour Tile */}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap();
                    openTour('nineBall');
                  }}
                  className={`press-feedback h-full min-h-0 rounded-[18px] p-3.5 h-compact:p-2.5 text-left flex flex-col justify-between cursor-pointer border ${
                    nineBallUnlocked
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-[#F4F4F6] text-[#111111] border-[#ECECEE]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${
                        nineBallUnlocked
                          ? 'bg-[#F05A1A] text-white'
                          : 'bg-white text-[#8A8A8E] border border-[#ECECEE]'
                      }`}
                    >
                      {!nineBallUnlocked && <Lock className="w-3 h-3" strokeWidth={2} />}
                      9-Ball Tour
                    </span>
                    <span
                      className={`text-[12px] font-semibold font-num inline-flex items-center gap-1 ${
                        nineBallUnlocked ? 'text-white/80' : 'text-[#8A8A8E]'
                      }`}
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          nineBallUnlocked
                            ? 'text-[#F05A1A] fill-[#F05A1A]'
                            : 'text-[#B5B5BA]'
                        }`}
                        strokeWidth={1.75}
                      />
                      {nineStars}/300
                    </span>
                  </div>

                  <div className="space-y-1">
                    {nineBallUnlocked ? (
                      <>
                        <div className="text-[24px] h-compact:text-[20px] font-bold font-num leading-none tracking-[-0.02em]">
                          {nineCount}
                          <span className="text-[14px] text-[#9A9A9A] font-medium">/100</span>
                        </div>
                        <div className="text-[11px] text-[#9A9A9A] truncate">
                          Lowest ball first · 10 clubs
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-[14px] font-semibold text-[#111111] leading-snug">
                          Locked
                        </div>
                        <div className="text-[11px] text-[#F05A1A] font-medium truncate">
                          Clear 8-Ball W1 boss
                        </div>
                      </>
                    )}
                  </div>
                </button>
              </div>
            </Card>
          )}

          {/* Quick-Action Tiles (2x6 compact landscape grid) */}
          <div className="grid grid-cols-6 gap-1.5 shrink-0">
            {(
              [
                {
                  label: 'Play',
                  icon: Play,
                  onClick: () => navigate('mode_select'),
                },
                {
                  label: 'Tours',
                  icon: Map,
                  onClick: () => openTour('eightBall'),
                },
                {
                  label: 'Tournaments',
                  icon: Crown,
                  highlight: prog.tournaments.activeBracket?.status === 'active',
                  onClick: () => navigate('tournaments'),
                },
                {
                  label: 'Champs',
                  icon: Trophy,
                  onClick: () => navigate('championships'),
                },
                {
                  label: 'Challenges',
                  icon: Target,
                  onClick: () => navigate('challenges'),
                },
                {
                  label: 'Events',
                  icon: Calendar,
                  onClick: () => navigate('events'),
                },
                {
                  label: activeClub ? `[${activeClub.tag}] Club` : 'Clubs',
                  icon: Users,
                  onClick: () => navigate('clubs'),
                },
                {
                  label: 'Lucky Spin',
                  icon: Disc,
                  highlight: canFreeSpin || prog.inventory.spinTokens > 0,
                  onClick: () => navigate('lucky_spin'),
                },
                {
                  label: 'Inventory',
                  icon: Backpack,
                  onClick: () => navigate('inventory'),
                },
                {
                  label: 'Shop',
                  icon: ShoppingBag,
                  onClick: () => navigate('shop'),
                },
                {
                  label: 'Stats',
                  icon: BarChart3,
                  onClick: () => navigate('stats'),
                },
                {
                  label: 'Practice',
                  icon: Compass,
                  onClick: () => startPractice('eightBall'),
                },
              ] as Array<{
                label: string;
                icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
                highlight?: boolean;
                onClick: () => void;
              }>
            ).map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.label}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap();
                    tile.onClick();
                  }}
                  className={`press-feedback rounded-[14px] min-h-[46px] h-compact:min-h-[38px] px-1.5 py-1.5 flex flex-col items-center justify-center gap-0.5 shadow-soft cursor-pointer border ${
                    tile.highlight
                      ? 'bg-[#FFF1EA] border-[#F05A1A]/40'
                      : 'bg-white border-[#ECECEE]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      tile.highlight ? 'text-[#F05A1A]' : 'text-[#111111]'
                    }`}
                    strokeWidth={1.85}
                  />
                  <span
                    className={`text-[10.5px] font-medium whitespace-nowrap truncate max-w-full leading-tight ${
                      tile.highlight ? 'text-[#F05A1A] font-semibold' : 'text-[#111111]'
                    }`}
                  >
                    {tile.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column */}
        <div className="col-span-5 h-full min-h-0 flex flex-col gap-2.5 h-compact:gap-2 overflow-hidden">
          <Card padding="sm" className="shrink-0 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#FFF1EA] text-[#F05A1A] flex items-center justify-center shrink-0">
                  <Coins className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] text-[#8A8A8E] leading-none">Bankroll</div>
                  <div className="text-[18px] font-bold font-num text-[#111111] leading-tight mt-0.5">
                    {prog.coins}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {prog.inventory.coinBoostWinsRemaining > 0 && (
                  <Chip variant="accent" className="py-1.5 px-2.5">
                    <Zap className="w-3 h-3" strokeWidth={2} />
                    <span className="font-num">2x ({prog.inventory.coinBoostWinsRemaining})</span>
                  </Chip>
                )}

                <button
                  type="button"
                  onClick={handleDailyClick}
                  className={`press-feedback min-h-[38px] px-3 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                    canClaimDaily
                      ? 'bg-[#F05A1A] text-white'
                      : 'bg-[#F4F4F6] text-[#111111]'
                  }`}
                >
                  {canClaimDaily ? (
                    <>
                      <Gift className="w-3.5 h-3.5" strokeWidth={1.75} />
                      +{dailyLoginReward(prog.dailyStreak + 1)}
                    </>
                  ) : (
                    <>
                      <Bell className="w-3.5 h-3.5 text-[#8A8A8E]" strokeWidth={1.75} />
                      {prog.dailyStreak}d streak
                    </>
                  )}
                </button>
              </div>
            </div>

            {dailyNotice && (
              <div className="text-[12px] font-medium text-[#F05A1A] bg-[#FFF1EA] rounded-[10px] px-2.5 py-1.5">
                {dailyNotice}
              </div>
            )}
          </Card>

          <Card padding="none" className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-[#ECECEE] flex items-center justify-between shrink-0">
              <h2 className="text-[14px] font-semibold text-[#111111]">
                {recentMatches.length > 0 ? 'Recent matches' : 'Tour milestones'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  if (recentMatches.length > 0) navigate('stats');
                  else openTour('eightBall');
                }}
                className="text-[12px] text-[#8A8A8E] hover:text-[#111111] px-1 py-1 cursor-pointer"
              >
                See all
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-3 space-y-2.5">
              {recentMatches.length > 0
                ? recentMatches.slice(0, 6).map((m) => (
                    <div
                      key={m.id}
                      className="p-3 rounded-[16px] bg-[#F9F9FB] border border-[#ECECEE] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[#111111] truncate">
                            {m.title}
                          </div>
                          <div className="text-[11px] text-[#8A8A8E] font-num">
                            {m.shots} shots · {m.coins > 0 ? `+${m.coins} coins` : 'No coins'}
                          </div>
                        </div>
                        <Chip variant={m.won ? 'accent' : 'neutral'}>{m.subtitle}</Chip>
                      </div>
                      <Stepper
                        steps={[
                          { label: 'Break', status: 'done' },
                          { label: 'Rack', status: 'done' },
                          { label: m.won ? 'Won' : 'Ended', status: m.won ? 'done' : 'active' },
                        ]}
                      />
                    </div>
                  ))
                : (nineBallUnlocked ? nineMode : eightMode).worlds.slice(0, 6).map((w) => {
                    const activeTid: TourId = nineBallUnlocked ? 'nineBall' : 'eightBall';
                    const doneCount = prog.getWorldClearCount(activeTid, w.world);
                    const unlockStatus = prog.getWorldUnlockStatus(activeTid, w.world);
                    const worldDone = doneCount === 10;
                    const worldActive = !worldDone && unlockStatus.unlocked;
                    const badgeText = !unlockStatus.unlocked ? 'Locked' : `${doneCount}/10`;
                    return (
                      <button
                        key={`${activeTid}_${w.world}`}
                        type="button"
                        onClick={() => {
                          soundEngine.playUiTap();
                          openTour(activeTid);
                        }}
                        className="press-feedback w-full text-left p-3 rounded-[16px] bg-[#F9F9FB] border border-[#ECECEE] space-y-2 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-[#111111] truncate">
                              {activeTid === 'nineBall' ? '9-Ball' : '8-Ball'} W{w.world} · {w.name}
                            </div>
                            <div className="text-[11px] text-[#8A8A8E] truncate">
                              {w.subtitle}
                            </div>
                          </div>
                          <Chip variant={worldDone || worldActive ? 'accent' : 'neutral'}>
                            {badgeText}
                          </Chip>
                        </div>

                        <Stepper
                          steps={[
                            {
                              label: 'Open',
                              status: unlockStatus.unlocked ? 'done' : 'pending',
                            },
                            {
                              label: 'Mid',
                              status:
                                doneCount >= 5 ? 'done' : worldActive ? 'active' : 'pending',
                            },
                            {
                              label: 'Boss',
                              status: worldDone ? 'done' : doneCount >= 9 ? 'active' : 'pending',
                            },
                          ]}
                        />
                      </button>
                    );
                  })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
