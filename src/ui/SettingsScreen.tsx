import React, { useState } from 'react';
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Backpack,
  ChevronRight,
  CircleDot,
  Code2,
  Eye,
  Flame,
  Hash,
  LineChart,
  Lock,
  MousePointer2,
  Percent,
  Settings2,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  Unlock,
  Volume2,
  Wallet,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getCueSkin, getTableSkin } from '../data/skins';
import { ECONOMY_CONFIG } from '../economy/config';
import { WalletTransactionType } from '../economy/wallet';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { DEV_MODE_ENABLED } from '../utils/devMode';
import { formatDollar, formatNumber } from '../utils/format';
import { Chip, CurrencyIcon, PagedGrid, TopBar } from './components';

type SettingsTab = 'gameplay' | 'visuals' | 'stats' | 'wallet' | 'dev';

const TYPE_LABELS: Record<WalletTransactionType, string> = {
  earn: 'Earned',
  prize: 'Match prize',
  spend: 'Shop purchase',
  fee: 'Entry fee',
  floor: 'Floor protection',
};

function formatTxTime(ts: number): string {
  const d = new Date(ts);
  return `${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · ${d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`;
}

// Accessible 44x44 touch-target toggle switch
const Toggle: React.FC<{ checked: boolean; onChange: () => void; label: string }> = ({
  checked,
  onChange,
  label,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    className="min-w-[48px] min-h-[44px] flex items-center justify-center cursor-pointer shrink-0 -mr-1"
  >
    <span
      className={`relative w-11 h-6 rounded-full p-0.5 transition-all duration-200 flex items-center ${
        checked
          ? 'bg-gradient-to-r from-[#F05A1A] to-[#ff7a3d] shadow-[inset_0_1px_2px_rgba(0,0,0,0.15)]'
          : 'bg-[#E2E2E8] shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)]'
      }`}
    >
      <span
        className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-200 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </span>
  </button>
);

const Segmented: React.FC<{
  options: ReadonlyArray<string>;
  value: string;
  onChange: (v: string) => void;
}> = ({ options, value, onChange }) => (
  <div className="flex bg-[#EFEFF3] rounded-xl p-0.5 shrink-0 border border-[#E4E4EA]">
    {options.map((opt) => (
      <button
        key={opt}
        type="button"
        onClick={() => {
          soundEngine.playUiTap();
          onChange(opt);
        }}
        className={`min-h-[44px] min-w-[48px] px-2.5 rounded-[10px] text-[10px] sm:text-[11px] font-bold uppercase tracking-wide transition-all cursor-pointer ${
          value === opt
            ? 'bg-white text-[#111111] shadow-sm'
            : 'text-[#76767C] hover:text-[#111111]'
        }`}
      >
        {opt}
      </button>
    ))}
  </div>
);

const PrefCard: React.FC<{
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  subtitle: string;
  control: React.ReactNode;
}> = ({ icon, iconBg, title, subtitle, control }) => (
  <div className="rounded-2xl bg-white/85 border border-[#ECECEE] px-3 py-2 flex items-center justify-between gap-2 shadow-sm min-w-0">
    <div className="flex items-center gap-2.5 min-w-0">
      <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 ${iconBg} shadow-sm`}>
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[12px] font-bold text-[#111111] truncate">{title}</div>
        <div className="text-[10px] text-[#7A7A80] truncate">{subtitle}</div>
      </div>
    </div>
    {control}
  </div>
);

export const SettingsScreen: React.FC = () => {
  const navigate = useGameStore((s) => s.navigate);
  const recentMatches = useGameStore((s) => s.recentMatches);
  const prog = useProgressionStore();
  const [tab, setTab] = useState<SettingsTab>('gameplay');
  const [confirmReset, setConfirmReset] = useState(false);

  const cue = getCueSkin(prog.equippedCueId);
  const table = getTableSkin(prog.equippedTableId);
  const totalSkins = prog.ownedCueIds.length + prog.ownedTableIds.length + prog.ownedBallSetIds.length;

  const winRate =
    prog.stats.gamesPlayed > 0
      ? Math.round((prog.stats.wins / prog.stats.gamesPlayed) * 100)
      : 0;
  const totalShots = recentMatches.reduce((acc, m) => acc + m.shots, 0);
  const accuracy =
    totalShots > 0 ? Math.round((prog.stats.ballsPocketed / (totalShots * 1.5)) * 100) : 0;
  const avgShots = recentMatches.length > 0 ? Math.round(totalShots / recentMatches.length) : 0;

  const performanceMetrics = [
    {
      icon: Trophy,
      label: 'Total Wins',
      value: formatNumber(prog.stats.wins),
      iconBg: 'bg-[#F05A1A]/12 text-[#F05A1A]',
      valueColor: 'text-[#F05A1A]',
    },
    {
      icon: Percent,
      label: 'Win Rate',
      value: `${winRate}%`,
      iconBg: 'bg-emerald-500/12 text-emerald-600',
      valueColor: winRate >= 50 ? 'text-emerald-600' : 'text-[#111111]',
    },
    {
      icon: CircleDot,
      label: 'Balls Potted',
      value: formatNumber(prog.stats.ballsPocketed),
      iconBg: 'bg-blue-500/12 text-blue-600',
      valueColor: 'text-[#111111]',
    },
    {
      icon: Hash,
      label: 'Avg Shots',
      value: avgShots ? formatNumber(avgShots) : '-',
      iconBg: 'bg-violet-500/12 text-violet-600',
      valueColor: 'text-[#111111]',
    },
    {
      icon: Target,
      label: 'Est. Accuracy',
      value: `${accuracy}%`,
      iconBg: 'bg-amber-500/12 text-amber-600',
      valueColor: 'text-[#F05A1A]',
    },
    {
      icon: Flame,
      label: 'Best Streak',
      value: formatNumber(prog.stats.bestStreak),
      iconBg: 'bg-rose-500/12 text-rose-600',
      valueColor: 'text-[#111111]',
    },
  ];

  const tabs: Array<{ id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'gameplay', label: 'Gameplay', icon: Settings2 },
    { id: 'visuals', label: 'Visuals', icon: Eye },
    { id: 'stats', label: 'Stats', icon: Activity },
    { id: 'wallet', label: 'Wallet', icon: Wallet },
    ...(DEV_MODE_ENABLED ? [{ id: 'dev' as const, label: 'Dev', icon: Code2 }] : []),
  ];

  return (
    <div className="h-dvh w-dvw bg-gradient-to-br from-[#F2F2F4] via-[#F7F7F9] to-[#EFEFF2] flex flex-col safe-area-landscape overflow-hidden relative">
      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 sm:gap-2 relative z-10 overflow-hidden">
        <TopBar
          title="Settings"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('menu');
          }}
          rightContent={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  navigate('inventory');
                }}
                className="min-h-[44px] min-w-[44px] px-2.5 rounded-full bg-white border border-[#E2E2E7] text-[11px] font-bold text-[#111111] hover:bg-[#F7F7F9] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Backpack className="w-3.5 h-3.5 text-[#F05A1A]" />
                <span className="hidden sm:inline">{totalSkins} skins</span>
              </button>
              <Chip
                variant="neutral"
                className="bg-white border border-[#E2E2E7] text-[#111111] font-num"
              >
                <CurrencyIcon className="w-3.5 h-3.5" strokeWidth={2.2} />
                <span className="font-bold text-[12px]">{formatNumber(prog.coins)}</span>
              </Chip>
            </div>
          }
        />

        {/* Main Zero-Scroll Tabbed Container */}
        <div className="flex-1 min-h-0 bg-white/95 rounded-2xl shadow-[0_10px_28px_rgba(17,17,17,0.07)] overflow-hidden flex flex-col border border-[#E6E6EB]">
          {/* Single-Row Tab Bar (44px+ targets) */}
          <div
            className={`shrink-0 grid ${
              DEV_MODE_ENABLED ? 'grid-cols-5' : 'grid-cols-4'
            } gap-1 p-1.5 bg-[#F4F4F7] border-b border-[#E6E6EB]`}
          >
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap();
                    setTab(t.id);
                  }}
                  className={`min-h-[44px] px-1.5 rounded-xl text-[11px] sm:text-[12px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-[#111111] text-white shadow-sm'
                      : 'bg-white/70 text-[#6E6E74] hover:text-[#111111]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Panel Content (Zero Scroll) */}
          <div className="flex-1 min-h-0 p-2 sm:p-3 flex flex-col overflow-hidden">
            {tab === 'gameplay' && (
              <div className="flex-1 min-h-0 grid grid-cols-2 sm:grid-cols-3 grid-rows-3 sm:grid-rows-2 gap-1.5 sm:gap-2">
                <PrefCard
                  icon={<Volume2 className="w-4 h-4 text-white" strokeWidth={2} />}
                  iconBg="bg-gradient-to-br from-[#F05A1A] to-[#ff7a3d]"
                  title="Sound effects"
                  subtitle="Cue strike, clacks, pockets"
                  control={
                    <Toggle
                      checked={!prog.settings.muted}
                      onChange={() => prog.toggleMute()}
                      label="Toggle sound"
                    />
                  }
                />
                <PrefCard
                  icon={<Smartphone className="w-4 h-4 text-white" strokeWidth={2} />}
                  iconBg="bg-gradient-to-br from-purple-500 to-purple-600"
                  title="Haptic feedback"
                  subtitle="Tactile pulse on breaks"
                  control={
                    <Toggle
                      checked={prog.settings.hapticsEnabled}
                      onChange={() => {
                        soundEngine.playUiTap();
                        prog.updateSettings({ hapticsEnabled: !prog.settings.hapticsEnabled });
                      }}
                      label="Toggle haptics"
                    />
                  }
                />
                <PrefCard
                  icon={<MousePointer2 className="w-4 h-4 text-white" strokeWidth={2} />}
                  iconBg="bg-gradient-to-br from-blue-500 to-blue-600"
                  title="Left-handed play"
                  subtitle="Swap power & fine-aim rails"
                  control={
                    <Toggle
                      checked={prog.settings.leftHanded}
                      onChange={() => {
                        soundEngine.playUiTap();
                        prog.updateSettings({ leftHanded: !prog.settings.leftHanded });
                      }}
                      label="Toggle left-handed"
                    />
                  }
                />
                <PrefCard
                  icon={<Target className="w-4 h-4 text-white" strokeWidth={2} />}
                  iconBg="bg-gradient-to-br from-emerald-500 to-emerald-600"
                  title="Auto-call pocket"
                  subtitle="Select clear target pocket"
                  control={
                    <Toggle
                      checked={prog.settings.autoCallPocket}
                      onChange={() => {
                        soundEngine.playUiTap();
                        prog.updateSettings({ autoCallPocket: !prog.settings.autoCallPocket });
                      }}
                      label="Toggle auto-call"
                    />
                  }
                />
                <PrefCard
                  icon={<ShieldCheck className="w-4 h-4 text-white" strokeWidth={2} />}
                  iconBg="bg-gradient-to-br from-teal-500 to-teal-600"
                  title="Auto-pause"
                  subtitle="Pause when backgrounded"
                  control={
                    <Toggle
                      checked={prog.autoPauseOnBlur}
                      onChange={() => {
                        soundEngine.playUiTap();
                        prog.toggleAutoPauseOnBlur();
                      }}
                      label="Toggle auto-pause"
                    />
                  }
                />
                <div className="rounded-2xl bg-white/85 border border-[#ECECEE] px-3 py-1.5 flex items-center justify-between gap-2 shadow-sm min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-red-500/12 flex items-center justify-center shrink-0">
                      <Trash2 className="w-4 h-4 text-red-500" strokeWidth={2} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12px] font-bold text-[#111111] truncate">Reset save</div>
                      <div className="text-[10px] text-[#7A7A80] truncate">Clear local progress</div>
                    </div>
                  </div>
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap();
                        setConfirmReset(true);
                      }}
                      className="min-h-[44px] min-w-[54px] px-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 text-[11px] font-bold cursor-pointer shrink-0"
                    >
                      Reset
                    </button>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="min-h-[44px] min-w-[44px] px-2 rounded-xl bg-[#F4F4F6] text-[#111111] text-[11px] font-bold cursor-pointer"
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          prog.resetSave();
                          setConfirmReset(false);
                        }}
                        className="min-h-[44px] min-w-[44px] px-2 rounded-xl bg-red-500 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Yes
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'visuals' && (
              <div className="flex-1 min-h-0 grid grid-cols-2 gap-2 overflow-hidden">
                <div className="flex flex-col justify-between gap-2 min-h-0">
                  <div className="flex-1 rounded-2xl bg-white/85 border border-[#ECECEE] px-3 py-2 flex items-center justify-between gap-2 shadow-sm">
                    <div className="min-w-0">
                      <div className="text-[12px] font-bold text-[#111111] truncate">Aiming guideline</div>
                      <div className="text-[10px] text-[#7A7A80] truncate">Pro shortens sightlines</div>
                    </div>
                    <Segmented
                      options={['standard', 'pro'] as const}
                      value={prog.settings.guideDifficulty}
                      onChange={(v) => prog.updateSettings({ guideDifficulty: v as 'standard' | 'pro' })}
                    />
                  </div>
                  <div className="flex-1 rounded-2xl bg-white/85 border border-[#ECECEE] px-3 py-2 flex items-center justify-between gap-2 shadow-sm">
                    <div className="min-w-0">
                      <div className="text-[12px] font-bold text-[#111111] truncate">Graphics quality</div>
                      <div className="text-[10px] text-[#7A7A80] truncate">3D balls & shadows</div>
                    </div>
                    <Segmented
                      options={['low', 'medium', 'high'] as const}
                      value={prog.settings.renderQuality}
                      onChange={(v) =>
                        prog.updateSettings({ renderQuality: v as 'low' | 'medium' | 'high' })
                      }
                    />
                  </div>
                </div>

                <div className="flex flex-col justify-between gap-2 min-h-0">
                  <div className="flex-1 rounded-2xl bg-white/95 border border-[#ECECEE] px-3 py-1.5 flex flex-col justify-center gap-1.5 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shrink-0">
                          <Sliders className="w-3.5 h-3.5 text-white" strokeWidth={2} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[12px] font-bold text-[#111111] truncate">
                            Aim sensitivity &amp; speed
                          </div>
                          <div className="text-[10px] text-[#7A7A80] truncate">
                            Drag precision &amp; reaction speed
                          </div>
                        </div>
                      </div>
                      <span className="text-[12px] font-black font-num text-[#F05A1A] shrink-0">
                        {prog.settings.fineAimSensitivity.toFixed(1)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Aim sensitivity"
                      min={0.3}
                      max={2.0}
                      step={0.1}
                      value={prog.settings.fineAimSensitivity}
                      onChange={(e) =>
                        prog.updateSettings({ fineAimSensitivity: Number(e.target.value) })
                      }
                      className="w-full h-5 accent-[#F05A1A] cursor-pointer"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold text-[#6E6E74] shrink-0">
                        Reaction speed
                      </span>
                      <Segmented
                        options={['slow', 'normal', 'fast'] as const}
                        value={prog.settings.aimSpeed}
                        onChange={(v) =>
                          prog.updateSettings({ aimSpeed: v as 'slow' | 'normal' | 'fast' })
                        }
                      />
                    </div>
                  </div>

                  <div className="flex-1 rounded-2xl bg-white/85 border border-[#ECECEE] px-3 py-2 flex items-center justify-between gap-2 shadow-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#F05A1A] to-[#ff7a3d] flex items-center justify-center font-black text-white text-xs shrink-0">
                        P1
                      </div>
                      <div className="min-w-0">
                        <div className="text-[12px] font-bold text-[#111111] truncate">Active Loadout</div>
                        <div className="text-[10px] text-[#7A7A80] truncate">
                          {cue.name} · {table.name}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap();
                        navigate('inventory');
                      }}
                      className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#111111] text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      Gear
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {tab === 'stats' && (
              <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
                <div className="shrink-0 flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2.5 py-1 rounded-full bg-[#F05A1A]/12 text-[11px] font-bold text-[#F05A1A]">
                      {prog.dailyStreak}d streak
                    </span>
                    <span className="text-[11px] font-bold font-num text-[#6E6E74] truncate">
                      {formatNumber(prog.stats.gamesPlayed)} matches played
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap();
                      navigate('stats');
                    }}
                    className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#F4F4F7] border border-[#E2E2E7] text-[11px] font-bold text-[#111111] flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    Full Stats
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex-1 min-h-0 grid grid-cols-3 grid-rows-2 gap-2">
                  {performanceMetrics.map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-xl bg-white border border-[#ECECEE] shadow-sm p-2 sm:p-2.5 flex flex-col justify-between min-h-0"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${stat.iconBg}`}
                        >
                          <stat.icon className="w-3 h-3" strokeWidth={2.2} />
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wide text-[#7A7A80] truncate">
                          {stat.label}
                        </span>
                      </div>
                      <span className={`text-[clamp(16px,2.8dvw,22px)] font-black font-num leading-none ${stat.valueColor}`}>
                        {stat.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'wallet' && (
              <div className="flex-1 min-h-0 flex flex-col gap-1.5 overflow-hidden">
                <div className="shrink-0 flex items-center justify-between gap-2">
                  <div className="text-[11px] text-[#6E6E74] font-num truncate">
                    Practice cap: {formatDollar(prog.practiceRemainingToday)}/{formatDollar(ECONOMY_CONFIG.practiceDailyCap)} ·{' '}
                    {formatNumber(prog.transactions.length)} transactions
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap();
                      navigate('wallet');
                    }}
                    className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#FFF1EA] border border-[#F05A1A]/25 text-[11px] font-bold text-[#F05A1A] flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    Full History
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  {prog.transactions.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-center">
                      <div>
                        <Wallet className="w-7 h-7 text-[#D2D2D8] mx-auto mb-1" />
                        <div className="text-[12px] text-[#8A8A8E]">No wallet activity yet</div>
                      </div>
                    </div>
                  ) : (
                    <PagedGrid
                      items={prog.transactions}
                      getKey={(tx) => tx.id}
                      minCols={1}
                      maxCols={2}
                      minRows={2}
                      maxRows={5}
                      minItemWidth={250}
                      minItemHeight={42}
                      gap={6}
                      renderItem={(tx) => {
                        const isPositive = tx.amount >= 0;
                        const Icon =
                          tx.type === 'prize'
                            ? Trophy
                            : tx.type === 'floor'
                            ? ShieldCheck
                            : tx.type === 'earn'
                            ? tx.reason.startsWith('Daily')
                              ? Sparkles
                              : ArrowDownLeft
                            : ArrowUpRight;
                        return (
                          <div className="w-full h-full px-2.5 rounded-xl bg-white border border-[#ECECEE] flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div
                                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                  isPositive
                                    ? 'bg-[#16A34A]/10 text-[#16A34A]'
                                    : 'bg-[#F4F4F6] text-[#8A8A8E]'
                                }`}
                              >
                                <Icon className="w-3.5 h-3.5" strokeWidth={2} />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[11px] font-bold text-[#111111] truncate">
                                  {tx.reason}
                                </div>
                                <div className="text-[9px] text-[#8A8A8E] truncate">
                                  {TYPE_LABELS[tx.type]} · {formatTxTime(tx.timestamp)}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`text-[11px] font-black font-num shrink-0 ${
                                isPositive ? 'text-[#16A34A]' : 'text-[#111111]'
                              }`}
                            >
                              {isPositive ? `+$${formatNumber(tx.amount)}` : `-$${formatNumber(Math.abs(tx.amount))}`}
                            </span>
                          </div>
                        );
                      }}
                    />
                  )}
                </div>
              </div>
            )}

            {DEV_MODE_ENABLED && tab === 'dev' && (
              <div className="flex-1 min-h-0 grid grid-cols-2 gap-2 content-start">
                <div className="rounded-2xl bg-white/85 border border-[#ECECEE] px-3 py-2 flex items-center justify-between gap-2 shadow-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center shrink-0">
                      <LineChart className="w-4 h-4 text-white" strokeWidth={2} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12px] font-bold text-[#111111] truncate">Economy debug</div>
                      <div className="text-[10px] text-[#7A7A80] truncate">Pacing simulator</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {prog.debugEconomy && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playUiTap();
                          navigate('simulator');
                        }}
                        className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl bg-[#FFF1EA] text-[#F05A1A] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        Sim
                      </button>
                    )}
                    <Toggle
                      checked={prog.debugEconomy}
                      onChange={() => {
                        soundEngine.playUiTap();
                        prog.toggleDebugEconomy();
                      }}
                      label="Toggle debug"
                    />
                  </div>
                </div>

                <div className="rounded-2xl bg-white/85 border border-[#ECECEE] px-3 py-2 flex items-center justify-between gap-2 shadow-sm">
                  <div className="min-w-0">
                    <div className="text-[12px] font-bold text-[#111111] truncate">Unlock everything</div>
                    <div className="text-[10px] font-bold text-[#F05A1A]">
                      {prog.isDevAllUnlocked() ? 'ACTIVE' : 'LOCKED'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={prog.isDevAllUnlocked()}
                      onClick={() => {
                        soundEngine.playUiTap();
                        prog.unlockAllDev();
                      }}
                      className={`min-h-[44px] min-w-[44px] px-3 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                        prog.isDevAllUnlocked()
                          ? 'bg-[#F4F4F6] text-[#8A8A8E] cursor-not-allowed'
                          : 'bg-[#F05A1A] text-white'
                      }`}
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Unlock</span>
                    </button>
                    <button
                      type="button"
                      disabled={!prog.isDevAllUnlocked()}
                      onClick={() => {
                        soundEngine.playUiTap();
                        prog.lockAllDev();
                      }}
                      className={`min-h-[44px] min-w-[44px] px-3 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                        prog.isDevAllUnlocked()
                          ? 'bg-[#111111] text-white'
                          : 'bg-[#F4F4F6] text-[#8A8A8E] cursor-not-allowed'
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Lock</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};