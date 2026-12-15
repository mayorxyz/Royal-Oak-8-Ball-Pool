import React, { useState } from 'react';
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Backpack,
  ChevronDown,
  ChevronRight,
  CircleDot,
  Coins,
  Flame,
  Hash,
  LineChart,
  Lock,
  Percent,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  Volume2,
  Smartphone,
  MousePointer2,
  Target,
  Eye,
  Sliders,
  Code2,
  Zap,
  Wallet,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getCueSkin, getTableSkin } from '../data/skins';
import { ECONOMY_CONFIG } from '../economy/config';
import { WalletTransactionType } from '../economy/wallet';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Chip, NavRail, TopBar } from './components';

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

// Clean, glass-style toggle
const Toggle: React.FC<{ checked: boolean; onChange: () => void; label: string }> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    className={`relative w-11 h-6 rounded-full p-0.5 transition-all duration-300 cursor-pointer shrink-0 ${
      checked
        ? 'bg-gradient-to-r from-[#F05A1A] to-[#ff7a3d] shadow-[inset_0_1px_2px_rgba(0,0,0,0.15)]'
        : 'bg-[#E6E6EB] shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)]'
    }`}
  >
    <div
      className={`w-5 h-5 rounded-full bg-white shadow-md transition-all duration-300 ${
        checked ? 'translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);

// Light segmented control
const Segmented: React.FC<{
  options: ReadonlyArray<string>;
  value: string;
  onChange: (v: string) => void;
}> = ({ options, value, onChange }) => (
  <div className="relative flex bg-white/60 backdrop-blur-sm rounded-full p-0.5 shrink-0 border border-white/80 shadow-sm">
    {options.map((opt) => (
      <button
        key={opt}
        type="button"
        onClick={() => { soundEngine.playUiTap(); onChange(opt); }}
        className={`relative min-h-[28px] px-3 rounded-full text-[10px] font-bold uppercase tracking-wide transition-all duration-200 ${
          value === opt
            ? 'bg-white text-[#111111] shadow-sm'
            : 'text-[#8A8A8E] hover:text-[#111111]'
        }`}
      >
        {opt}
      </button>
    ))}
  </div>
);

// Preference row with soft icon badge
const PrefRow: React.FC<{
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  subtitle: string;
  control: React.ReactNode;
}> = ({ icon, iconBg, title, subtitle, control }) => (
  <div className="flex items-center justify-between gap-3 py-2 group">
    <div className="flex items-center gap-3 min-w-0">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconBg} shadow-sm transition-transform group-hover:scale-105`}>
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[12px] font-bold text-[#111111]">{title}</div>
        <div className="text-[10px] text-[#8A8A8E] truncate">{subtitle}</div>
      </div>
    </div>
    {control}
  </div>
);

// Glass card wrapper
const GlassCard: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => (
  <div className={`bg-white/70 backdrop-blur-xl rounded-2xl border border-white/80 shadow-[0_8px_32px_rgba(17,17,17,0.06)] ${className}`}>
    {children}
  </div>
);

