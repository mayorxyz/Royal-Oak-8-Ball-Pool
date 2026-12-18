import React, { useState } from 'react';
import { ArrowRight, Award, Home, RotateCcw, Star, Trophy } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ACHIEVEMENTS } from '../data/achievements';
import { entryFee, isTierUnlocked } from '../economy/formulas';
import { getGameMode } from '../modes';
import { StageDef } from '../modes/types';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { formatDollar, formatNumber } from '../utils/format';
import { Button, Chip, TopBar } from './components';
import { NewRuleModal } from './tours';

export const ResultsScreen: React.FC = () => {
  const { resultSummary, restartCurrentMatch, startTourStage, startChallenge, openTour, navigate } =
    useGameStore();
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
      if (prog.isStageUnlocked(resultSummary.tourId, candidate.id)) nextStage = candidate;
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
    !isVsBot || (isTierUnlocked(coinsAfter, resultSummary.botDifficulty) && coinsAfter >= replayFee);

  const handleExit = () => {
    soundEngine.playUiTap();
    if (resultSummary.isTour) openTour(resultSummary.tourId);
    else if (isChampionship) navigate('championships');
    else if (isTournament) navigate('tournaments');
    else if (isChallenge) navigate('challenges');
    else if (isEvent) navigate('events');
    else navigate('menu');
  };

  const exitLabel = resultSummary.isTour
    ? 'Tours'
    : isTournament
    ? 'Bracket'
    : isChampionship
    ? 'Champs'
    : isChallenge
    ? 'Challenges'
    : isEvent
    ? 'Events'
    : 'Home';

  const champPct =
    isChampionship && resultSummary.championshipStarsTarget
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(
              ((resultSummary.championshipStarsAfter ?? 0) / resultSummary.championshipStarsTarget) * 100
            )
          )
        )
      : 0;

  const payout: { label: string; value: string; green?: boolean }[] = [
    { label: 'Base reward', value: `+${formatDollar(resultSummary.baseCoins)}` },
  ];
  if (resultSummary.bonusCoins > 0 || isVsBot) {
    payout.push({
      label: resultSummary.isTour ? 'World bonus' : 'Shot bonuses',
      value: `+${formatDollar(resultSummary.bonusCoins)}`,
    });
  }
  if (resultSummary.prizeCoins > 0 || isVsBot) {
    payout.push({ label: 'Match prize', value: `+${formatDollar(resultSummary.prizeCoins)}`, green: true });
  }
  if (resultSummary.entryFeePaid > 0) {
    payout.push({ label: 'Entry fee', value: `-${formatDollar(resultSummary.entryFeePaid)}` });
  }
  if (resultSummary.floorTopUpCoins > 0) {
    payout.push({
      label: 'Floor protection',
      value: `+${formatDollar(resultSummary.floorTopUpCoins)}`,
      green: true,
    });
  }

  const unlocked = resultSummary.newlyUnlockedAchievements;
  const primaryClass = 'flex-[1.6] min-h-[44px]';

  return (
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex flex-col safe-area-landscape gap-1.5 overflow-hidden">
      <TopBar
        title="Match results"
        leftMode="back"
        onLeftClick={handleExit}
        rightContent={
          <Chip
            variant={resultSummary.won ? 'accent' : 'neutral'}
            className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1"
          >
            {resultSummary.won ? 'Victory' : 'Frame Ended'}
          </Chip>
        }
      />

      <div className="flex-1 min-h-0 max-w-5xl w-full mx-auto grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] grid-rows-[minmax(0,1fr)] gap-2">
        {/* LEFT: black hero card */}
        <section className="min-h-0 overflow-hidden rounded-[20px] bg-[#111111] text-white p-3 flex flex-col gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  resultSummary.won ? 'bg-[#F05A1A]' : 'bg-white/10'
                }`}
              >
                <Trophy className="w-4 h-4" />
              </span>
              {(resultSummary.isTour || isChampionship) && (
                <div className="flex gap-1">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-5 h-5 ${
                        n <= resultSummary.stars ? 'text-[#F05A1A] fill-[#F05A1A]' : 'text-white/25'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
            <h2 className="mt-1.5 text-[clamp(15px,2.4dvw,22px)] font-black leading-tight truncate">
              {resultSummary.title}
            </h2>
            <p className="text-[11px] text-white/55 line-clamp-2">{resultSummary.subtitle}</p>

            {isChampionship && resultSummary.championshipStarsTarget !== undefined && (
              <div className="mt-2">
                <div className="flex justify-between text-[10px] mb-1">
                  <span className="text-white/55">Championship</span>
                  <span className="font-num font-bold">
                    {formatNumber(resultSummary.championshipStarsAfter ?? 0)}/
                    {formatNumber(resultSummary.championshipStarsTarget)}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full bg-[#F05A1A]" style={{ width: `${champPct}%` }} />
                </div>
              </div>
            )}
            {isEvent && resultSummary.eventPointsEarned !== undefined && (
              <div className="mt-2 text-[11px] font-bold text-[#F05A1A]">
                +{formatNumber(resultSummary.eventPointsEarned)} event points
              </div>
            )}
            {isClub && (resultSummary.clubXpAdded ?? 0) > 0 && (
              <div className="mt-2 text-[11px] font-bold text-[#F05A1A]">
                +{formatNumber(resultSummary.clubXpAdded ?? 0)} club XP
              </div>
            )}
          </div>

          <div className="flex-1 min-h-0 flex flex-col justify-center items-center text-center rounded-[14px] bg-white/5 px-2">
            <div className="text-[10px] uppercase tracking-wider text-white/45">Net balance</div>
            <div className="max-w-full text-[clamp(24px,min(7dvw,14dvh),64px)] font-black font-num leading-none text-[#22C55E] truncate">
              {formatDollar(netDelta, { signed: true })}
            </div>
            <div className="mt-1.5 flex flex-wrap justify-center gap-x-3 text-[10px] font-num text-white/55">
              <span>Before {formatDollar(coinsBefore)}</span>
              <span>Now {formatDollar(coinsAfter)}</span>
            </div>
          </div>
        </section>

        {/* RIGHT: payout tiles, achievements, actions */}
        <section className="min-h-0 flex flex-col gap-1.5">
          <div className="flex-1 min-h-0 overflow-hidden rounded-[20px] bg-white dark:bg-[#141720] border border-[#ECECEE] dark:border-white/10 p-2 flex flex-col gap-1.5">
            <div className="flex-1 min-h-0 grid grid-cols-2 auto-rows-fr gap-1.5">
              {payout.map((row, i) => (
                <div
                  key={row.label}
                  className={`rounded-[12px] bg-[#F5F5F7] dark:bg-[#1C202C] border border-transparent dark:border-white/6 px-2.5 min-w-0 flex flex-col justify-center items-center ${
                    payout.length % 2 === 1 && i === payout.length - 1 ? 'col-span-2' : ''
                  }`}
                >
                  <div className="text-[clamp(10px,2.8dvh,13px)] leading-tight text-[#8A8A8E] dark:text-[#9CA3AF] max-w-full truncate">{row.label}</div>
                  <div
                    className={`text-[clamp(14px,5dvh,26px)] leading-tight font-num font-black max-w-full truncate ${
                      row.green ? 'text-[#16A34A] dark:text-[#4ADE80]' : 'text-[#111111] dark:text-[#F3F4F6]'
                    }`}
                  >
                    {row.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center shrink-0 rounded-[12px] bg-[#ECFDF3] dark:bg-emerald-500/15 border border-transparent dark:border-emerald-400/25 px-3 py-2">
              <span className="text-[12px] font-bold text-[#111111] dark:text-[#F3F4F6]">Total credited</span>
              <span className="text-[clamp(16px,5.5dvh,28px)] font-num font-black text-[#16A34A] dark:text-[#4ADE80]">
                +{formatDollar(resultSummary.coinsEarned)}
              </span>
            </div>

            {unlocked.length > 0 && (
              <div className="flex items-center gap-1.5 min-w-0">
                {unlocked.slice(0, 2).map((id) => {
                  const def = ACHIEVEMENTS.find((a) => a.id === id);
                  return (
                    <div
                      key={id}
                      className="flex-1 min-w-0 flex items-center gap-1 rounded-full bg-[#FFF6F1] dark:bg-[#F05A1A]/15 border border-[#F05A1A]/20 dark:border-[#F05A1A]/35 px-2 py-1 text-[10px] font-bold"
                    >
                      <Award className="w-3.5 h-3.5 shrink-0 text-[#F05A1A]" />
                      <span className="truncate text-[#111111] dark:text-[#F3F4F6]">{def?.title}</span>
                      <span className="ml-auto shrink-0 font-num text-[#16A34A] dark:text-[#4ADE80]">
                        +{formatDollar(def?.rewardCoins ?? 0)}
                      </span>
                    </div>
                  );
                })}
                {unlocked.length > 2 && (
                  <span className="shrink-0 text-[10px] font-bold text-[#8A8A8E] dark:text-[#9CA3AF]">+{unlocked.length - 2}</span>
                )}
              </div>
            )}
          </div>

          <div className="shrink-0 flex gap-2">
            <Button
              variant="secondary"
              icon={<Home className="w-4 h-4" />}
              onClick={handleExit}
              className="flex-1 min-h-[44px]"
            >
              {exitLabel}
            </Button>

            {isTournament ? (
              <Button
                variant="primary"
                icon={<Trophy className="w-4 h-4" />}
                onClick={() => {
                  soundEngine.playUiTap();
                  navigate(resultSummary.tournamentWonCup ? 'tournament_trophy' : 'tournaments');
                }}
                className={primaryClass}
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
                className={primaryClass}
              >
                Next Lv.{formatNumber(resultSummary.nextChallengeLevel)}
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
                className={primaryClass}
              >
                Next Stage
              </Button>
            ) : canReplayVsBot ? (
              <Button
                variant="primary"
                icon={<RotateCcw className="w-4 h-4" />}
                onClick={() => {
                  soundEngine.playUiTap();
                  if (!restartCurrentMatch()) navigate('mode_select');
                }}
                className={primaryClass}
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
                className={primaryClass}
              >
                Choose Mode
              </Button>
            )}
          </div>
        </section>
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