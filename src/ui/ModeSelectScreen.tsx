import React, { useMemo, useState } from 'react';
import {
  Bot,
  Clock,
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
import { formatDollar, formatNumber } from '../utils/format';
import { Button, Chip, CurrencyIcon, NavRail, TopBar } from './components';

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
  const { navigate, startVsBot, startLocal2P, startPractice } = useGameStore();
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
      return `Need ${formatDollar(req)} to unlock (${formatDollar(req - coins)} more)`;
    }
    if (coins < fee) {
      return `Need ${formatDollar(fee)} for entry fee`;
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
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex flex-row safe-area-landscape gap-2 overflow-hidden">
      <NavRail activeTab="play" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
        <TopBar
          title="Quick play"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('menu');
          }}
          rightContent={
            <Chip variant="neutral" className="py-1.5 px-2.5 sm:px-3 rounded-full bg-white dark:bg-[#141720]/90 border border-[#ECECEE] dark:border-white/14">
              <CurrencyIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={2.4} />
              <span className="font-num font-semibold text-[12px] sm:text-[13px]">{formatNumber(coins)}</span>
            </Chip>
          }
        />

        <div className="flex-1 min-h-0 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
          {/* Mode Selector Tabs */}
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                setMode('vs_bot');
              }}
              className={`press-feedback min-h-[44px] h-xs:min-h-[44px] min-w-0 text-left bg-white dark:bg-[#141720] rounded-[14px] px-2.5 py-1.5 sm:p-2.5 shadow-soft cursor-pointer transition-colors ${
                mode === 'vs_bot'
                  ? 'border-[1.5px] border-[#111111] dark:border-[#F05A1A]'
                  : 'border border-[#ECECEE] dark:border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-[#FFF1EA] dark:bg-[#F05A1A]/18 text-[#F05A1A] flex items-center justify-center shrink-0">
                    <Bot className="w-3.5 h-3.5" strokeWidth={1.85} />
                  </div>
                  <span className="text-[clamp(12px,1.7dvw,14px)] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
                    vs Bot
                  </span>
                </div>
                <Chip variant={mode === 'vs_bot' ? 'accent' : 'neutral'} className="shrink-0 !px-2 !py-0.5 text-[11px] font-num">
                  +{formatDollar(activeTierPrize)}
                </Chip>
              </div>
              <p className="text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] mt-1 truncate h-short:hidden">
                {poolMode.shortLabel} · Fee {formatDollar(activeTierFee)}
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                setMode('local_2p');
              }}
              className={`press-feedback min-h-[44px] min-w-0 text-left bg-white dark:bg-[#141720] rounded-[14px] px-2.5 py-1.5 sm:p-2.5 shadow-soft cursor-pointer transition-colors ${
                mode === 'local_2p'
                  ? 'border-[1.5px] border-[#111111] dark:border-[#F05A1A]'
                  : 'border border-[#ECECEE] dark:border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-[#F4F4F6] dark:bg-white/10 text-[#111111] dark:text-[#F3F4F6] flex items-center justify-center shrink-0">
                    <Users className="w-3.5 h-3.5" strokeWidth={1.85} />
                  </div>
                  <span className="text-[clamp(12px,1.7dvw,14px)] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
                    2-Player
                  </span>
                </div>
                <Chip variant="neutral" className="shrink-0 !px-2 !py-0.5 text-[11px]">
                  Local
                </Chip>
              </div>
              <p className="text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] mt-1 truncate h-short:hidden">
                {poolMode.shortLabel} · Pass &amp; play
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playUiTap();
                setMode('practice');
              }}
              className={`press-feedback min-h-[44px] min-w-0 text-left bg-white dark:bg-[#141720] rounded-[14px] px-2.5 py-1.5 sm:p-2.5 shadow-soft cursor-pointer transition-colors ${
                mode === 'practice'
                  ? 'border-[1.5px] border-[#111111] dark:border-[#F05A1A]'
                  : 'border border-[#ECECEE] dark:border-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-[#F4F4F6] dark:bg-white/10 text-[#111111] dark:text-[#F3F4F6] flex items-center justify-center shrink-0">
                    <Compass className="w-3.5 h-3.5" strokeWidth={1.85} />
                  </div>
                  <span className="text-[clamp(12px,1.7dvw,14px)] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">
                    Practice
                  </span>
                </div>
                <Chip variant={practiceRewarded ? 'accent' : 'neutral'} className="shrink-0 !px-2 !py-0.5 text-[11px] font-num">
                  {practiceRewarded ? `+${formatDollar(ECONOMY_CONFIG.practiceReward)}` : 'Free'}
                </Chip>
              </div>
              <p className="text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] mt-1 truncate h-short:hidden">
                {formatNumber(practiceRemaining)}/{formatNumber(ECONOMY_CONFIG.practiceDailyCap)} racks left
              </p>
            </button>
          </div>

          {/* Bot tier cards: 4 columns filling exact remaining height */}
          <div className="flex-1 min-h-0 grid grid-cols-4 grid-rows-1 gap-1.5 sm:gap-2.5">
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
                  className={`press-feedback min-w-0 min-h-0 h-full text-left bg-white dark:bg-[#141720] rounded-[16px] p-1.5 shadow-soft flex flex-col gap-1 border-[1.5px] transition-colors overflow-hidden ${
                    selected ? 'border-[#111111] dark:border-[#F05A1A]' : 'border-[#ECECEE] dark:border-white/10'
                  } ${locked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <div className="relative w-full flex-1 min-h-[38px] rounded-[11px] overflow-hidden">
                    <div className={`absolute inset-0 ${locked ? 'grayscale opacity-55' : ''}`}>
                      <TierArt tier={t.id} />
                    </div>
                    {locked ? (
                      <span className="absolute inset-0 m-auto w-7 h-7 rounded-full bg-white dark:bg-[#141720]/90 border border-transparent dark:border-white/15 shadow-soft flex items-center justify-center">
                        <Lock className="w-3.5 h-3.5 text-[#111111] dark:text-white" strokeWidth={2} />
                      </span>
                    ) : (
                      t.tag && (
                        <span className="absolute top-1 right-1 rounded-full bg-white dark:bg-[#141720]/92 border border-transparent dark:border-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#F05A1A] dark:text-[#FF8547]">
                          {t.tag}
                        </span>
                      )
                    )}
                  </div>

                  <div className="shrink-0 w-full px-1 pb-0.5 space-y-0.5">
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="text-[clamp(12px,1.7dvw,14px)] font-semibold text-[#111111] dark:text-[#F3F4F6] truncate">{t.label}</span>
                      <span className="text-[clamp(12px,1.7dvw,15px)] font-bold font-num text-[#16A34A] dark:text-[#4ADE80] shrink-0">+{formatDollar(prize)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] font-num">
                      <span className="truncate">
                        {locked ? `Need ${formatDollar(!unlocked ? unlockAt : fee)}` : `Fee ${formatDollar(fee)}`}
                      </span>
                      <span className="inline-flex items-center gap-0.5 shrink-0">
                        <Clock className="w-3 h-3" strokeWidth={1.75} />
                        {poolMode.getQuickPlayShotTime(t.id)}s
                      </span>
                    </div>
                    <div className="text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] truncate h-short:hidden">{t.guide}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom CTA bar */}
        <div className="shrink-0 flex flex-row items-center justify-between gap-2 min-h-[44px]">
          <div className="text-[11px] sm:text-[13px] text-white/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] truncate min-w-0">
            {blockedReason
              ? blockedReason
              : mode === 'vs_bot'
              ? `${poolMode.shortLabel} vs Bot (${tierLabel}) · Fee ${formatDollar(activeTierFee)} · Prize +${formatDollar(activeTierPrize)} · ${poolMode.getQuickPlayShotTime(tier)}s`
              : mode === 'local_2p'
              ? `Local pass-and-play · ${poolMode.shortLabel} rules`
              : practiceRewarded
              ? `Free ${poolMode.shortLabel} practice · +${formatDollar(ECONOMY_CONFIG.practiceReward)} per cleared rack`
              : `Free ${poolMode.shortLabel} practice · no cash rewards left today`}
          </div>

          <Button
            variant="primary"
            disabled={Boolean(blockedReason)}
            icon={<Play className="w-4 h-4" strokeWidth={1.75} />}
            onClick={handleStart}
            className="shrink-0 min-h-[44px]"
          >
            {blockedReason
              ? `Need ${formatDollar(!isTierUnlocked(coins, tier) ? unlockWalletThreshold(tier) : activeTierFee)}`
              : mode === 'vs_bot'
              ? `Start · ${formatDollar(activeTierFee)}`
              : 'Start match'}
          </Button>
        </div>
      </div>
    </div>
  );
};