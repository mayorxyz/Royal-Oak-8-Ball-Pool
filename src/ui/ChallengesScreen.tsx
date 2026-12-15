import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Flame,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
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
import { Chip, NavRail } from './components';

export const ChallengesScreen: React.FC = () => {
  const { navigate, startChallenge } = useGameStore();
  const prog = useProgressionStore();
  const currentLevel = Math.max(1, prog.challengeProgress.currentLevel);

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

  const stepLevel = (delta: number) => {
    const next = Math.max(1, Math.min(currentLevel, selectedLevel + delta));
    if (next === selectedLevel) return;
    soundEngine.playUiTap();
    setSelectedLevel(next);
  };

  return (
    <div className="h-dvh w-dvw bg-[#EFEFF2] text-[#111111] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-1.5 sm:gap-2 overflow-hidden">
      <NavRail activeTab="play" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
        {/* Top HUD Bar */}
        <header className="flex items-center justify-between gap-2 px-1 pt-0.5 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              aria-label="Back to menu"
              onClick={() => {
                soundEngine.playUiTap();
                navigate('menu');
              }}
              className="press-feedback hit-expand w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white hover:bg-[#F7F7F9] border border-[#E2E2E7] text-[#111111] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={2.2} />
            </button>
            <div className="min-w-0">
              <h1 className="text-[clamp(15px,2.1dvw,19px)] font-black tracking-tight uppercase text-[#111111] leading-none truncate">
                Trick Shots
              </h1>
              <p className="hidden md:block text-[11px] text-[#6E6E74] mt-0.5 leading-none truncate">
                Precision angles, banks &amp; deterministic racks
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Chip
              variant="neutral"
              className="py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white border border-[#E2E2E7] text-[#111111]"
            >
              <Flame className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={2} />
              <span className="font-num font-bold text-[11px] sm:text-[12px]">
                {prog.challengeProgress.completedCount}
              </span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-full bg-white border border-[#E2E2E7] text-[#111111]"
            >
              <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={2} />
              <span className="font-num font-bold text-[11px] sm:text-[12px]">{prog.coins}</span>
            </Chip>
          </div>
        </header>

        {/* Main Split Workspace */}
        <div className="flex-1 min-h-0 flex portrait:flex-col portrait:overflow-y-auto landscape:grid landscape:grid-cols-12 landscape:overflow-hidden gap-2 custom-scroll">
          {/* Table Stage */}
          <div className="landscape:col-span-7 landscape:h-full portrait:shrink-0 min-h-0 flex flex-col gap-1.5 landscape:overflow-hidden">
            <div className="landscape:flex-1 min-h-0 rounded-[20px] bg-white border border-[#E2E2E7] p-2 sm:p-2.5 flex flex-col justify-between gap-1.5 overflow-hidden">
              {/* Level Switcher Strip */}
              <div className="flex items-center justify-between gap-2 shrink-0">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#F3F3F6] border border-[#E4E4EA] p-1">
                  <button
                    type="button"
                    aria-label="Previous challenge level"
                    disabled={selectedLevel <= 1}
                    onClick={() => stepLevel(-1)}
                    className="hit-expand w-8 h-8 rounded-full bg-white border border-[#E4E4EA] text-[#111111] flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-default"
                  >
                    <ChevronLeft className="w-4 h-4" strokeWidth={2.4} />
                  </button>
                  <span className="px-2 text-[12px] font-num font-extrabold text-[#111111]">
                    LVL {selectedLevel}
                    <span className="text-[#78787E] font-semibold"> / {currentLevel}</span>
                  </span>
                  <button
                    type="button"
                    aria-label="Next challenge level"
                    disabled={selectedLevel >= currentLevel}
                    onClick={() => stepLevel(1)}
                    className="hit-expand w-8 h-8 rounded-full bg-white border border-[#E4E4EA] text-[#111111] flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-default"
                  >
                    <ChevronRight className="w-4 h-4" strokeWidth={2.4} />
                  </button>
                </div>

                {selectedLevel !== currentLevel && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap();
                      setSelectedLevel(currentLevel);
                    }}
                    className="hit-expand px-2.5 py-1 rounded-full bg-[#FFF1EA] border border-[#F05A1A]/30 text-[#F05A1A] text-[12px] font-bold cursor-pointer"
                  >
                    Latest ({currentLevel})
                  </button>
                )}
              </div>

              {/* Live Pool Table Rack */}
              <div className="flex-1 portrait:w-full portrait:aspect-[1.82/1] portrait:min-h-[184px] min-h-[144px] rounded-[15px] bg-[#14472E] border-2 border-[#5B3419] p-1 flex items-center justify-center overflow-hidden">
                <canvas ref={previewCanvasRef} className="w-full h-full block rounded-[11px]" />
              </div>

              {/* Compact Rack Metadata */}
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#6E6E74] shrink-0 px-0.5">
                <span className="inline-flex items-center gap-1 truncate font-medium">
                  <Sparkles className="w-3.5 h-3.5 text-[#F05A1A] shrink-0" />
                  Fixed rack · Same layout on retry
                </span>
                <span className="shrink-0 font-num font-bold text-[#111111]">
                  {unlockedTypes.length}/{MODES_CONFIG.challenges.typeOrder.length} shot types
                </span>
              </div>
            </div>
          </div>

          {/* Shot Brief & Launch */}
          <aside className="landscape:col-span-5 landscape:h-full portrait:shrink-0 portrait:w-full min-h-0 rounded-[20px] bg-white border border-[#E2E2E7] p-3 sm:p-3.5 flex flex-col justify-between gap-2 landscape:overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto custom-scroll space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#111111] text-white text-[11px] font-num font-bold uppercase tracking-wide">
                  <Target className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={2.2} />
                  Shot #{selectedLevel}
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#FFF1EA] border border-[#F05A1A]/30 text-[#F05A1A] text-[11px] font-extrabold font-num inline-flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" strokeWidth={2.1} />+{challenge.rewardCoins}
                </span>
              </div>

              <h2 className="text-[clamp(15px,2dvw,18px)] font-extrabold text-[#111111] leading-snug">
                {challenge.goalText}
              </h2>

              <div className="rounded-[14px] bg-[#F5F5F7] border border-[#E6E6EB] p-2.5 space-y-1.5 text-[12px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6E6E74] inline-flex items-center gap-1.5 shrink-0">
                    <Shield className="w-3.5 h-3.5 text-[#4A4A52]" strokeWidth={2} />
                    Condition
                  </span>
                  <span className="font-bold text-[#111111] text-right truncate">
                    {challenge.constraintText}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6E6E74]">Balls</span>
                  <span className="font-num font-bold text-[#111111] text-right">
                    {challenge.targetBallIds.length} target
                    {challenge.forbiddenBallIds.length > 0
                      ? ` · ${challenge.forbiddenBallIds.length} hazard`
                      : ''}
                  </span>
                </div>

                <div className="pt-1.5 border-t border-[#E4E4EA] flex items-center justify-between gap-2">
                  <span className="text-[#6E6E74]">Retries</span>
                  <span className="font-bold text-[#146C43] inline-flex items-center gap-1">
                    <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.2} />
                    Unlimited
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                startChallenge(selectedLevel);
              }}
              className="w-full min-h-[42px] sm:min-h-[46px] shrink-0 rounded-[13px] px-4 bg-[#F05A1A] hover:bg-[#DF4E12] active:translate-y-px text-white font-extrabold text-[13px] sm:text-[14px] tracking-wide uppercase flex items-center justify-center gap-2 cursor-pointer transition-all select-none"
            >
              <Play className="w-4 h-4 fill-white" strokeWidth={2.2} />
              <span>Play Level {selectedLevel}</span>
            </button>
          </aside>
        </div>
      </div>
    </div>
  );
};