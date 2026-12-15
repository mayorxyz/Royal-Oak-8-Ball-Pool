import React, { useMemo, useState } from 'react';
import {
  Bot,
  Clock,
  Coins,
  Compass,
  Lock,
  Play,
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

const Ball = ({ x, y, r = 9, fill, label }: { x: number; y: number; r?: number; fill: string; label?: string }) => (
  <g>
    <ellipse cx={x + 2} cy={y + r * 0.85} rx={r} ry={r * 0.35} fill="#000" opacity="0.25" />
    <circle cx={x} cy={y} r={r} fill={fill} />
    {label && (
      <>
        <circle cx={x} cy={y} r={r * 0.5} fill="#fff" />
        <text x={x} y={y + r * 0.24} textAnchor="middle" fontSize={r * 0.68} fontWeight="700" fill="#111">
          {label}
        </text>
      </>
    )}
    <circle cx={x - r * 0.4} cy={y - r * 0.45} r={r * 0.18} fill="#fff" opacity="0.8" />
  </g>
);

/* One scene per difficulty: straight pot, small rack, bank shot, crowned 8-ball.
   Key shapes stay near the centre so cropping never cuts them off. */
const TierArt: React.FC<{ tier: BotTier }> = ({ tier }) => {
  const felt: Record<BotTier, string> = { easy: '#1F8A5B', medium: '#1D6FA5', hard: '#8E2F3C', pro: '#17171A' };
  return (
    <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden="true">
      <rect width="160" height="90" fill={felt[tier]} />
      <ellipse cx="80" cy="40" rx="70" ry="38" fill="#fff" opacity="0.08" />
      {tier === 'easy' && (
        <>
          <circle cx="122" cy="22" r="13" fill="#0B0B0B" />
          <path d="M62 56 L112 28" stroke="#fff" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.7" />
          <Ball x={60} y={57} fill="#fff" />
          <Ball x={97} y={37} fill="#F7C600" label="1" />
        </>
      )}
      {tier === 'medium' && (
        <>
          <path d="M28 70 L62 52" stroke="#D9A866" strokeWidth="4" strokeLinecap="round" />
          <Ball x={72} y={47} r={8} fill="#fff" />
          <Ball x={97} y={44} r={8} fill="#F7C600" label="1" />
          <Ball x={112} y={35} r={8} fill="#E0342B" label="3" />
          <Ball x={112} y={53} r={8} fill="#6B2FA0" label="4" />
        </>
      )}
      {tier === 'hard' && (
        <>
          <path d="M48 58 L84 17 L112 49" fill="none" stroke="#fff" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.75" />
          <rect x="0" y="0" width="160" height="14" fill="#000" opacity="0.28" />
          <Ball x={47} y={59} fill="#fff" />
          <Ball x={113} y={51} fill="#F26B1D" label="5" />
          <circle cx="128" cy="68" r="11" fill="#0B0B0B" />
        </>
      )}
      {tier === 'pro' && (
        <>
          <path d="M66 29 L64 11 L73 19 L80 8 L87 19 L96 11 L94 29 Z" fill="#F2C14E" />
          <Ball x={80} y={53} r={21} fill="#050505" label="8" />
          <circle cx="80" cy="53" r="23" fill="none" stroke="#F05A1A" strokeWidth="1.5" />
        </>
      )}
    </svg>
  );
};

export const ModeSelectScreen: React.FC = () => {
  const { startVsBot, startLocal2P, startPractice } = useGameStore();
  const coins = useProgressionStore((s) => s.coins);
  const practiceRemaining = useProgressionStore((s) => s.practiceRemainingToday);

  const defaultTier: BotTier = useMemo(() => {
    if (isTierUnlocked(coins, 'medium')) return 'medium';
    return 'easy';
  }, [coins]);

  const variant: PoolVariant = 'eightBall';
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

  const tierLabel = BOT_TIERS.find((t) => t.id === tier)?.label ?? tier;
  const practiceRewarded = practiceRemaining > 0;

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
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-2 sm:gap-3 overflow-hidden">
      <NavRail activeTab="play" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2 sm:gap-2.5 overflow-hidden">
        <TopBar
          title="Quick play"
          leftMode="none"
          rightContent={
            <>
              <Chip variant="neutral" className="py-1.5 px-2.5 sm:px-3 rounded-full bg-white border border-[#ECECEE]">
                <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[12px] sm:text-[13px]">{coins}</span>
              </Chip>
            </>
          }
        />

        <div className="flex-1 min-h-0 flex flex-col gap-2 sm:gap-2.5 h-short:gap-1.5 overflow-y-auto custom-scroll pr-0.5">
          {/* Mode Option Cards: Stacked clean rows in portrait, 3-col in landscape */}
          <div className="grid portrait:grid-cols-1 landscape:grid-cols-3 gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                setMode('vs_bot');
              }}
              className={`press-feedback min-h-[60px] landscape:min-h-[68px] h-short:!min-h-[48px] h-short:!py-1.5 min-w-0 text-left bg-white rounded-[18px] p-2.5 sm:p-3 shadow-soft cursor-pointer transition-colors ${
                mode === 'vs_bot'
                  ? 'border-[1.5px] border-[#111111]'
                  : 'border border-[#ECECEE]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#FFF1EA] text-[#F05A1A] flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <span className="text-[clamp(13px,1.7dvw,14px)] font-semibold text-[#111111] truncate">
                    vs Bot
                  </span>
                </div>
                <Chip variant={mode === 'vs_bot' ? 'accent' : 'neutral'} className="shrink-0">
                  +{activeTierPrize}
                </Chip>
              </div>
              <p className="text-[12px] text-[#8A8A8E] mt-1.5 truncate h-short:hidden">
                {poolMode.shortLabel} · Fee {activeTierFee}
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                setMode('local_2p');
              }}
              className={`press-feedback min-h-[60px] landscape:min-h-[68px] h-short:!min-h-[48px] h-short:!py-1.5 min-w-0 text-left bg-white rounded-[18px] p-2.5 sm:p-3 shadow-soft cursor-pointer transition-colors ${
                mode === 'local_2p'
                  ? 'border-[1.5px] border-[#111111]'
                  : 'border border-[#ECECEE]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#F4F4F6] text-[#111111] flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <span className="text-[clamp(13px,1.7dvw,14px)] font-semibold text-[#111111] truncate">
                    2-Player
                  </span>
                </div>
                <Chip variant="neutral" className="shrink-0">
                  Local
                </Chip>
              </div>
              <p className="text-[12px] text-[#8A8A8E] mt-1.5 truncate h-short:hidden">
                {poolMode.shortLabel} · Pass &amp; play
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                setMode('practice');
              }}
              className={`press-feedback min-h-[60px] landscape:min-h-[68px] h-short:!min-h-[48px] h-short:!py-1.5 min-w-0 text-left bg-white rounded-[18px] p-2.5 sm:p-3 shadow-soft cursor-pointer transition-colors ${
                mode === 'practice'
                  ? 'border-[1.5px] border-[#111111]'
                  : 'border border-[#ECECEE]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#F4F4F6] text-[#111111] flex items-center justify-center shrink-0">
                    <Compass className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <span className="text-[clamp(13px,1.7dvw,14px)] font-semibold text-[#111111] truncate">
                    Practice
                  </span>
                </div>
                <Chip variant={practiceRewarded ? 'accent' : 'neutral'} className="shrink-0">
                  {practiceRewarded ? `+${ECONOMY_CONFIG.practiceReward}` : 'Free'}
                </Chip>
              </div>
              <p className="text-[12px] text-[#8A8A8E] mt-1.5 truncate h-short:hidden">
                {practiceRemaining}/{ECONOMY_CONFIG.practiceDailyCap} racks left
              </p>
            </button>
          </div>

          {/* Bot tier cards: 2x2 in portrait, one row in landscape */}
          <div className="grid portrait:grid-cols-2 portrait:flex-1 portrait:min-h-[260px] landscape:grid-cols-4 landscape:grid-rows-1 gap-2 sm:gap-2.5 landscape:flex-1 landscape:min-h-[156px] landscape:max-h-[280px]">
            {BOT_TIERS.map((t) => {
              const fee = entryFee(t.id);
              const prize = matchPrize(t.id);
              const unlockAt = unlockWalletThreshold(t.id);
              const unlocked = isTierUnlocked(coins, t.id);
              const locked = !unlocked || coins < fee;
              const selected = mode === 'vs_bot' && tier === t.id && !locked;

              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={locked}
                  aria-pressed={selected}
                  onClick={() => {
                    soundEngine.playUiTap();
                    setMode('vs_bot');
                    setTier(t.id);
                  }}
                  className={`press-feedback min-w-0 min-h-0 text-left bg-white rounded-[18px] p-1.5 shadow-soft flex flex-col gap-1.5 border-[1.5px] transition-colors overflow-hidden ${
                    selected ? 'border-[#111111]' : 'border-[#ECECEE]'
                  } ${locked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <div className="relative w-full flex-1 min-h-[84px] landscape:min-h-[52px] rounded-[13px] overflow-hidden">
                    <div className={`absolute inset-0 ${locked ? 'grayscale opacity-55' : ''}`}>
                      <TierArt tier={t.id} />
                    </div>
                    {locked ? (
                      <span className="absolute inset-0 m-auto w-8 h-8 rounded-full bg-white shadow-soft flex items-center justify-center">
                        <Lock className="w-4 h-4 text-[#111111]" strokeWidth={2} />
                      </span>
                    ) : (
                      t.tag && (
                        <span className="absolute top-1.5 right-1.5 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#F05A1A]">
                          {t.tag}
                        </span>
                      )
                    )}
                  </div>

                  <div className="shrink-0 w-full px-1 pb-0.5 space-y-0.5">
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="text-[14px] font-semibold text-[#111111] truncate">{t.label}</span>
                      <span className="text-[15px] font-bold font-num text-[#F05A1A] shrink-0">+{prize}</span>
                    </div>
                    <div className="flex items-center justify-between gap-1 text-[11px] text-[#8A8A8E] font-num">
                      <span className="truncate">
                        {locked ? `Need ${!unlocked ? unlockAt : fee}` : `Fee ${fee}`}
                      </span>
                      <span className="inline-flex items-center gap-0.5 shrink-0">
                        <Clock className="w-3 h-3" strokeWidth={1.75} />
                        {poolMode.getQuickPlayShotTime(t.id)}s
                      </span>
                    </div>
                    <div className="text-[11px] text-[#8A8A8E] truncate h-short:hidden">{t.guide}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom CTA bar */}
        <div className="shrink-0 flex portrait:flex-col portrait:items-stretch portrait:pb-1 landscape:flex-row landscape:items-center justify-between gap-2 sm:gap-3">
          <div className="text-[12px] sm:text-[13px] text-[#8A8A8E] truncate portrait:text-center min-w-0">
            {blockedReason
              ? blockedReason
              : mode === 'vs_bot'
              ? `${poolMode.shortLabel} vs Bot (${tierLabel}) · Entry ${activeTierFee} · Prize +${activeTierPrize} · ${poolMode.getQuickPlayShotTime(tier)}s`
              : mode === 'local_2p'
              ? `Local pass-and-play · ${poolMode.shortLabel} rules`
              : practiceRewarded
              ? `Free ${poolMode.shortLabel} practice · +${ECONOMY_CONFIG.practiceReward} coins per cleared rack`
              : `Free ${poolMode.shortLabel} practice · no coin rewards left today`}
          </div>

          <Button
            variant="primary"
            disabled={Boolean(blockedReason)}
            icon={<Play className="w-4 h-4" strokeWidth={1.75} />}
            onClick={handleStart}
            className="shrink-0 portrait:w-full"
          >
            {blockedReason
              ? `Need ${!isTierUnlocked(coins, tier) ? unlockWalletThreshold(tier) : activeTierFee}`
              : mode === 'vs_bot'
              ? `Start · ${activeTierFee} coins`
              : 'Start match'}
          </Button>
        </div>
      </div>
    </div>
  );
};