import React, { useState } from 'react';
import { ArrowRight, Award, Coins, Home, RotateCcw, Sparkles, Star, Trophy } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ACHIEVEMENTS } from '../data/achievements';
import { entryFee, isTierUnlocked } from '../economy/formulas';
import { getGameMode } from '../modes';
import { StageDef } from '../modes/types';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Button, Chip, TopBar } from './components';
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
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex flex-col safe-area-landscape gap-2 overflow-hidden p-2">
      <TopBar
        title={resultSummary.title}
        leftMode="back"
        onLeftClick={handleExit}
        rightContent={
          <Chip variant={resultSummary.won ? 'accent' : 'neutral'} className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
            {resultSummary.won ? 'Victory' : 'Frame Ended'}
          </Chip>
        }
      />

      {/* SINGLE CONSOLIDATED CARD */}
      <div className="flex-1 min-h-0 max-w-6xl w-full mx-auto">
        <div className="h-full bg-white rounded-2xl shadow-xl border border-[#ECECEE] flex flex-col landscape:flex-row overflow-hidden">
          
          {/* LEFT: Visual Summary & Economy */}
          <div className="landscape:w-2/5 portrait:w-full bg-[#FAFAFA] border-b landscape:border-b-0 landscape:border-r border-[#ECECEE] p-4 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                {(resultSummary.isTour || isChampionship) && (
                  <div className="flex gap-1">
                    {[1, 2, 3].map((n) => (
                      <Star key={n} className={`w-5 h-5 ${n <= resultSummary.stars ? 'text-[#F05A1A] fill-[#F05A1A]' : 'text-[#D9D9DD]'}`} strokeWidth={1.75} />
                    ))}
                  </div>
                )}
              </div>
              
              <div>
                <h2 className="text-xl font-black text-[#111111] leading-tight">{resultSummary.title}</h2>
                <p className="text-sm text-[#8A8A8E] mt-1">{resultSummary.subtitle}</p>
              </div>

              {/* Mode Specific Status */}
              {(isChampionship || isEvent || isClub || isTournament) && (
                <div className="rounded-xl bg-white border border-[#ECECEE] p-3 space-y-2 shadow-sm">
                  {isChampionship && resultSummary.championshipStarsTarget !== undefined && (
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="font-medium text-[#111111]">Championship Progress</span>
                        <span className="font-num font-bold text-[#F05A1A]">{resultSummary.championshipStarsAfter}/{resultSummary.championshipStarsTarget}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#F2F2F4] overflow-hidden">
                        <div className="h-full rounded-full bg-[#F05A1A]" style={{ width: `${champPct}%` }} />
                      </div>
                    </div>
                  )}
                  {isEvent && resultSummary.eventPointsEarned !== undefined && (
                    <div className="flex justify-between text-xs">
                      <span className="text-[#8A8A8E]">Event Points</span>
                      <span className="font-bold text-[#F05A1A]">+{resultSummary.eventPointsEarned}</span>
                    </div>
                  )}
                  {isClub && resultSummary.clubXpAdded !== undefined && resultSummary.clubXpAdded > 0 && (
                    <div className="flex justify-between text-xs">
                      <span className="text-[#8A8A8E]">Club XP Earned</span>
                      <span className="font-bold text-[#F05A1A]">+{resultSummary.clubXpAdded}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Big Economy Delta */}
            <div className="bg-[#111111] text-white rounded-xl p-4 shadow-lg relative overflow-hidden">
              <div className="absolute top-0 right-0 p-2 opacity-10">
                <Coins className="w-16 h-16" />
              </div>
              <div className="relative z-10">
                <div className="text-[10px] uppercase tracking-widest text-gray-400 mb-2">Net Balance Change</div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black font-num text-[#F05A1A]">
                    {netDelta >= 0 ? '+' : ''}{netDelta}
                  </span>
                  <span className="text-xs text-gray-400">coins</span>
                </div>
                <div className="mt-2 pt-2 border-t border-white/10 flex justify-between text-[11px] text-gray-400">
                  <span>Start: {coinsBefore}</span>
                  <span>End: {coinsAfter}</span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Breakdown, Achievements & Actions */}
          <div className="landscape:w-3/5 portrait:w-full flex flex-col min-h-0">
            
            {/* Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto custom-scroll p-4 space-y-6">
              
              {/* Achievement Carousel */}
              {resultSummary.newlyUnlockedAchievements.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="w-4 h-4 text-[#F05A1A]" />
                    <h3 className="text-sm font-bold uppercase tracking-wide text-[#111111]">New Achievements</h3>
                  </div>
                  <div className="flex gap-3 overflow-x-auto pb-2 custom-scroll">
                    {resultSummary.newlyUnlockedAchievements.map((id) => {
                      const def = ACHIEVEMENTS.find((a) => a.id === id);
                      return (
                        <div key={id} className="min-w-[160px] p-3 rounded-lg bg-gradient-to-br from-[#FFF1EA] to-white border border-[#F05A1A]/20 flex flex-col gap-2">
                          <div className="flex justify-between items-start">
                            <Award className="w-5 h-5 text-[#F05A1A]" />
                            <span className="text-[10px] font-bold bg-[#F05A1A] text-white px-1.5 py-0.5 rounded">
                              +{def?.rewardCoins}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-[#111111] line-clamp-2">{def?.title}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Detailed Breakdown */}
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-[#111111] mb-3">Coin Breakdown</h3>
                <div className="bg-[#F8F8F9] rounded-xl divide-y divide-[#ECECEE]">
                  <div className="px-4 py-2.5 flex justify-between text-xs">
                    <span className="text-[#8A8A8E]">Base reward</span>
                    <span className="font-num font-semibold text-[#111111]">+{resultSummary.baseCoins}</span>
                  </div>
                  {(resultSummary.bonusCoins > 0 || isVsBot) && (
                    <div className="px-4 py-2.5 flex justify-between text-xs">
                      <span className="text-[#8A8A8E]">{resultSummary.isTour ? 'World bonus' : 'Shot bonuses'}</span>
                      <span className="font-num font-semibold text-[#111111]">+{resultSummary.bonusCoins}</span>
                    </div>
                  )}
                  {(resultSummary.prizeCoins > 0 || isVsBot) && (
                    <div className="px-4 py-2.5 flex justify-between text-xs">
                      <span className="text-[#8A8A8E]">Match prize</span>
                      <span className="font-num font-semibold text-[#F05A1A]">+{resultSummary.prizeCoins}</span>
                    </div>
                  )}
                  {resultSummary.entryFeePaid > 0 && (
                    <div className="px-4 py-2.5 flex justify-between text-xs">
                      <span className="text-[#8A8A8E]">Entry fee</span>
                      <span className="font-num font-semibold text-[#111111]">-{resultSummary.entryFeePaid}</span>
                    </div>
                  )}
                  {resultSummary.floorTopUpCoins > 0 && (
                    <div className="px-4 py-2.5 flex justify-between text-xs">
                      <span className="text-[#8A8A8E]">Floor protection</span>
                      <span className="font-num font-semibold text-[#F05A1A]">+{resultSummary.floorTopUpCoins}</span>
                    </div>
                  )}
                  <div className="px-4 py-2.5 flex justify-between text-xs bg-white rounded-b-xl">
                    <span className="font-bold text-[#111111]">Total Credited</span>
                    <span className="font-num font-bold text-[#F05A1A]">+{resultSummary.coinsEarned}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Action Footer */}
            <div className="shrink-0 p-4 border-t border-[#ECECEE] bg-white flex flex-wrap sm:flex-nowrap gap-3">
              <Button
                variant="secondary"
                icon={<Home className="w-4 h-4" />}
                onClick={handleExit}
                className="flex-1 min-h-[48px] text-sm font-semibold"
              >
                {resultSummary.isTour ? 'Tours' : isTournament ? 'Bracket' : isChampionship ? 'Championships' : isChallenge ? 'Challenges' : isEvent ? 'Events' : 'Home'}
              </Button>

              {isTournament ? (
                <Button
                  variant="primary"
                  icon={<Trophy className="w-4 h-4" />}
                  onClick={() => {
                    soundEngine.playUiTap();
                    navigate(resultSummary.tournamentWonCup ? 'tournament_trophy' : 'tournaments');
                  }}
                  className="flex-[1.5] min-h-[48px] text-sm font-semibold"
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
                  className="flex-[1.5] min-h-[48px] text-sm font-semibold"
                >
                  Next Level ({resultSummary.nextChallengeLevel})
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
                  className="flex-[1.5] min-h-[48px] text-sm font-semibold"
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
                  className="flex-[1.5] min-h-[48px] text-sm font-semibold"
                >
                  {isVsBot ? `Replay · ${replayFee}` : 'Replay Match'}
                </Button>
              ) : (
                <Button
                  variant="primary"
                  onClick={() => {
                    soundEngine.playUiTap();
                    navigate('mode_select');
                  }}
                  className="flex-[1.5] min-h-[48px] text-sm font-semibold"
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