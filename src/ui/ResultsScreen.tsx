import React, { useState } from 'react';
import { ArrowRight, Award, Coins, Home, RotateCcw, Star, Trophy } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ACHIEVEMENTS } from '../data/achievements';
import { entryFee, isTierUnlocked } from '../economy/formulas';
import { getGameMode } from '../modes';
import { StageDef } from '../modes/types';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Button, Card, Chip, TopBar } from './components';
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

  if (!resultSummary) {
    return null;
  }

  const coinsBefore = Math.max(
    0,
    coinsAfter - resultSummary.coinsEarned + resultSummary.entryFeePaid
  );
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
  const canReplayVsBot =
    !isVsBot ||
    (isTierUnlocked(coinsAfter, resultSummary.botDifficulty) && coinsAfter >= replayFee);

  const handleExit = () => {
    soundEngine.playUiTap();
    if (resultSummary.isTour) openTour(resultSummary.tourId);
    else if (isChampionship) navigate('championships');
    else if (isTournament) navigate('tournaments');
    else if (isChallenge) navigate('challenges');
    else if (isEvent) navigate('events');
    else if (isClub) navigate('clubs');
    else navigate('menu');
  };

  const champPct =
    isChampionship && resultSummary.championshipStarsTarget
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(
              ((resultSummary.championshipStarsAfter ?? 0) /
                resultSummary.championshipStarsTarget) *
                100
            )
          )
        )
      : 0;

  return (
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex flex-col safe-area-landscape gap-2.5 overflow-hidden">
      <TopBar
        title={resultSummary.title}
        leftMode="back"
        onLeftClick={handleExit}
        rightContent={
          <Chip variant={resultSummary.won ? 'accent' : 'neutral'}>
            {resultSummary.won ? 'Victory' : 'Frame ended'}
          </Chip>
        }
      />

      <div className="flex-1 min-h-0 flex portrait:flex-col portrait:overflow-y-auto landscape:grid landscape:grid-cols-12 landscape:overflow-hidden gap-2.5 max-w-5xl w-full mx-auto custom-scroll">
        <div className="landscape:col-span-5 landscape:h-full portrait:shrink-0 min-h-0 flex flex-col justify-between gap-2.5 landscape:overflow-hidden">
          <Card className="landscape:flex-1 min-h-0 flex flex-col justify-between gap-2.5 landscape:overflow-hidden">
            <div className="landscape:flex-1 min-h-0 landscape:overflow-y-auto custom-scroll pr-0.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Chip variant={resultSummary.won ? 'accent' : 'neutral'}>
                  {isTournament
                    ? `${resultSummary.tournamentName ?? 'Tournament'} · ${
                        resultSummary.tournamentRoundLabel ?? 'Bracket'
                      }`
                    : isChampionship
                    ? resultSummary.championshipName ?? 'Championship'
                    : isChallenge
                    ? `Challenge Lv.${resultSummary.challengeLevel ?? 1}`
                    : isEvent
                    ? resultSummary.eventTitle ?? 'Live Event'
                    : isClub
                    ? resultSummary.clubName ?? 'Club Sparring'
                    : resultSummary.won
                    ? 'Complete'
                    : 'Frame ended'}
                </Chip>
                {(resultSummary.isTour || isChampionship) && (
                  <div className="flex items-center gap-1 shrink-0">
                    {[1, 2, 3].map((n) => (
                      <Star
                        key={n}
                        className={`w-4 h-4 ${
                          n <= resultSummary.stars
                            ? 'text-[#F05A1A] fill-[#F05A1A]'
                            : 'text-[#D9D9DD]'
                        }`}
                        strokeWidth={1.75}
                      />
                    ))}
                  </div>
                )}
              </div>

              <h2 className="text-[clamp(16px,2.8dvw,20px)] font-bold text-[#111111]">
                {resultSummary.title}
              </h2>
              <p className="text-[13px] text-[#8A8A8E] leading-snug">
                {resultSummary.subtitle}
              </p>

              {isChampionship && resultSummary.championshipStarsTarget !== undefined && (
                <div className="rounded-[14px] bg-[#F4F4F6] p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[#8A8A8E]">
                      {resultSummary.antiFarmCapped
                        ? 'Unlock bar complete · Coins only'
                        : `Championship stars (+${resultSummary.championshipStarsAdded ?? 0})`}
                    </span>
                    <span className="font-num font-semibold text-[#111111]">
                      {resultSummary.championshipStarsAfter ?? 0}/
                      {resultSummary.championshipStarsTarget}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#F05A1A] transition-all"
                      style={{ width: `${champPct}%` }}
                    />
                  </div>
                  {resultSummary.unlockedChampionshipName && (
                    <div className="text-[12px] font-semibold text-[#F05A1A] inline-flex items-center gap-1 pt-0.5">
                      <Trophy className="w-3.5 h-3.5" strokeWidth={2} />
                      Unlocked {resultSummary.unlockedChampionshipName}!
                    </div>
                  )}
                </div>
              )}

              {isEvent && resultSummary.eventPointsEarned !== undefined && (
                <div className="rounded-[14px] bg-[#FFF1EA] p-2.5 flex items-center justify-between text-[12px]">
                  <span className="font-medium text-[#111111]">
                    {resultSummary.eventWonCup ? 'Cup Champion!' : 'Event points'}
                  </span>
                  <span className="font-num font-bold text-[#F05A1A]">
                    +{resultSummary.eventPointsEarned} pts ({resultSummary.eventTotalPoints ?? 0} total)
                  </span>
                </div>
              )}

              {isClub && resultSummary.clubXpAdded !== undefined && resultSummary.clubXpAdded > 0 && (
                <div className="rounded-[14px] bg-[#FFF1EA] p-2.5 flex items-center justify-between text-[12px]">
                  <span className="font-medium text-[#111111]">Club Chest XP</span>
                  <span className="font-num font-bold text-[#F05A1A]">
                    +{resultSummary.clubXpAdded} XP
                  </span>
                </div>
              )}

              {isTournament && (
                <div className="rounded-[14px] bg-[#F4F4F6] p-2.5 flex items-center justify-between text-[12px]">
                  <span className="font-medium text-[#111111]">
                    {resultSummary.tournamentBracketStatus === 'champion'
                      ? 'Champion Crowned'
                      : resultSummary.tournamentBracketStatus === 'active'
                      ? 'Bracket Status'
                      : 'Eliminated'}
                  </span>
                  <span className="font-semibold text-[#F05A1A]">
                    {resultSummary.tournamentBracketStatus === 'champion'
                      ? 'Trophy Earned'
                      : resultSummary.tournamentBracketStatus === 'active'
                      ? 'Advanced'
                      : 'Out of Draw'}
                  </span>
                </div>
              )}
            </div>

            <div className="shrink-0 p-3 h-compact:p-2.5 rounded-[16px] bg-[#F4F4F6] flex items-center justify-between gap-2">
              <div>
                <div className="text-[12px] text-[#8A8A8E]">Before</div>
                <div className="text-[clamp(20px,3.2dvw,26px)] font-bold font-num text-[#111111] leading-tight">
                  {coinsBefore}
                </div>
              </div>

              <div className="w-8 h-8 rounded-full bg-[#FFF1EA] text-[#F05A1A] flex items-center justify-center shrink-0">
                <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </div>

              <div className="text-right">
                <div className="text-[12px] text-[#8A8A8E]">After</div>
                <div className="text-[clamp(20px,3.2dvw,26px)] font-bold font-num text-[#F05A1A] leading-tight">
                  {coinsAfter}
                </div>
              </div>
            </div>
          </Card>
        </div>

        <div className="landscape:col-span-7 landscape:h-full portrait:shrink-0 min-h-0 flex flex-col gap-2.5 landscape:overflow-hidden">
          <Card padding="none" className="landscape:flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#ECECEE] flex items-center justify-between shrink-0">
              <h2 className="text-[14px] font-semibold text-[#111111]">Coin breakdown</h2>
              <span
                className={`text-[13px] font-semibold font-num ${
                  netDelta >= 0 ? 'text-[#F05A1A]' : 'text-[#111111]'
                }`}
              >
                {netDelta >= 0 ? `+${netDelta}` : netDelta} net
              </span>
            </div>

            <div className="landscape:flex-1 min-h-0 landscape:overflow-y-auto custom-scroll divide-y divide-[#ECECEE]">
              <div className="px-4 py-2.5 flex items-center justify-between text-[13px]">
                <span className="text-[#8A8A8E]">Base reward</span>
                <span className="font-semibold font-num text-[#111111]">
                  +{resultSummary.baseCoins}
                </span>
              </div>

              {(resultSummary.bonusCoins > 0 || isVsBot) && (
                <div className="px-4 py-2.5 flex items-center justify-between text-[13px]">
                  <span className="text-[#8A8A8E]">
                    {resultSummary.isTour ? 'World completion bonus' : 'Shot bonuses'}
                  </span>
                  <span className="font-semibold font-num text-[#111111]">
                    +{resultSummary.bonusCoins}
                  </span>
                </div>
              )}

              {(resultSummary.prizeCoins > 0 || isVsBot) && (
                <div className="px-4 py-2.5 flex items-center justify-between text-[13px]">
                  <span className="text-[#8A8A8E]">Match prize</span>
                  <span className="font-semibold font-num text-[#F05A1A]">
                    +{resultSummary.prizeCoins}
                  </span>
                </div>
              )}

              {resultSummary.entryFeePaid > 0 && (
                <div className="px-4 py-2.5 flex items-center justify-between text-[13px]">
                  <span className="text-[#8A8A8E]">Entry fee</span>
                  <span className="font-semibold font-num text-[#111111]">
                    -{resultSummary.entryFeePaid}
                  </span>
                </div>
              )}

              {resultSummary.floorTopUpCoins > 0 && (
                <div className="px-4 py-2.5 flex items-center justify-between text-[13px]">
                  <span className="text-[#8A8A8E]">Daily floor protection</span>
                  <span className="font-semibold font-num text-[#F05A1A]">
                    +{resultSummary.floorTopUpCoins}
                  </span>
                </div>
              )}

              <div className="px-4 py-2.5 flex items-center justify-between text-[13px]">
                <span className="text-[#8A8A8E]">Total credited</span>
                <span className="font-semibold font-num text-[#F05A1A] inline-flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" strokeWidth={1.75} />+{resultSummary.coinsEarned}
                </span>
              </div>

              <div className="px-4 py-2.5 flex items-center justify-between text-[13px]">
                <span className="text-[#8A8A8E]">Shots taken</span>
                <span className="font-semibold font-num text-[#111111]">
                  {resultSummary.shotsTaken}
                </span>
              </div>

              {resultSummary.newlyUnlockedAchievements.map((id) => {
                const def = ACHIEVEMENTS.find((a) => a.id === id);
                return (
                  <div
                    key={id}
                    className="px-4 py-2.5 flex items-center justify-between gap-2 text-[13px]"
                  >
                    <span className="inline-flex items-center gap-2 text-[#111111] font-medium">
                      <Award className="w-4 h-4 text-[#F05A1A]" strokeWidth={1.75} />
                      {def?.title}
                    </span>
                    <Chip variant="accent">+{def?.rewardCoins ?? 0}</Chip>
                  </div>
                );
              })}
            </div>
          </Card>

          <div className="shrink-0 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5">
            <Button
              variant="secondary"
              icon={<Home className="w-4 h-4" strokeWidth={1.75} />}
              onClick={handleExit}
              className="min-h-[44px]"
            >
              {resultSummary.isTour
                ? 'Tours'
                : isTournament
                ? 'Bracket'
                : isChampionship
                ? 'Championships'
                : isChallenge
                ? 'Challenges'
                : isEvent
                ? 'Events'
                : isClub
                ? 'Clubs'
                : 'Home'}
            </Button>

            {isTournament ? (
              <Button
                variant="primary"
                icon={<Trophy className="w-4 h-4" strokeWidth={1.75} />}
                onClick={() => {
                  soundEngine.playUiTap();
                  navigate(
                    resultSummary.tournamentWonCup ? 'tournament_trophy' : 'tournaments'
                  );
                }}
                className="min-h-[44px]"
              >
                {resultSummary.tournamentWonCup
                  ? 'View Trophy'
                  : resultSummary.tournamentBracketStatus === 'active'
                  ? 'View Bracket'
                  : 'Tournaments'}
              </Button>
            ) : isChallenge && resultSummary.won && resultSummary.nextChallengeLevel ? (
              <Button
                variant="primary"
                icon={<ArrowRight className="w-4 h-4" strokeWidth={1.75} />}
                onClick={() => {
                  soundEngine.playUiTap();
                  startChallenge(resultSummary.nextChallengeLevel!);
                }}
                className="min-h-[44px]"
              >
                Next level ({resultSummary.nextChallengeLevel})
              </Button>
            ) : nextStage ? (
              <Button
                variant="primary"
                icon={<ArrowRight className="w-4 h-4" strokeWidth={1.75} />}
                onClick={() => {
                  soundEngine.playUiTap();
                  if (!prog.hasSeenRuleLevel(resultSummary.tourId, nextStage!.ruleSet.level)) {
                    setPendingRuleStage(nextStage);
                  } else {
                    startTourStage(resultSummary.tourId, nextStage!.id);
                  }
                }}
                className="min-h-[44px]"
              >
                Next stage
              </Button>
            ) : canReplayVsBot ? (
              <Button
                variant="primary"
                icon={<RotateCcw className="w-4 h-4" strokeWidth={1.75} />}
                onClick={() => {
                  soundEngine.playUiTap();
                  const started = restartCurrentMatch();
                  if (!started) navigate('mode_select');
                }}
                className="min-h-[44px]"
              >
                {isVsBot
                  ? `Replay · ${replayFee}`
                  : isChallenge
                  ? 'Retry level'
                  : 'Replay'}
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={() => {
                  soundEngine.playUiTap();
                  navigate('mode_select');
                }}
                className="min-h-[44px]"
              >
                Choose mode
              </Button>
            )}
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
