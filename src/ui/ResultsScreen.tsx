import React, { useState } from 'react';
import { ArrowRight, Award, Home, RotateCcw, Sparkles, Star, Trophy } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ACHIEVEMENTS } from '../data/achievements';
import { entryFee, isTierUnlocked } from '../economy/formulas';
import { getGameMode } from '../modes';
import { StageDef } from '../modes/types';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { formatDollar, formatNumber } from '../utils/format';
import { Button, Chip, CurrencyIcon, TopBar } from './components';
import { NewRuleModal } from './tours';

export const ResultsScreen: React.FC = () => {
  const {
    resultSummary,
    restartCurrentMatch,
    startTourStage,
    startChallenge,
    openTour,
    navigate,
  } = useGameStore();
  const coinsAfter = useProgressionStore((s) => s.coins);
  const prog = useProgressionStore();
  const [pendingRuleStage, setPendingRuleStage] = useState<StageDef | null>(null);

  if (!resultSummary) return null;

  const coinsBefore = Math.max(0, coinsAfter - resultSummary.coinsEarned + resultSummary.entryFeePaid);
  const netDelta = coinsAfter - coinsBefore;

  const tourMode = getGameMode(resultSummary.tourId);
  let nextStage: StageDef | null = null;
  if (resultSummary.isTour && resultSummary.won && resultSummary.stageId) {
    const idx = tourMode.stages.findIndex((s) => s.id === resultSummary.stageId);
    if (idx >= 0 && idx + 1 < tourMode.stages.length) {
      const candidate = tourMode.stages[idx + 1];
      if (prog.isStageUnlocked(resultSummary.tourId, candidate.id)) {
        nextStage = candidate;
      }
    }
  }

  const isVsBot = resultSummary.playKind === 'vs_bot';
  const isChampionship = resultSummary.playKind === 'championship';
  const isTournament = resultSummary.playKind === 'tournament';
  const isChallenge = resultSummary.playKind === 'challenge';
  const isEvent = resultSummary.playKind === 'event';
  const isClub = resultSummary.playKind === 'club';
  const replayFee = isVsBot ? entryFee(resultSummary.botDifficulty) : 0;
  const canReplayVsBot = !isVsBot || (isTierUnlocked(coinsAfter, resultSummary.botDifficulty) && coinsAfter >= replayFee);

  const handleExit = () => {
    soundEngine.playUiTap();
    if (resultSummary.isTour) openTour(resultSummary.tourId);
    else if (isChampionship) navigate('championships');
    else if (isTournament) navigate('tournaments');
    else if (isChallenge) navigate('challenges');
    else if (isEvent) navigate('events');
    else navigate('menu');
  };

  const champPct = isChampionship && resultSummary.championshipStarsTarget
    ? Math.max(0, Math.min(100, Math.round(((resultSummary.championshipStarsAfter ?? 0) / resultSummary.championshipStarsTarget) * 100)))
    : 0;

  return (
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex flex-col safe-area-landscape gap-1.5 overflow-hidden">
      <TopBar
        title={resultSummary.title}
        leftMode="back"
        onLeftClick={handleExit}
        rightContent={
          <Chip variant={resultSummary.won ? 'accent' : 'neutral'} className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1">
            {resultSummary.won ? 'Victory' : 'Frame Ended'}
          </Chip>
        }
      />

      {/* Consolidated Zero-Scroll Landscape Card */}
      <div className="flex-1 min-h-0 max-w-5xl w-full mx-auto overflow-hidden">
        <div className="h-full bg-white rounded-[18px] shadow-soft border border-[#ECECEE] flex flex-row overflow-hidden">
          {/* LEFT: Visual Summary & Economy */}
          <div className="w-[42%] bg-[#FAFAFA] border-r border-[#ECECEE] p-3 h-xs:p-2 flex flex-col justify-between gap-2 overflow-hidden">
            <div className="space-y-1.5 min-w-0">
              {(resultSummary.isTour || isChampionship) && (
                <div className="flex gap-1">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-4 h-4 sm:w-5 sm:h-5 ${n <= resultSummary.stars ? 'text-[#F05A1A] fill-[#F05A1A]' : 'text-[#D9D9DD]'}`}
                      strokeWidth={1.75}
                    />
                  ))}
                </div>
              )}

              <div className="min-w-0">
                <h2 className="text-[clamp(15px,2.3dvw,20px)] font-black text-[#111111] leading-tight truncate">
                  {resultSummary.title}
                </h2>
                <p className="text-[11px] sm:text-[12px] text-[#8A8A8E] mt-0.5 line-clamp-2">
                  {resultSummary.subtitle}
                </p>
              </div>

              {(isChampionship || isEvent || isClub || isTournament) && (
                <div className="rounded-[12px] bg-white border border-[#ECECEE] p-2 space-y-1 shadow-2xs">
                  {isChampionship && resultSummary.championshipStarsTarget !== undefined && (
                    <div>
                      <div className="flex justify-between text-[10px] sm:text-[11px] mb-1">
                        <span className="font-medium text-[#111111]">Championship</span>
                        <span className="font-num font-bold text-[#F05A1A]">
                          {formatNumber(resultSummary.championshipStarsAfter ?? 0)}/{formatNumber(resultSummary.championshipStarsTarget)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#F2F2F4] overflow-hidden">
                        <div className="h-full rounded-full bg-[#F05A1A]" style={{ width: `${champPct}%` }} />
                      </div>
                    </div>
                  )}
                  {isEvent && resultSummary.eventPointsEarned !== undefined && (
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#8A8A8E]">Event Points</span>
                      <span className="font-num font-bold text-[#F05A1A]">+{formatNumber(resultSummary.eventPointsEarned)}</span>
                    </div>
                  )}
                  {isClub && resultSummary.clubXpAdded !== undefined && resultSummary.clubXpAdded > 0 && (
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#8A8A8E]">Club XP</span>
                      <span className="font-num font-bold text-[#F05A1A]">+{formatNumber(resultSummary.clubXpAdded)}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Economy Delta Card */}
            <div className="bg-[#111111] text-white rounded-[14px] p-2.5 sm:p-3 shadow-md relative overflow-hidden shrink-0">
              <div className="absolute top-0 right-0 p-1.5 opacity-15 pointer-events-none">
                <CurrencyIcon tone="bright" className="w-12 h-12" strokeWidth={2.2} />
              </div>
              <div className="relative z-10">
                <div className="text-[10px] uppercase tracking-wider text-gray-400">Net Balance</div>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-[clamp(20px,3.2dvw,28px)] font-black font-num text-[#22C55E] leading-none">
                    {formatDollar(netDelta, { signed: true })}
                  </span>
                </div>
                <div className="mt-1.5 pt-1.5 border-t border-white/10 flex justify-between text-[10px] text-gray-400 font-num">
                  <span>Before: {formatDollar(coinsBefore)}</span>
                  <span>Now: {formatDollar(coinsAfter)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Breakdown, Achievements & Actions */}
          <div className="w-[58%] flex flex-col justify-between min-h-0 overflow-hidden">
            <div className="flex-1 min-h-0 p-3 h-xs:p-2 flex flex-col justify-between gap-2 overflow-hidden">
              {/* New Achievements (Compact Grid, No Scroll) */}
              {resultSummary.newlyUnlockedAchievements.length > 0 && (
                <div className="shrink-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#F05A1A]" />
                    <h3 className="text-[11px] font-bold uppercase tracking-wide text-[#111111]">
                      Unlocked ({resultSummary.newlyUnlockedAchievements.length})
                    </h3>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {resultSummary.newlyUnlockedAchievements.slice(0, 2).map((id) => {
                      const def = ACHIEVEMENTS.find((a) => a.id === id);
                      return (
                        <div key={id} className="px-2 py-1.5 rounded-[10px] bg-[#FFF6F1] border border-[#F05A1A]/20 flex items-center justify-between gap-1.5 min-w-0">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#111111] truncate">
                            <Award className="w-3.5 h-3.5 text-[#F05A1A] shrink-0" />
                            <span className="truncate">{def?.title}</span>
                          </span>
                          <span className="text-[10px] font-num font-bold text-[#16A34A] shrink-0">
                            +{formatDollar(def?.rewardCoins ?? 0)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Compact Reward Breakdown */}
              <div className="flex-1 min-h-0 flex flex-col justify-center overflow-hidden">
                <h3 className="text-[11px] font-bold uppercase tracking-wide text-[#111111] mb-1 shrink-0">
                  Payout Breakdown
                </h3>
                <div className="bg-[#F8F8F9] rounded-[12px] border border-[#ECECEE] divide-y divide-[#ECECEE] overflow-hidden text-[11px] sm:text-[12px]">
                  <div className="px-3 py-1.5 flex justify-between">
                    <span className="text-[#8A8A8E]">Base reward</span>
                    <span className="font-num font-semibold text-[#111111]">+{formatDollar(resultSummary.baseCoins)}</span>
                  </div>
                  {(resultSummary.bonusCoins > 0 || isVsBot) && (
                    <div className="px-3 py-1.5 flex justify-between">
                      <span className="text-[#8A8A8E]">{resultSummary.isTour ? 'World bonus' : 'Shot bonuses'}</span>
                      <span className="font-num font-semibold text-[#111111]">+{formatDollar(resultSummary.bonusCoins)}</span>
                    </div>
                  )}
                  {(resultSummary.prizeCoins > 0 || isVsBot) && (
                    <div className="px-3 py-1.5 flex justify-between">
                      <span className="text-[#8A8A8E]">Match prize</span>
                      <span className="font-num font-semibold text-[#16A34A]">+{formatDollar(resultSummary.prizeCoins)}</span>
                    </div>
                  )}
                  {resultSummary.entryFeePaid > 0 && (
                    <div className="px-3 py-1.5 flex justify-between">
                      <span className="text-[#8A8A8E]">Entry fee</span>
                      <span className="font-num font-semibold text-[#111111]">-{formatDollar(resultSummary.entryFeePaid)}</span>
                    </div>
                  )}
                  {resultSummary.floorTopUpCoins > 0 && (
                    <div className="px-3 py-1.5 flex justify-between">
                      <span className="text-[#8A8A8E]">Floor protection</span>
                      <span className="font-num font-semibold text-[#16A34A]">+{formatDollar(resultSummary.floorTopUpCoins)}</span>
                    </div>
                  )}
                  <div className="px-3 py-1.5 flex justify-between bg-white">
                    <span className="font-bold text-[#111111]">Total Credited</span>
                    <span className="font-num font-bold text-[#16A34A]">+{formatDollar(resultSummary.coinsEarned)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Footer */}
            <div className="shrink-0 px-3 py-2 border-t border-[#ECECEE] bg-white flex gap-2">
              <Button
                variant="secondary"
                icon={<Home className="w-4 h-4" />}
                onClick={handleExit}
                className="flex-1 min-h-[44px]"
              >
                {resultSummary.isTour ? 'Tours' : isTournament ? 'Bracket' : isChampionship ? 'Champs' : isChallenge ? 'Challenges' : isEvent ? 'Events' : 'Home'}
              </Button>

              {isTournament ? (
                <Button
                  variant="primary"
                  icon={<Trophy className="w-4 h-4" />}
                  onClick={() => {
                    soundEngine.playUiTap();
                    navigate(resultSummary.tournamentWonCup ? 'tournament_trophy' : 'tournaments');
                  }}
                  className="flex-[1.4] min-h-[44px]"
                >
                  {resultSummary.tournamentWonCup ? 'View Trophy' : 'View Bracket'}
                </Button>
              ) : isChallenge && resultSummary.won && resultSummary.nextChallengeLevel ? (
                <Button
                  variant="primary"
                  icon={<ArrowRight className="w-4 h-4" />}
                  onClick={() => {
                    soundEngine.playUiTap();
                    startChallenge(resultSummary.nextChallengeLevel!);
                  }}
                  className="flex-[1.4] min-h-[44px]"
                >
                  Next Lv.{resultSummary.nextChallengeLevel}
                </Button>
              ) : nextStage ? (
                <Button
                  variant="primary"
                  icon={<ArrowRight className="w-4 h-4" />}
                  onClick={() => {
                    soundEngine.playUiTap();
                    if (!prog.hasSeenRuleLevel(resultSummary.tourId, nextStage!.ruleSet.level)) {
                      setPendingRuleStage(nextStage);
                    } else {
                      startTourStage(resultSummary.tourId, nextStage!.id);
                    }
                  }}
                  className="flex-[1.4] min-h-[44px]"
                >
                  Next Stage
                </Button>
              ) : canReplayVsBot ? (
                <Button
                  variant="primary"
                  icon={<RotateCcw className="w-4 h-4" />}
                  onClick={() => {
                    soundEngine.playUiTap();
                    const started = restartCurrentMatch();
                    if (!started) navigate('mode_select');
                  }}
                  className="flex-[1.4] min-h-[44px]"
                >
                  {isVsBot ? `Replay · ${formatDollar(replayFee)}` : 'Replay'}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  onClick={() => {
                    soundEngine.playUiTap();
                    navigate('mode_select');
                  }}
                  className="flex-[1.4] min-h-[44px]"
                >
                  Choose Mode
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {pendingRuleStage && (
        <NewRuleModal
          open
          tourId={resultSummary.tourId}
          ruleSet={pendingRuleStage.ruleSet}
          shotTimeSec={pendingRuleStage.shotTimeSec}
          onCancel={() => setPendingRuleStage(null)}
          onDismissAndPlay={() => {
            const st = pendingRuleStage;
            setPendingRuleStage(null);
            prog.markRuleLevelSeen(resultSummary.tourId, st.ruleSet.level);
            startTourStage(resultSummary.tourId, st.id);
          }}
        />
      )}
    </div>
  );
};