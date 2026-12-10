import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Flame,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getBallSetSkin, getCueSkin, getTableSkin } from '../data/skins';
import {
  generateChallenge,
  getUnlockedChallengeTypes,
} from '../modes/challenges';
import { MODES_CONFIG } from '../modes/modesConfig';
import { renderPoolTable } from '../render/canvasRenderer';
import { getSafeDpr } from '../render/textures';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Button, Card, Chip, NavRail, TopBar } from './components';

export const ChallengesScreen: React.FC = () => {
  const { navigate, startChallenge } = useGameStore();
  const prog = useProgressionStore();
  const currentLevel = prog.challengeProgress.currentLevel;

  const [selectedLevel, setSelectedLevel] = useState<number>(currentLevel);

  useEffect(() => {
    setSelectedLevel(currentLevel);
  }, [currentLevel]);

  const challenge = useMemo(() => generateChallenge(selectedLevel), [selectedLevel]);
  const unlockedTypes = useMemo(
    () => getUnlockedChallengeTypes(selectedLevel),
    [selectedLevel]
  );

  const tableSkin = getTableSkin(prog.equippedTableId);
  const ballSkin = getBallSetSkin(prog.equippedBallSetId);
  const cueSkin = getCueSkin(prog.equippedCueId);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    const drawPreview = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = getSafeDpr();
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderPoolTable(ctx, rect.width, rect.height, {
        balls: challenge.balls,
        tableSkin,
        ballSkin,
        cueSkin,
        legalTargetIds: challenge.targetBallIds,
        forbiddenBallIds: challenge.forbiddenBallIds,
        challengeTargetZone: challenge.targetZone,
        isAiming: false,
        showCueAndGuide: false,
        aimAngle: 0,
        pullBackPower: 0,
        strikeAnimOffset: 0,
        spinX: 0,
        spinY: 0,
        maxGuideDistance: 0,
        deflectionLength: 0,
        isBreak: false,
        ballInHand: false,
        kitchenOnly: false,
        ballInHandValid: true,
        renderQuality: prog.settings.renderQuality,
        dpr,
      });
    };

    const observer = new ResizeObserver(drawPreview);
    observer.observe(canvas);
    drawPreview();
    return () => observer.disconnect();
  }, [challenge, tableSkin, ballSkin, cueSkin, prog.settings.renderQuality]);

  return (
    <div className="h-dvh w-screen bg-[#F2F2F4] flex safe-area-landscape gap-2 overflow-hidden">
      <NavRail activeTab="play" />

      <div className="flex-1 min-w-0 h-full flex flex-col gap-2 overflow-hidden">
        <TopBar
          title="Challenges"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('menu');
          }}
          rightContent={
            <div className="flex items-center gap-2">
              <Chip
                variant="neutral"
                className="py-1.5 px-2.5 rounded-full bg-white border border-[#ECECEE]"
              >
                <Flame className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[12px]">
                  Cleared {prog.challengeProgress.completedCount}
                </span>
              </Chip>
              <Chip
                variant="neutral"
                className="py-1.5 px-2.5 rounded-full bg-white border border-[#ECECEE]"
              >
                <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[12px]">{prog.coins}</span>
              </Chip>
            </div>
          }
        />

        <div className="flex-1 min-h-0 grid grid-cols-12 gap-2.5 overflow-hidden">
          {/* Left: Layout Preview + Level Selector */}
          <div className="col-span-7 h-full min-h-0 flex flex-col gap-2">
            <Card className="flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
              <div className="flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Chip variant="accent" className="font-num shrink-0">
                    Level {selectedLevel}
                  </Chip>
                  <span className="text-[13px] font-semibold text-[#111111] truncate">
                    {challenge.title}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={selectedLevel <= 1}
                    onClick={() => {
                      soundEngine.playUiTap();
                      setSelectedLevel((l) => Math.max(1, l - 1));
                    }}
                    aria-label="Previous level"
                    className="press-feedback w-11 h-11 rounded-full bg-[#F4F4F6] border border-[#ECECEE] flex items-center justify-center text-[#111111] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    disabled={selectedLevel >= currentLevel}
                    onClick={() => {
                      soundEngine.playUiTap();
                      setSelectedLevel((l) => Math.min(currentLevel, l + 1));
                    }}
                    aria-label="Next level"
                    className="press-feedback w-11 h-11 rounded-full bg-[#F4F4F6] border border-[#ECECEE] flex items-center justify-center text-[#111111] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" strokeWidth={2} />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 rounded-[14px] bg-[#F4F4F6] p-1.5 flex items-center justify-center overflow-hidden">
                <canvas ref={previewCanvasRef} className="w-full h-full block" />
              </div>

              <div className="flex items-center justify-between gap-2 text-[12px] text-[#8A8A8E] shrink-0">
                <span className="truncate">Deterministic rack · Identical on retry</span>
                <span className="shrink-0 font-num">
                  {unlockedTypes.length}/{MODES_CONFIG.challenges.typeOrder.length} types unlocked
                </span>
              </div>
            </Card>
          </div>

          {/* Right: Goal, Constraint, Reward & Start CTA */}
          <div className="col-span-5 h-full min-h-0 flex flex-col justify-between gap-2">
            <Card className="flex-1 min-h-0 flex flex-col justify-between gap-2.5 overflow-hidden">
              <div className="flex-1 min-h-0 overflow-y-auto custom-scroll space-y-2.5 pr-0.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-9 h-9 rounded-full bg-[#FFF1EA] text-[#F05A1A] flex items-center justify-center shrink-0">
                    <Target className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <Chip variant="accent" className="font-num">
                    +{challenge.rewardCoins} coins
                  </Chip>
                </div>

                <div className="space-y-1">
                  <div className="text-[12px] text-[#8A8A8E]">Level {selectedLevel} goal</div>
                  <h2 className="text-[clamp(15px,2.1dvw,18px)] font-bold text-[#111111] leading-snug">
                    {challenge.goalText}
                  </h2>
                </div>

                <div className="rounded-[14px] bg-[#F4F4F6] p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="text-[#8A8A8E]">Rules</span>
                    <span className="font-semibold text-[#111111] truncate">
                      {challenge.constraintText}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="text-[#8A8A8E]">Balls on table</span>
                    <span className="font-num font-semibold text-[#111111]">
                      {challenge.targetBallIds.length} target
                      {challenge.forbiddenBallIds.length > 0
                        ? ` · ${challenge.forbiddenBallIds.length} forbidden`
                        : ''}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="text-[#8A8A8E]">Retry cost</span>
                    <span className="font-semibold text-[#F05A1A] inline-flex items-center gap-1">
                      <RotateCcw className="w-3.5 h-3.5" strokeWidth={2} />
                      Free
                    </span>
                  </div>
                </div>
              </div>

              <Button
                variant="primary"
                fullWidth
                icon={<Play className="w-4 h-4" strokeWidth={1.75} />}
                onClick={() => {
                  soundEngine.playUiTap();
                  startChallenge(selectedLevel);
                }}
                className="min-h-[44px] shrink-0"
              >
                Start Level {selectedLevel}
              </Button>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};
