import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Clock,
  Coins,
  Disc,
  Gift,
  Play,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getTableSkin } from '../data/skins';
import {
  EventMilestone,
  getEffectiveEventBotName,
  getEffectiveEventTier,
  getLiveEvents,
} from '../modes/events';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Button, Card, Chip, NavRail, Stepper, TopBar } from './components';

function milestoneIcon(type: EventMilestone['rewardType']) {
  if (type === 'coins') return Coins;
  if (type === 'spin_token') return Disc;
  if (type === 'boost_2x') return Zap;
  return Gift;
}

export const EventsScreen: React.FC = () => {
  const { navigate, startEventMatch } = useGameStore();
  const prog = useProgressionStore();

  const events = useMemo(() => getLiveEvents(), []);
  const [selectedId, setSelectedId] = useState<string>(events[0]?.id ?? '');
  const [claimNotice, setClaimNotice] = useState<string | null>(null);

  const selectedEvent = events.find((e) => e.id === selectedId) ?? events[0];
  const evProg = prog.getEventProgress(selectedEvent.id);
  const effectiveTier = getEffectiveEventTier(selectedEvent, evProg.bracketRound);
  const opponentName = getEffectiveEventBotName(selectedEvent, evProg.bracketRound);
  const tableSkin = getTableSkin(selectedEvent.tableSkinId);

  const maxTargetPts =
    selectedEvent.milestones[selectedEvent.milestones.length - 1]?.pointsRequired ?? 400;
  const overallPct = Math.max(
    0,
    Math.min(100, Math.round((evProg.points / maxTargetPts) * 100))
  );

  const handleClaimMilestone = (milestone: EventMilestone) => {
    soundEngine.playUiTap();
    const res = prog.claimEventMilestone(selectedEvent.id, milestone.id);
    if (res) {
      soundEngine.playWin();
      setClaimNotice(`Claimed ${res.label}`);
      window.setTimeout(() => setClaimNotice(null), 2600);
    }
  };

  return (
    <div className="h-dvh w-screen bg-[#F2F2F4] flex safe-area-landscape gap-2 overflow-hidden">
      <NavRail activeTab="home" />

      <div className="flex-1 min-w-0 h-full flex flex-col gap-2 overflow-hidden">
        <TopBar
          title="Live events"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('menu');
          }}
          rightContent={
            <div className="flex items-center gap-2">
              <Chip variant="neutral" className="py-1.5 px-2.5 rounded-full bg-white border border-[#ECECEE]">
                <Trophy className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[12px]">
                  {prog.inventory.eventTrophies.length} trophies
                </span>
              </Chip>
              <Chip variant="neutral" className="py-1.5 px-2.5 rounded-full bg-white border border-[#ECECEE]">
                <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[12px]">{prog.coins}</span>
              </Chip>
            </div>
          }
        />

        <div className="flex-1 min-h-0 grid grid-cols-12 gap-2.5 overflow-hidden">
          {/* Left Column: Rotating Event List */}
          <div className="col-span-5 h-full min-h-0 flex flex-col gap-2 overflow-y-auto custom-scroll pr-0.5">
            {events.map((ev) => {
              const rec = prog.getEventProgress(ev.id);
              const active = ev.id === selectedEvent.id;
              const claimableCount = ev.milestones.filter(
                (m) => rec.points >= m.pointsRequired && !rec.claimedMilestoneIds.includes(m.id)
              ).length;
              const evTopPts = ev.milestones[ev.milestones.length - 1]?.pointsRequired ?? 400;
              const evPct = Math.min(100, Math.round((rec.points / evTopPts) * 100));
              const evTable = getTableSkin(ev.tableSkinId);

              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap();
                    setSelectedId(ev.id);
                  }}
                  className={`press-feedback w-full text-left rounded-[18px] p-3 h-compact:p-2.5 border transition-colors cursor-pointer space-y-2 shrink-0 ${
                    active
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-white text-[#111111] border-[#ECECEE] shadow-soft'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[12px] font-semibold ${
                        active
                          ? 'bg-[#F05A1A] text-white'
                          : 'bg-[#F4F4F6] text-[#111111]'
                      }`}
                    >
                      {ev.cadenceLabel}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {claimableCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FFF1EA] text-[#F05A1A] text-[12px] font-semibold">
                          {claimableCount} ready
                        </span>
                      )}
                      <span
                        className={`text-[12px] font-num inline-flex items-center gap-1 ${
                          active ? 'text-white/75' : 'text-[#8A8A8E]'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                        {ev.endsInLabel}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="text-[14px] font-semibold leading-snug truncate">
                      {ev.title}
                    </div>
                    <div
                      className={`text-[12px] truncate mt-0.5 ${
                        active ? 'text-white/75' : 'text-[#8A8A8E]'
                      }`}
                    >
                      {ev.poolVariant === 'nineBall' ? '9-Ball' : '8-Ball'} · {evTable.name} ·{' '}
                      {ev.winCoinMultiplier}x coins
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[12px] font-num">
                      <span className={active ? 'text-white/75' : 'text-[#8A8A8E]'}>
                        {rec.wins} wins · {ev.bracketRounds > 1 ? `Round ${rec.bracketRound}/${ev.bracketRounds}` : `${rec.matchesPlayed} played`}
                      </span>
                      <span className="font-semibold">
                        {rec.points}/{evTopPts} pts
                      </span>
                    </div>
                    <div
                      className={`h-1.5 w-full rounded-full overflow-hidden ${
                        active ? 'bg-white/15' : 'bg-[#F2F2F4]'
                      }`}
                    >
                      <div
                        className="h-full rounded-full bg-[#F05A1A] transition-all"
                        style={{ width: `${evPct}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Column: Scrollable Hero + Milestones above Pinned Play CTA */}
          <div className="col-span-7 h-full min-h-0 flex flex-col gap-2 overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto custom-scroll space-y-2 pr-0.5">
              {/* Event Hero Card */}
              <div className="rounded-[20px] bg-[#111111] text-white p-3.5 h-compact:p-3 space-y-2 shrink-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F05A1A] text-white text-[12px] font-semibold">
                        {selectedEvent.cadenceLabel}
                      </span>
                      <span className="text-[12px] text-white/75 font-num">
                        {selectedEvent.poolVariant === 'nineBall' ? '9-Ball' : '8-Ball'} ·{' '}
                        {selectedEvent.shotTimeSec}s clock · {selectedEvent.endsInLabel}
                      </span>
                    </div>
                    <h2 className="text-[clamp(15px,2.2dvw,18px)] font-bold tracking-tight mt-1 truncate">
                      {selectedEvent.title}
                    </h2>
                    <p className="text-[12px] text-white/75 truncate mt-0.5">
                      {selectedEvent.subtitle}
                    </p>
                  </div>

                  <div
                    className="px-2.5 py-1.5 rounded-[14px] bg-white/10 border border-white/10 flex items-center gap-2 shrink-0"
                    title={tableSkin.name}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                      style={{ backgroundColor: tableSkin.feltPrimary }}
                    />
                    <div className="text-left">
                      <div className="text-[12px] font-semibold text-white leading-tight max-w-[110px] truncate">
                        {tableSkin.name}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-white/10 text-[12px]">
                  <span className="text-white/80 truncate">
                    Next opponent: <strong className="text-white">{opponentName}</strong> ({effectiveTier})
                  </span>
                  <span className="inline-flex items-center gap-1 text-white/85 shrink-0">
                    <Award
                      className={`w-3.5 h-3.5 ${
                        evProg.trophyEarned ? 'text-[#F05A1A]' : 'text-white/50'
                      }`}
                      strokeWidth={1.75}
                    />
                    {evProg.trophyEarned ? `Won: ${selectedEvent.trophyName}` : selectedEvent.trophyName}
                  </span>
                </div>

                {selectedEvent.bracketRounds > 1 && (
                  <div className="bg-white/6 rounded-[14px] px-3 py-2">
                    <Stepper
                      steps={[
                        {
                          label: 'Quarterfinal',
                          status:
                            evProg.bracketRound > 1
                              ? 'done'
                              : evProg.bracketRound === 1
                              ? 'active'
                              : 'pending',
                        },
                        {
                          label: 'Semifinal',
                          status:
                            evProg.bracketRound > 2
                              ? 'done'
                              : evProg.bracketRound === 2
                              ? 'active'
                              : 'pending',
                        },
                        {
                          label: 'Final',
                          status: evProg.bracketRound === 3 ? 'active' : 'pending',
                        },
                      ]}
                    />
                  </div>
                )}
              </div>

              {/* Milestones Card */}
              <Card padding="sm" className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <div className="min-w-0">
                    <h3 className="text-[14px] font-semibold text-[#111111] leading-none">
                      Milestone rewards
                    </h3>
                    <p className="text-[12px] text-[#8A8A8E] mt-1 leading-snug truncate">
                      {selectedEvent.rulesNote}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {claimNotice && (
                      <span className="px-2.5 py-1 rounded-full bg-[#FFF1EA] text-[#F05A1A] text-[12px] font-semibold">
                        {claimNotice}
                      </span>
                    )}
                    <Chip variant="accent" className="font-num">
                      {evProg.points}/{maxTargetPts} pts
                    </Chip>
                  </div>
                </div>

                <div className="h-1.5 w-full rounded-full bg-[#F2F2F4] overflow-hidden shrink-0">
                  <div
                    className="h-full rounded-full bg-[#F05A1A] transition-all"
                    style={{ width: `${overallPct}%` }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {selectedEvent.milestones.map((ms) => {
                    const Icon = milestoneIcon(ms.rewardType);
                    const reached = evProg.points >= ms.pointsRequired;
                    const claimed = evProg.claimedMilestoneIds.includes(ms.id);

                    return (
                      <div
                        key={ms.id}
                        className={`rounded-[16px] p-2.5 border flex flex-col justify-between gap-2 ${
                          claimed
                            ? 'bg-[#F9F9FB] border-[#ECECEE]'
                            : reached
                            ? 'bg-[#FFF1EA]/65 border-[#F05A1A]/35'
                            : 'bg-white border-[#ECECEE]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                              claimed
                                ? 'bg-[#ECECEE] text-[#8A8A8E]'
                                : reached
                                ? 'bg-[#F05A1A] text-white'
                                : 'bg-[#F4F4F6] text-[#111111]'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </div>
                          <span className="text-[12px] font-num font-semibold text-[#8A8A8E]">
                            {ms.pointsRequired} pts
                          </span>
                        </div>

                        <div>
                          <div className="text-[12px] font-semibold text-[#111111] truncate">
                            {ms.label}
                          </div>
                          <div className="text-[12px] text-[#8A8A8E]">
                            {claimed
                              ? 'Collected'
                              : reached
                              ? 'Ready to claim'
                              : `${Math.max(0, ms.pointsRequired - evProg.points)} pts left`}
                          </div>
                        </div>

                        {claimed ? (
                          <div className="min-h-[38px] px-2.5 rounded-full bg-[#ECECEE] text-[#8A8A8E] text-[12px] font-semibold inline-flex items-center justify-center gap-1">
                            <Check className="w-3.5 h-3.5" strokeWidth={2} />
                            Claimed
                          </div>
                        ) : reached ? (
                          <button
                            type="button"
                            onClick={() => handleClaimMilestone(ms)}
                            className="press-feedback hit-expand min-h-[38px] px-2.5 rounded-full bg-[#F05A1A] text-white text-[12px] font-semibold cursor-pointer"
                          >
                            Claim
                          </button>
                        ) : (
                          <div className="min-h-[38px] px-2.5 rounded-full bg-[#F4F4F6] text-[#8A8A8E] text-[12px] font-medium inline-flex items-center justify-center">
                            Locked
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>

            {/* Bottom-right Play CTA */}
            <div className="shrink-0 flex items-center justify-between gap-2.5 pt-0.5">
              <div className="text-[12px] text-[#8A8A8E] flex items-center gap-1.5 truncate">
                <Sparkles className="w-3.5 h-3.5 text-[#F05A1A] shrink-0" strokeWidth={1.75} />
                <span className="truncate">
                  Win earns +{selectedEvent.winPoints} pts (+{selectedEvent.cleanBonusPoints} clean) &{' '}
                  {selectedEvent.winCoinMultiplier}x coins
                </span>
              </div>

              <Button
                variant="primary"
                icon={<Play className="w-4 h-4 fill-white" strokeWidth={1.75} />}
                onClick={() => {
                  soundEngine.playUiTap();
                  startEventMatch(selectedEvent.id);
                }}
                className="min-h-[44px] shrink-0"
              >
                Play event match
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
