import React, { useMemo, useState } from 'react';
import {
  Bot,
  Clock,
  Coins,
  Compass,
  Lock,
  Play,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { BotTier, ECONOMY_CONFIG } from '../economy/config';
import {
  entryFee,
  isTierUnlocked,
  matchPrize,
  unlockWalletThreshold,
} from '../economy/formulas';
import { getPoolMode } from '../modes';
import { PoolVariant } from '../modes/types';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Button, Chip, NavRail, TopBar } from './components';

type PrimaryMode = 'vs_bot' | 'local_2p' | 'practice';

const BOT_TIERS: {
  id: BotTier;
  label: string;
  tag?: string;
  guide: string;
}[] = [
  { id: 'easy', label: 'Easy', guide: 'Full guide' },
  { id: 'medium', label: 'Medium', tag: 'Best', guide: 'Full guide' },
  { id: 'hard', label: 'Hard', guide: 'Short guide' },
  { id: 'pro', label: 'Pro', tag: 'Shark', guide: 'Pro guide' },
];

export const ModeSelectScreen: React.FC = () => {
  const { navigate, startVsBot, startLocal2P, startPractice } = useGameStore();
  const coins = useProgressionStore((s) => s.coins);
  const practiceRemaining = useProgressionStore((s) => s.practiceRemainingToday);

  const defaultTier: BotTier = useMemo(() => {
    if (isTierUnlocked(coins, 'medium')) return 'medium';
    return 'easy';
  }, [coins]);

  const [variant, setVariant] = useState<PoolVariant>('eightBall');
  const [mode, setMode] = useState<PrimaryMode>('vs_bot');
  const [tier, setTier] = useState<BotTier>(defaultTier);

  const poolMode = getPoolMode(variant);

  const blockedReason = useMemo(() => {
    if (mode !== 'vs_bot') return null;
    const req = unlockWalletThreshold(tier);
    const fee = entryFee(tier);
    if (!isTierUnlocked(coins, tier)) {
      return `Need ${req} coins to unlock (${req - coins} more)`;
    }
    if (coins < fee) {
      return `Need ${fee} coins for entry fee`;
    }
    return null;
  }, [mode, tier, coins]);

  const handleStart = () => {
    if (blockedReason) return;
    soundEngine.playUiTap();
    if (mode === 'local_2p') startLocal2P(variant);
    else if (mode === 'practice') startPractice(variant);
    else startVsBot(tier, variant);
  };

  const activeTierFee = entryFee(tier);
  const activeTierPrize = matchPrize(tier);

  return (
    <div className="h-dvh w-screen bg-[#F2F2F4] flex safe-area-landscape gap-3 overflow-hidden">
      <NavRail activeTab="play" />

      <div className="flex-1 min-w-0 h-full flex flex-col gap-2.5 h-compact:gap-2 overflow-hidden">
        <TopBar
          title="Quick play"
          leftMode="none"
          rightContent={
            <>
              {/* 8-Ball / 9-Ball Selector */}
              <div className="flex items-center p-1 rounded-full bg-white border border-[#ECECEE]">
                {(['eightBall', 'nineBall'] as PoolVariant[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap();
                      setVariant(v);
                    }}
                    className={`min-h-[34px] px-3 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
                      variant === v
                        ? 'bg-[#111111] text-white'
                        : 'text-[#8A8A8E] hover:text-[#111111]'
                    }`}
                  >
                    {v === 'eightBall' ? '8-Ball' : '9-Ball'}
                  </button>
                ))}
              </div>

              <Chip variant="neutral" className="py-2 px-3 rounded-full bg-white border border-[#ECECEE]">
                <Coins className="w-4 h-4 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[13px]">{coins}</span>
              </Chip>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  navigate('settings');
                }}
                aria-label="Game settings"
                className="press-feedback w-11 h-11 rounded-full bg-white border border-[#ECECEE] flex items-center justify-center text-[#111111] cursor-pointer"
              >
                <SlidersHorizontal className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </>
          }
        />

        {/* Top Row: Horizontal row of 3 mode option cards */}
        <div className="grid grid-cols-3 gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              setMode('vs_bot');
            }}
            className={`press-feedback text-left bg-white rounded-[18px] p-3 h-compact:p-2.5 shadow-soft cursor-pointer transition-colors ${
              mode === 'vs_bot'
                ? 'border-[1.5px] border-[#111111]'
                : 'border border-[#ECECEE]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#FFF1EA] text-[#F05A1A] flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <span className="text-[14px] font-semibold text-[#111111] truncate">
                  vs Bot
                </span>
              </div>
              <Chip variant={mode === 'vs_bot' ? 'accent' : 'neutral'}>
                +{activeTierPrize}
              </Chip>
            </div>
            <p className="text-[11px] text-[#8A8A8E] mt-1.5 truncate">
              {poolMode.shortLabel} · Wager {activeTierFee} · 4 skill tiers
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              setMode('local_2p');
            }}
            className={`press-feedback text-left bg-white rounded-[18px] p-3 h-compact:p-2.5 shadow-soft cursor-pointer transition-colors ${
              mode === 'local_2p'
                ? 'border-[1.5px] border-[#111111]'
                : 'border border-[#ECECEE]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#F4F4F6] text-[#111111] flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <span className="text-[14px] font-semibold text-[#111111] truncate">
                  2-Player
                </span>
              </div>
              <Chip variant="neutral">Pass & play</Chip>
            </div>
            <p className="text-[11px] text-[#8A8A8E] mt-1.5 truncate">
              {poolMode.shortLabel} · Same device · {poolMode.getQuickPlayShotTime('medium')}s clock
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              setMode('practice');
            }}
            className={`press-feedback text-left bg-white rounded-[18px] p-3 h-compact:p-2.5 shadow-soft cursor-pointer transition-colors ${
              mode === 'practice'
                ? 'border-[1.5px] border-[#111111]'
                : 'border border-[#ECECEE]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#F4F4F6] text-[#111111] flex items-center justify-center shrink-0">
                  <Compass className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <span className="text-[14px] font-semibold text-[#111111] truncate">
                  Practice
                </span>
              </div>
              <Chip variant="accent">+{ECONOMY_CONFIG.practiceReward}/rack</Chip>
            </div>
            <p className="text-[11px] text-[#8A8A8E] mt-1.5 truncate">
              {practiceRemaining}/{ECONOMY_CONFIG.practiceDailyCap} daily racks left
            </p>
          </button>
        </div>

        {/* Middle Row: 4 Bot Tier Cards */}
        <div className="flex-1 min-h-0 flex flex-col justify-center">
          <div className="grid grid-cols-4 gap-2.5 h-full max-h-[210px]">
            {BOT_TIERS.map((t) => {
              const fee = entryFee(t.id);
              const prize = matchPrize(t.id);
              const baseWin = ECONOMY_CONFIG.winReward[t.id];
              const unlockAt = unlockWalletThreshold(t.id);
              const unlocked = isTierUnlocked(coins, t.id);
              const affordable = coins >= fee;
              const locked = !unlocked || !affordable;
              const selected = mode === 'vs_bot' && tier === t.id;
              const shotSec = poolMode.getQuickPlayShotTime(t.id);

              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={locked}
                  onClick={() => {
                    if (locked) return;
                    soundEngine.playUiTap();
                    setMode('vs_bot');
                    setTier(t.id);
                  }}
                  className={`press-feedback text-left bg-white rounded-[20px] p-3.5 h-compact:p-2.5 shadow-soft flex flex-col justify-between transition-all min-w-0 ${
                    locked
                      ? 'border border-[#ECECEE] opacity-60 cursor-not-allowed'
                      : selected
                      ? 'border-[1.5px] border-[#111111] cursor-pointer'
                      : mode !== 'vs_bot'
                      ? 'border border-[#ECECEE] opacity-75 hover:opacity-100 cursor-pointer'
                      : 'border border-[#ECECEE] cursor-pointer'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[15px] h-compact:text-[14px] font-semibold text-[#111111] truncate">
                        {t.label}
                      </span>
                      {locked ? (
                        <Lock className="w-3.5 h-3.5 text-[#8A8A8E] shrink-0" strokeWidth={2} />
                      ) : (
                        t.tag && <Chip variant="accent">{t.tag}</Chip>
                      )}
                    </div>

                    <div className="text-[20px] h-compact:text-[18px] font-bold font-num text-[#F05A1A] leading-tight">
                      +{prize} <span className="text-[11px] font-medium text-[#8A8A8E]">prize</span>
                    </div>
                  </div>

                  <div className="space-y-1 pt-1">
                    {locked ? (
                      <Chip variant="neutral" className="w-full justify-center">
                        Need {!unlocked ? unlockAt : fee} coins
                      </Chip>
                    ) : (
                      <div className="flex items-center justify-between text-[11px] font-num text-[#8A8A8E]">
                        <span>Fee {fee}</span>
                        <span>Base +{baseWin}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-[11px] text-[#8A8A8E]">
                      <span className="truncate">{t.guide}</span>
                      <span className="inline-flex items-center gap-0.5 font-num shrink-0">
                        <Clock className="w-3 h-3" strokeWidth={1.75} />
                        {shotSec}s
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom-right Pill CTA bar */}
        <div className="shrink-0 flex items-center justify-between gap-3 pt-0.5">
          <div className="text-[13px] text-[#8A8A8E] truncate">
            {blockedReason
              ? blockedReason
              : mode === 'vs_bot'
              ? `${poolMode.shortLabel} vs Bot (${tier}) · Entry ${activeTierFee} · Prize +${activeTierPrize} · ${poolMode.getQuickPlayShotTime(tier)}s timer`
              : mode === 'local_2p'
              ? `Local pass-and-play · ${poolMode.shortLabel} rules`
              : `Free ${poolMode.shortLabel} practice · +${ECONOMY_CONFIG.practiceReward} coins per cleared rack`}
          </div>

          <Button
            variant="primary"
            disabled={Boolean(blockedReason)}
            icon={<Play className="w-4 h-4" strokeWidth={1.75} />}
            onClick={handleStart}
            className="min-h-[48px] h-compact:min-h-[44px] shrink-0"
          >
            {blockedReason
              ? `Need ${!isTierUnlocked(coins, tier) ? unlockWalletThreshold(tier) : activeTierFee} coins`
              : mode === 'vs_bot'
              ? `Start · ${activeTierFee} coins`
              : 'Start match'}
          </Button>
        </div>
      </div>
    </div>
  );
};
