import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { getTableSkin } from '../data/skins';
import { getWorldTableSkin } from '../data/worldTables';
import { getGameMode, getPoolMode } from '../modes';
import { generateChallenge } from '../modes/challenges';
import { getChampionshipById } from '../modes/championships';
import { getLiveEventById } from '../modes/events';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Button, Card, Chip, ProgressCard } from './components';

export const MatchLoadingScreen: React.FC = () => {
  const {
    playKind,
    poolVariant,
    tourId,
    activeStageId,
    activeChampionshipId,
    activeChallengeLevel,
    activeEventId,
    playerNames,
    navigate,
  } = useGameStore();
  const [progress, setProgress] = useState(0.15);

  const mode = playKind === 'tour' ? getGameMode(tourId) : getPoolMode(poolVariant);
  const stage = playKind === 'tour' && activeStageId ? mode.getStage(activeStageId) : undefined;
  const worldTable = stage ? getWorldTableSkin(stage.tableSkinId) : null;
  const championship =
    playKind === 'championship' && activeChampionshipId
      ? getChampionshipById(activeChampionshipId)
      : undefined;
  const challenge =
    playKind === 'challenge' ? generateChallenge(activeChallengeLevel) : undefined;
  const liveEvent =
    playKind === 'event' && activeEventId ? getLiveEventById(activeEventId) : undefined;
  const activeClub =
    playKind === 'club' ? useProgressionStore.getState().getActiveClub() : null;

  const matchLabel = stage
    ? `${mode.shortLabel} W${stage.world} · Stage ${stage.stageNumber}: ${stage.title}`
    : championship
    ? `${championship.name} · ${championship.gameType === 'nineBall' ? '9-Ball' : '8-Ball'}`
    : challenge
    ? `Level ${challenge.level} · ${challenge.title}`
    : liveEvent
    ? `${liveEvent.title} · ${liveEvent.cadenceLabel}`
    : activeClub
    ? `[${activeClub.tag}] ${activeClub.name} · Sparring`
    : playKind === 'practice'
    ? `Free ${mode.shortLabel} practice`
    : `${playerNames[0]} vs ${playerNames[1]}`;

  useEffect(() => {
    const start = performance.now();
    const duration = 750;
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setProgress(0.15 + p * 0.85);
      if (p < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        navigate('game');
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [navigate]);

  const step1Done = progress >= 0.35;
  const step2Done = progress >= 0.72;
  const step3Done = progress >= 0.96;

  const rows: {
    label: string;
    detail: string;
    status: 'Done' | 'Running' | 'Waiting';
  }[] = [
    {
      label: 'Rack & ball placement',
      detail: stage
        ? stage.title
        : challenge
        ? challenge.goalText
        : poolVariant === 'nineBall'
        ? 'Standard 9-ball diamond rack'
        : 'Standard 15-ball triangle',
      status: step1Done ? 'Done' : 'Running',
    },
    {
      label: '120Hz table physics',
      detail: 'Cushion restitution & spin calibration',
      status: step2Done ? 'Done' : step1Done ? 'Running' : 'Waiting',
    },
    {
      label: 'Cue & felt rendering',
      detail: championship
        ? `Championship table · ${championship.tableSkin.name}`
        : liveEvent
        ? `Event table · ${getTableSkin(liveEvent.tableSkinId).name}`
        : activeClub
        ? `Club table · ${getTableSkin(activeClub.tableSkinId).name}`
        : worldTable
        ? `World table · ${worldTable.name}`
        : 'Surface texture and pocket geometry',
      status: step3Done ? 'Done' : step2Done ? 'Running' : 'Waiting',
    },
  ];

  return (
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex items-center justify-center safe-area-landscape overflow-hidden">
      <div className="w-full max-w-3xl max-h-[calc(100dvh-20px)] overflow-y-auto custom-scroll grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4 items-stretch">
        <div className="sm:col-span-5 flex flex-col justify-center">
          <ProgressCard
            title="Preparing table"
            subtitle={
              progress < 0.9
                ? `About ${Math.max(1, Math.ceil((1 - progress) * 2))}s left · ${matchLabel}`
                : 'Ready to break'
            }
            progress={progress}
          />
        </div>

        <div className="sm:col-span-7 flex flex-col justify-center gap-3">
          <Card className="space-y-2.5">
            <h3 className="text-[15px] font-semibold text-[#111111]">Table checklist</h3>

            <div className="divide-y divide-[#ECECEE]">
              {rows.map((r) => (
                <div
                  key={r.label}
                  className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {r.status === 'Done' ? (
                      <CheckCircle2 className="w-5 h-5 text-[#111111] shrink-0" strokeWidth={1.75} />
                    ) : r.status === 'Running' ? (
                      <Loader2 className="w-5 h-5 text-[#F05A1A] animate-spin shrink-0" strokeWidth={1.75} />
                    ) : (
                      <Clock className="w-5 h-5 text-[#B5B5BA] shrink-0" strokeWidth={1.75} />
                    )}
                    <div className="min-w-0">
                      <div className="text-[14px] font-medium text-[#111111] truncate">{r.label}</div>
                      <div className="text-[12px] text-[#8A8A8E] truncate">{r.detail}</div>
                    </div>
                  </div>

                  <Chip variant={r.status === 'Running' ? 'accent' : 'neutral'}>
                    {r.status}
                  </Chip>
                </div>
              ))}
            </div>
          </Card>

          <div className="flex justify-end">
            <Button variant="secondary" onClick={() => navigate('game')} className="min-h-[44px]">
              Enter table now
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
