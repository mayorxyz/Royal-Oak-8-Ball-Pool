import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Play,
  RotateCcw,
  Shield,
  Target,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getBallSetSkin, getCueSkin, getTableSkin } from '../data/skins';
import { generateChallengeBoard } from '../modes/challenges';
import { renderPoolTable } from '../render/canvasRenderer';
import { getSafeDpr } from '../render/textures';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { formatNumber } from '../utils/format';
import { Chip, CurrencyIcon, NavRail } from './components';

export const ChallengesScreen: React.FC = () => {
  const { navigate, startChallenge } = useGameStore();
  const prog = useProgressionStore();
  const currentLevel = Math.max(1, prog.challengeProgress.currentLevel);

  const [selectedLevel, setSelectedLevel] = useState<number>(currentLevel);
  const [selectedSlot, setSelectedSlot] = useState<number>(0);

  useEffect(() => {
    setSelectedLevel(currentLevel);
    setSelectedSlot(0);
  }, [currentLevel]);

  const challengeBoard = useMemo(
    () => generateChallengeBoard(selectedLevel, 4),
    [selectedLevel]
  );
  const challenge = challengeBoard[selectedSlot] ?? challengeBoard[0];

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
        targetBallId:
          challenge.type === 'ordered_pot' && challenge.orderedBallIds.length > 0
            ? challenge.orderedBallIds[0]
            : null,
        legalTargetIds: challenge.targetBallIds,
        forbiddenBallIds: challenge.forbiddenBallIds,
        challengeTargetZone: challenge.targetZone,
        challengeTargetPocketId: challenge.targetPocketId,
        challengeOrderedBallIds:
          challenge.orderedBallIds.length > 0 ? challenge.orderedBallIds : null,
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
    setSelectedSlot(0);
  };

  return (
    <div className="h-dvh w-dvw bg-[#EFEFF2] text-[#111111] dark:text-[#F3F4F6] flex flex-row safe-area-landscape gap-1.5 sm:gap-2 overflow-hidden">
      <NavRail activeTab="play" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 overflow-hidden">
        {/* Top HUD Bar */}
        <header className="flex items-center justify-between gap-1.5 shrink-0 min-h-[36px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              aria-label="Back to menu"
              onClick={() => {
                soundEngine.playUiTap();
                navigate('menu');
              }}
              className="press-feedback w-9 h-9 min-w-[36px] min-h-[36px] rounded-full bg-black/55 hover:bg-black/75 border border-white/18 text-white flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2.2} />
            </button>
            <div className="min-w-0">
              <h1 className="text-[clamp(13px,1.9dvw,17px)] font-black tracking-tight uppercase text-white leading-none truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                Infinite Challenges
              </h1>
              <p className="hidden md:block text-[10px] text-white/75 mt-0.5 leading-none truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
                Choose from 4 procedural challenges per tier · Endless difficulty scaling
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <Chip
              variant="neutral"
              className="py-1 px-2 rounded-full bg-white dark:bg-[#141720]/90 border border-[#E2E2E7] dark:border-white/14 text-[#111111] dark:text-[#F3F4F6]"
            >
              <Flame className="w-3 h-3 text-[#F05A1A]" strokeWidth={2} />
              <span className="font-num font-bold text-[11px]">
                {formatNumber(prog.challengeProgress.completedCount)}
              </span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1 px-2 rounded-full bg-white dark:bg-[#141720]/90 border border-[#E2E2E7] dark:border-white/14 text-[#111111] dark:text-[#F3F4F6]"
            >
              <CurrencyIcon className="w-3 h-3" strokeWidth={2.4} />
              <span className="font-num font-bold text-[11px]">{formatNumber(prog.coins)}</span>
            </Chip>
          </div>
        </header>

        {/* Main Split Workspace */}
        <div className="flex-1 min-h-0 grid grid-cols-12 overflow-hidden gap-2">
          {/* Left: Level Switcher + Live Pool Table Rack + 4-Challenge Picker */}
          <div className="col-span-7 h-full min-h-0 flex flex-col overflow-hidden">
            <div className="flex-1 min-h-0 rounded-[18px] bg-white dark:bg-[#141720]/95 border border-[#E2E2E7] dark:border-white/12 p-2 flex flex-col justify-between gap-1.5 overflow-hidden">
              {/* Level Switcher Strip */}
              <div className="flex items-center justify-between gap-1.5 shrink-0">
                <div className="inline-flex items-center gap-0.5 rounded-full bg-[#F3F3F6] dark:bg-[#0E1118] border border-[#E4E4EA] dark:border-white/10 p-0.5">
                  <button
                    type="button"
                    aria-label="Previous challenge tier"
                    disabled={selectedLevel <= 1}
                    onClick={() => stepLevel(-1)}
                    className="press-feedback w-8 h-8 rounded-full bg-white dark:bg-[#1C202C] border border-[#E4E4EA] dark:border-white/12 text-[#111111] dark:text-[#F3F4F6] flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-default"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" strokeWidth={2.4} />
                  </button>
                  <span className="px-1 text-[10px] sm:text-[11px] font-num font-extrabold text-[#111111] dark:text-[#F3F4F6] whitespace-nowrap">
                    TIER {formatNumber(selectedLevel)}
                    <span className="text-[#78787E] dark:text-[#9CA3AF] font-semibold">/{formatNumber(currentLevel)}</span>
                  </span>
                  <button
                    type="button"
                    aria-label="Next challenge tier"
                    disabled={selectedLevel >= currentLevel}
                    onClick={() => stepLevel(1)}
                    className="press-feedback w-8 h-8 rounded-full bg-white dark:bg-[#1C202C] border border-[#E4E4EA] dark:border-white/12 text-[#111111] dark:text-[#F3F4F6] flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-default"
                  >
                    <ChevronRight className="w-3.5 h-3.5" strokeWidth={2.4} />
                  </button>
                </div>

                {selectedLevel !== currentLevel ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap();
                      setSelectedLevel(currentLevel);
                      setSelectedSlot(0);
                    }}
                    className="press-feedback min-h-[44px] px-3 rounded-full bg-[#FFF1EA] dark:bg-[#F05A1A]/18 border border-[#F05A1A]/30 dark:border-[#F05A1A]/40 text-[#F05A1A] dark:text-[#FF8547] text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    Latest ({formatNumber(currentLevel)})
                  </button>
                ) : (
                  <span className="text-[10px] sm:text-[11px] font-semibold text-[#6E6E74] dark:text-[#9CA3AF] truncate hidden min-[640px]:inline">
                    Pick any of 4 challenges below
                  </span>
                )}
              </div>

              {/* Live Pool Table Rack */}
              <div className="flex-1 min-h-0 rounded-[13px] bg-[#14472E] border-2 border-[#5B3419] p-1 flex items-center justify-center overflow-hidden">
                <canvas ref={previewCanvasRef} className="w-full h-full block rounded-[9px]" />
              </div>

              {/* Multi-Challenge Selector (4 Distinct Choices at a Time) */}
              <div className="grid grid-cols-4 gap-1 shrink-0" role="radiogroup" aria-label="Choose a challenge">
                {challengeBoard.map((item, idx) => {
                  const active = idx === selectedSlot;
                  return (
                    <button
                      key={`${item.level}-${idx}-${item.type}`}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        soundEngine.playUiTap();
                        setSelectedSlot(idx);
                      }}
                      className={`press-feedback min-h-[44px] min-w-[44px] px-1.5 py-1 rounded-[11px] border text-left flex flex-col justify-center gap-0.5 cursor-pointer transition-all overflow-hidden ${
                        active
                          ? 'bg-[#111111] dark:bg-[#23293A] text-white border-[#F05A1A] ring-1 ring-[#F05A1A]/40'
                          : 'bg-[#F5F5F7] dark:bg-[#1C202C] hover:bg-[#ECECF0] dark:hover:bg-[#252B3B] text-[#111111] dark:text-[#F3F4F6] border-[#E2E2E7] dark:border-white/10'
                      }`}
                    >
                      <span className="text-[10px] sm:text-[11px] font-extrabold leading-tight truncate w-full">
                        {item.title}
                      </span>
                      <span
                        className={`text-[9px] sm:text-[10px] font-num font-bold leading-none inline-flex items-center gap-0.5 truncate ${
                          active ? 'text-[#22C55E] dark:text-[#4ADE80]' : 'text-[#16A34A] dark:text-[#4ADE80]'
                        }`}
                      >
                        +${formatNumber(item.rewardCoins)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Shot Brief & Launch */}
          <aside className="col-span-5 h-full min-h-0 rounded-[18px] bg-white dark:bg-[#141720]/95 border border-[#E2E2E7] dark:border-white/12 p-2.5 h-xs:p-2 flex flex-col justify-between gap-1.5 overflow-hidden">
            <div className="flex-1 min-h-0 overflow-hidden flex flex-col justify-between gap-1.5">
              <div className="flex items-center justify-between gap-1.5 shrink-0">
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#111111] dark:bg-[#23293A] text-white text-[10px] sm:text-[11px] font-num font-bold uppercase tracking-wide truncate">
                  <Target className="w-3 h-3 text-[#F05A1A] shrink-0" strokeWidth={2.2} />
                  <span className="truncate">{challenge.title}</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] dark:bg-emerald-500/18 border border-[#16A34A]/30 dark:border-emerald-400/30 text-[#15803D] dark:text-emerald-300 text-[11px] font-extrabold font-num inline-flex items-center gap-0.5 shrink-0">
                  +<CurrencyIcon className="w-3 h-3" strokeWidth={2.5} />
                  {formatNumber(challenge.rewardCoins)}
                </span>
              </div>

              <h2 className="text-[clamp(13px,1.8dvw,16px)] font-extrabold text-[#111111] dark:text-[#F3F4F6] leading-snug line-clamp-2 shrink-0">
                {challenge.goalText}
              </h2>

              <div className="rounded-[12px] bg-[#F5F5F7] dark:bg-[#1C202C] border border-[#E6E6EB] dark:border-white/10 px-2.5 py-1.5 space-y-1 text-[11px] sm:text-[12px] shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6E6E74] dark:text-[#9CA3AF] inline-flex items-center gap-1 shrink-0">
                    <Shield className="w-3 h-3 text-[#4A4A52] dark:text-[#9CA3AF]" strokeWidth={2} />
                    Rule
                  </span>
                  <span className="font-bold text-[#111111] dark:text-[#F3F4F6] text-right truncate">
                    {challenge.constraintText}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6E6E74] dark:text-[#9CA3AF]">Setup</span>
                  <span className="font-num font-bold text-[#111111] dark:text-[#F3F4F6] text-right truncate">
                    {challenge.targetBallIds.length} target
                    {challenge.forbiddenBallIds.length > 0
                      ? ` · ${challenge.forbiddenBallIds.length} hazard`
                      : ''}
                    {challenge.targetPocketLabel ? ` · ${challenge.targetPocketLabel}` : ''}
                  </span>
                </div>

                <div className="pt-1 border-t border-[#E4E4EA] dark:border-white/10 flex items-center justify-between gap-2 h-xs:hidden">
                  <span className="text-[#6E6E74] dark:text-[#9CA3AF]">Retries</span>
                  <span className="font-bold text-[#146C43] dark:text-[#4ADE80] inline-flex items-center gap-1">
                    <RotateCcw className="w-3 h-3" strokeWidth={2.2} />
                    Unlimited
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                startChallenge(selectedLevel, selectedSlot);
              }}
              className="press-feedback w-full min-h-[44px] shrink-0 rounded-[12px] px-3 bg-[#F05A1A] hover:bg-[#DF4E12] text-white font-extrabold text-[13px] tracking-wide uppercase flex items-center justify-center gap-2 cursor-pointer transition-all select-none"
            >
              <Play className="w-4 h-4 fill-white" strokeWidth={2.2} />
              <span className="truncate">Play {challenge.title}</span>
            </button>
          </aside>
        </div>
      </div>
    </div>
  );
};