export const SettingsScreen: React.FC = () => {
  const navigate = useGameStore((s) => s.navigate);
  const recentMatches = useGameStore((s) => s.recentMatches);
  const prog = useProgressionStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const [metricsOpen, setMetricsOpen] = useState(false);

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
      value: prog.stats.wins,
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
      value: prog.stats.ballsPocketed,
      iconBg: 'bg-blue-500/12 text-blue-600',
      valueColor: 'text-[#111111]',
    },
    {
      icon: Hash,
      label: 'Avg Shots',
      value: avgShots || '-',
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
      value: prog.stats.bestStreak,
      iconBg: 'bg-rose-500/12 text-rose-600',
      valueColor: 'text-[#111111]',
    },
  ];

  return (
    <div className="h-dvh w-dvw bg-gradient-to-br from-[#F2F2F4] via-[#F7F7F9] to-[#EFEFF2] flex flex-col safe-area-landscape overflow-hidden relative">
      {/* Decorative ambient blobs */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-[#F05A1A]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />

      <NavRail activeTab="profile" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2 p-2 relative z-10">
        <TopBar
          title="Settings"
          leftMode="none"
          rightContent={
            <Chip variant="neutral" className="bg-white/70 backdrop-blur-xl border-white/80 text-[#111111] font-num">
              <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={2} />
              <span className="font-bold text-[12px]">{prog.coins.toLocaleString()}</span>
            </Chip>
          }
        />

        {/* SINGLE GLASS CARD */}
        <div className="flex-1 min-h-0 bg-white/60 backdrop-blur-2xl rounded-2xl shadow-[0_12px_40px_rgba(17,17,17,0.08)] overflow-hidden flex flex-col landscape:flex-row border border-white/80">
          
          {/* LEFT: Profile + Preferences (60%) */}
          <div className="landscape:w-[60%] portrait:w-full flex flex-col min-h-0 border-b landscape:border-b-0 landscape:border-r border-[#ECECEE]/60">
            
            {/* Profile Header */}
            <div className="shrink-0 p-4 bg-gradient-to-br from-white/80 to-white/40 backdrop-blur-xl border-b border-[#ECECEE]/60">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#F05A1A] to-[#ff7a3d] flex items-center justify-center font-black text-white text-base shadow-lg ring-2 ring-white">
                      P1
                    </div>
                    <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-white border-2 border-[#F05A1A] flex items-center justify-center shadow-sm">
                      <Sparkles className="w-2.5 h-2.5 text-[#F05A1A]" strokeWidth={2.5} />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-black text-[#111111]">Player Profile</div>
                    <div className="text-[10px] text-[#8A8A8E] truncate">{cue.name} · {table.name}</div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <div className="px-2 py-0.5 rounded-full bg-[#F05A1A]/10 backdrop-blur-sm border border-[#F05A1A]/20 text-[10px] font-bold text-[#F05A1A]">
                    🔥 {prog.dailyStreak}d streak
                  </div>
                  <button
                    onClick={() => { soundEngine.playUiTap(); navigate('inventory'); }}
                    className="px-2.5 py-1 rounded-full bg-white/70 backdrop-blur-sm border border-white/80 text-[10px] font-bold text-[#111111] hover:bg-white/90 transition-colors flex items-center gap-1 shadow-sm"
                  >
                    <Backpack className="w-3 h-3" />
                    {totalSkins} skins
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable Preferences */}
            <div className="flex-1 min-h-0 overflow-y-auto custom-scroll px-4 py-3 space-y-4 bg-gradient-to-b from-transparent to-white/30">

              {/* Performance Metrics Section */}
              <div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap();
                    setMetricsOpen((open) => !open);
                  }}
                  aria-expanded={metricsOpen}
                  className="w-full flex items-center justify-between mb-2 px-1 press-feedback rounded-lg"
                >
                  <div className="flex items-center gap-1.5">
                    <Activity className="w-3 h-3 text-[#F05A1A]" />
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-[#8A8A8E]">
                      Performance Metrics
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-bold font-num text-[#8A8A8E]">
                      {prog.stats.gamesPlayed} matches
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#8A8A8E] transition-transform duration-200 ${
                        metricsOpen ? 'rotate-0' : '-rotate-90'
                      }`}
                    />
                  </div>
                </button>
                {metricsOpen && (
                  <GlassCard className="p-2.5 grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {performanceMetrics.map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-xl bg-white/80 border border-[#ECECEE]/80 shadow-sm p-2.5 flex flex-col justify-between min-h-[64px] transition-transform hover:-translate-y-0.5"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${stat.iconBg}`}
                          >
                            <stat.icon className="w-3 h-3" strokeWidth={2.2} />
                          </span>
                          <span className="text-[9px] font-bold uppercase tracking-wide text-[#8A8A8E] truncate">
                            {stat.label}
                          </span>
                        </div>
                        <span
                          className={`text-xl font-black font-num leading-none ${stat.valueColor}`}
                        >
                          {stat.value}
                        </span>
                      </div>
                    ))}
                  </GlassCard>
                )}
              </div>

              {/* Gameplay Section */}
              <div>
                <div className="flex items-center gap-1.5 mb-2 px-1">
                  <Settings2 className="w-3 h-3 text-[#F05A1A]" />
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-[#8A8A8E]">Gameplay</h3>
                </div>
                <GlassCard className="p-3 divide-y divide-[#ECECEE]/60">
                  <PrefRow
                    icon={<Volume2 className="w-4 h-4 text-white" strokeWidth={2} />}
                    iconBg="bg-gradient-to-br from-[#F05A1A] to-[#ff7a3d]"
                    title="Sound effects"
                    subtitle="Cue strike, clacks, pockets"
                    control={<Toggle checked={!prog.settings.muted} onChange={() => prog.toggleMute()} label="Toggle sound" />}
                  />
                  <PrefRow
                    icon={<Smartphone className="w-4 h-4 text-white" strokeWidth={2} />}
                    iconBg="bg-gradient-to-br from-purple-500 to-purple-600"
                    title="Haptic feedback"
                    subtitle="Tactile pulse on breaks"
                    control={
                      <Toggle
                        checked={prog.settings.hapticsEnabled}
                        onChange={() => { soundEngine.playUiTap(); prog.updateSettings({ hapticsEnabled: !prog.settings.hapticsEnabled }); }}
                        label="Toggle haptics"
                      />
                    }
                  />
                  <PrefRow
                    icon={<MousePointer2 className="w-4 h-4 text-white" strokeWidth={2} />}
                    iconBg="bg-gradient-to-br from-blue-500 to-blue-600"
                    title="Swap power slider"
                    subtitle="Left-handed play"
                    control={
                      <Toggle
                        checked={prog.settings.leftHanded}
                        onChange={() => { soundEngine.playUiTap(); prog.updateSettings({ leftHanded: !prog.settings.leftHanded }); }}
                        label="Toggle left-handed"
                      />
                    }
                  />
                  <PrefRow
                    icon={<Target className="w-4 h-4 text-white" strokeWidth={2} />}
                    iconBg="bg-gradient-to-br from-emerald-500 to-emerald-600"
                    title="Auto-call pocket"
                    subtitle="Select clear target pocket"
                    control={
                      <Toggle
                        checked={prog.settings.autoCallPocket}
                        onChange={() => { soundEngine.playUiTap(); prog.updateSettings({ autoCallPocket: !prog.settings.autoCallPocket }); }}
                        label="Toggle auto-call"
                      />
                    }
                  />
                </GlassCard>
              </div>

              {/* Visuals Section */}
              <div>
                <div className="flex items-center gap-1.5 mb-2 px-1">
                  <Eye className="w-3 h-3 text-[#F05A1A]" />
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-[#8A8A8E]">Visuals</h3>
                </div>
                <GlassCard className="p-3 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-cyan-600 flex items-center justify-center shadow-sm">
                        <Eye className="w-4 h-4 text-white" strokeWidth={2} />
                      </div>
                      <div>
                        <div className="text-[12px] font-bold text-[#111111]">Aiming guideline</div>
                        <div className="text-[10px] text-[#8A8A8E]">Pro shortens sightlines</div>
                      </div>
                    </div>
                    <Segmented
                      options={['standard', 'pro'] as const}
                      value={prog.settings.guideDifficulty}
                      onChange={(v) => prog.updateSettings({ guideDifficulty: v as 'standard' | 'pro' })}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-500 to-pink-600 flex items-center justify-center shadow-sm">
                        <Sliders className="w-4 h-4 text-white" strokeWidth={2} />
                      </div>
                      <div>
                        <div className="text-[12px] font-bold text-[#111111]">Graphics quality</div>
                        <div className="text-[10px] text-[#8A8A8E]">3D balls, bevels, shadows</div>
                      </div>
                    </div>
                    <Segmented
                      options={['low', 'medium', 'high'] as const}
                      value={prog.settings.renderQuality}
                      onChange={(v) => prog.updateSettings({ renderQuality: v as 'low' | 'medium' | 'high' })}
                    />
                  </div>
                  <div className="pt-2 border-t border-[#ECECEE]/60">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shadow-sm">
                          <Sliders className="w-4 h-4 text-white" strokeWidth={2} />
                        </div>
                        <div>
                          <div className="text-[12px] font-bold text-[#111111]">Fine-aim sensitivity</div>
                          <div className="text-[10px] text-[#8A8A8E]">Precision multiplier</div>
                        </div>
                      </div>
                      <span className="text-[11px] font-black font-num text-[#F05A1A]">
                        {prog.settings.fineAimSensitivity.toFixed(1)}x
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={1.6}
                      step={0.1}
                      value={prog.settings.fineAimSensitivity}
                      onChange={(e) => prog.updateSettings({ fineAimSensitivity: Number(e.target.value) })}
                      className="w-full h-1 rounded-full appearance-none bg-[#E6E6EB] accent-[#F05A1A] cursor-pointer"
                    />
                  </div>
                </GlassCard>
              </div>

              {/* Developer Section */}
              <div>
                <div className="flex items-center gap-1.5 mb-2 px-1">
                  <Code2 className="w-3 h-3 text-[#F05A1A]" />
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-[#8A8A8E]">Developer</h3>
                </div>
                <GlassCard className="p-3 divide-y divide-[#ECECEE]/60">
                  <PrefRow
                    icon={<LineChart className="w-4 h-4 text-white" strokeWidth={2} />}
                    iconBg="bg-gradient-to-br from-indigo-500 to-indigo-600"
                    title="Economy debug"
                    subtitle="Show pacing simulator"
                    control={
                      <Toggle
                        checked={prog.debugEconomy}
                        onChange={() => { soundEngine.playUiTap(); prog.toggleDebugEconomy(); }}
                        label="Toggle debug"
                      />
                    }
                  />
                  {prog.debugEconomy && (
                    <button
                      onClick={() => { soundEngine.playUiTap(); navigate('simulator'); }}
                      className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#F05A1A]/5 rounded-lg px-2 -mx-2 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-[#F05A1A]" />
                        <span className="text-[11px] font-bold text-[#111111]">Open simulator</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-[#8A8A8E]" />
                    </button>
                  )}
                  <div className="py-2.5">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Unlock className="w-4 h-4 text-[#F05A1A]" />
                        <span className="text-[11px] font-bold text-[#111111]">Unlock everything</span>
                      </div>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${prog.isDevAllUnlocked() ? 'bg-[#F05A1A]/15 text-[#F05A1A]' : 'bg-[#F4F4F6] text-[#8A8A8E]'}`}>
                        {prog.isDevAllUnlocked() ? 'ACTIVE' : 'LOCKED'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        disabled={prog.isDevAllUnlocked()}
                        onClick={() => { soundEngine.playUiTap(); prog.unlockAllDev(); }}
                        className={`min-h-[32px] rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-all ${
                          prog.isDevAllUnlocked() ? 'bg-[#F4F4F6] text-[#8A8A8E]' : 'bg-[#F05A1A] text-white hover:bg-[#DF4E12] shadow-sm'
                        }`}
                      >
                        <Unlock className="w-3 h-3" /> Unlock
                      </button>
                      <button
                        disabled={!prog.isDevAllUnlocked()}
                        onClick={() => { soundEngine.playUiTap(); prog.lockAllDev(); }}
                        className={`min-h-[32px] rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-all ${
                          prog.isDevAllUnlocked() ? 'bg-[#111111] text-white hover:bg-[#222]' : 'bg-[#F4F4F6] text-[#8A8A8E]'
                        }`}
                      >
                        <Lock className="w-3 h-3" /> Lock
                      </button>
                    </div>
                    {prog.isDevAllUnlocked() && (
                      <div className="mt-2 pt-2 border-t border-[#ECECEE]/60">
                        <PrefRow
                          icon={<ShieldCheck className="w-4 h-4 text-white" strokeWidth={2} />}
                          iconBg="bg-gradient-to-br from-teal-500 to-teal-600"
                          title="Auto-pause on blur"
                          subtitle="Pause when losing focus"
                          control={
                            <Toggle
                              checked={prog.autoPauseOnBlur}
                              onChange={() => { soundEngine.playUiTap(); prog.toggleAutoPauseOnBlur(); }}
                              label="Toggle auto-pause"
                            />
                          }
                        />
                      </div>
                    )}
                  </div>
                  <div className="py-2.5">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Trash2 className="w-4 h-4 text-red-500" />
                        <span className="text-[11px] font-bold text-[#111111]">Reset progress</span>
                      </div>
                    </div>
                    {!confirmReset ? (
                      <button
                        onClick={() => setConfirmReset(true)}
                        className="w-full min-h-[32px] rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-bold hover:bg-red-500/15 transition-colors"
                      >
                        Reset save
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setConfirmReset(false)}
                          className="min-h-[32px] rounded-lg bg-[#F4F4F6] text-[#111111] text-[10px] font-bold hover:bg-[#ECECEE] transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => { prog.resetSave(); setConfirmReset(false); }}
                          className="min-h-[32px] rounded-lg bg-red-500 text-white text-[10px] font-bold hover:bg-red-600 transition-colors shadow-sm"
                        >
                          Confirm
                        </button>
                      </div>
                    )}
                  </div>
                </GlassCard>
              </div>
            </div>
          </div>

          {/* RIGHT: Wallet History (40%) */}
          <div className="landscape:w-[40%] portrait:w-full flex flex-col min-h-0 bg-gradient-to-b from-white/40 to-white/20 backdrop-blur-xl">
            <div className="px-4 py-3 border-b border-[#ECECEE]/60 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#F05A1A] to-[#ff7a3d] flex items-center justify-center shadow-sm">
                  <Wallet className="w-4 h-4 text-white" strokeWidth={2} />
                </div>
                <div>
                  <h3 className="text-[11px] font-black uppercase tracking-widest text-[#111111]">Wallet Feed</h3>
                  <div className="text-[9px] text-[#8A8A8E] font-num">
                    {prog.practiceRemainingToday}/{ECONOMY_CONFIG.practiceDailyCap} practice · {prog.transactions.length} tx
                  </div>
                </div>
              </div>
              <button
                onClick={() => { soundEngine.playUiTap(); navigate('wallet'); }}
                className="px-2.5 py-1 rounded-full bg-white/70 backdrop-blur-sm border border-white/80 text-[10px] font-bold text-[#F05A1A] hover:bg-white/90 transition-colors shadow-sm"
              >
                Full view
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto custom-scroll">
              {prog.transactions.length === 0 ? (
                <div className="h-full flex items-center justify-center p-4">
                  <div className="text-center">
                    <Wallet className="w-8 h-8 text-[#D9D9DD] mx-auto mb-2" />
                    <div className="text-[11px] text-[#8A8A8E]">No activity yet</div>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-[#ECECEE]/60">
                  {prog.transactions.map((tx) => {
                    const isPositive = tx.amount >= 0;
                    const Icon =
                      tx.type === 'prize' ? Trophy :
                      tx.type === 'floor' ? ShieldCheck :
                      tx.type === 'earn' ? (tx.reason.startsWith('Daily') ? Sparkles : ArrowDownLeft) :
                      ArrowUpRight;

                    return (
                      <div
                        key={tx.id}
                        className="px-3 py-2.5 flex items-center justify-between gap-2 hover:bg-white/40 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              isPositive
                                ? 'bg-[#F05A1A]/10 text-[#F05A1A]'
                                : 'bg-[#F4F4F6] text-[#8A8A8E]'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" strokeWidth={2} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-[#111111] truncate">{tx.reason}</div>
                            <div className="text-[9px] text-[#8A8A8E]">
                              {TYPE_LABELS[tx.type]} · {formatTxTime(tx.timestamp)}
                            </div>
                          </div>
                        </div>
                        <div
                          className={`text-[11px] font-black font-num shrink-0 ${
                            isPositive ? 'text-[#F05A1A]' : 'text-[#111111]'
                          }`}
                        >
                          {isPositive ? `+${tx.amount}` : tx.amount}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};