import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Backpack,
  ChevronRight,
  Coins,
  Gift,
  LineChart,
  Lock,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getCueSkin, getTableSkin } from '../data/skins';
import { ECONOMY_CONFIG } from '../economy/config';
import { dailyLoginReward } from '../economy/formulas';
import { WalletTransactionType } from '../economy/wallet';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Card, Chip, NavRail, TopBar } from './components';

const OrangeToggle: React.FC<{
  checked: boolean;
  onChange: () => void;
  label: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    className={`press-feedback w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
      checked ? 'bg-[#F05A1A]' : 'bg-[#D9D9DD]'
    }`}
  >
    <div
      className={`w-6 h-6 rounded-full bg-white shadow-soft transition-transform duration-150 ${
        checked ? 'translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);

const TYPE_LABELS: Record<WalletTransactionType, string> = {
  earn: 'Earned',
  prize: 'Match prize',
  spend: 'Shop purchase',
  fee: 'Entry fee',
  floor: 'Floor protection',
};

function formatTxTime(ts: number): string {
  const d = new Date(ts);
  const month = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return `${month} · ${time}`;
}

export const SettingsScreen: React.FC = () => {
  const navigate = useGameStore((s) => s.navigate);
  const prog = useProgressionStore();
  const [confirmReset, setConfirmReset] = useState(false);

  const cue = getCueSkin(prog.equippedCueId);
  const table = getTableSkin(prog.equippedTableId);
  const canClaimDaily = prog.canClaimDaily();

  return (
    <div className="h-dvh w-screen bg-[#F2F2F4] flex safe-area-landscape gap-3 overflow-hidden">
      <NavRail activeTab="profile" />

      <div className="flex-1 min-w-0 h-full flex flex-col gap-2.5 h-compact:gap-2 overflow-hidden">
        <TopBar
          title="Profile & settings"
          leftMode="none"
          rightContent={
            <div className="flex items-center gap-2">
              <Chip variant="neutral" className="py-2 px-3 rounded-full bg-white border border-[#ECECEE]">
                <Coins className="w-4 h-4 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[13px]">{prog.coins}</span>
              </Chip>
              <button
                type="button"
                onClick={() => prog.toggleMute()}
                aria-label={prog.settings.muted ? 'Unmute audio' : 'Mute audio'}
                className="press-feedback w-11 h-11 rounded-full bg-white border border-[#ECECEE] flex items-center justify-center text-[#111111] cursor-pointer"
              >
                {prog.settings.muted ? (
                  <VolumeX className="w-5 h-5 text-[#8A8A8E]" strokeWidth={1.75} />
                ) : (
                  <Volume2 className="w-5 h-5" strokeWidth={1.75} />
                )}
              </button>
            </div>
          }
        />

        {/* Two-Column Landscape Layout: Left Grouped Settings | Right Wallet History Panel */}
        <div className="flex-1 min-h-0 grid grid-cols-12 gap-3 overflow-hidden">
          {/* Left Column: Profile + Controls + Debug + Reset (scrolls inside its own column) */}
          <div className="col-span-6 h-full min-h-0 overflow-y-auto custom-scroll pr-1 space-y-2.5">
            {/* Profile & Daily Bonus */}
            <Card padding="sm" className="space-y-2.5">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#111111] text-white flex items-center justify-center font-bold text-[15px] shrink-0">
                    P1
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-[#111111]">Player profile</div>
                    <div className="text-[11px] text-[#8A8A8E] truncate">
                      {cue.name} · {table.name}
                    </div>
                  </div>
                </div>
                <Chip variant="accent">{prog.dailyStreak}d streak</Chip>
              </div>

              <div className="pt-2 border-t border-[#ECECEE] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[12px] text-[#111111]">
                  <Gift className="w-4 h-4 text-[#F05A1A] shrink-0" strokeWidth={1.75} />
                  <span className="truncate">
                    {canClaimDaily
                      ? `Daily bonus · +${dailyLoginReward(prog.dailyStreak + 1)}`
                      : 'Daily bonus claimed today'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!canClaimDaily}
                  onClick={() => {
                    soundEngine.playUiTap();
                    const res = prog.claimDailyBonus();
                    if (res) soundEngine.playWin();
                  }}
                  className={`press-feedback min-h-[34px] px-3 rounded-full text-[12px] font-semibold cursor-pointer shrink-0 ${
                    canClaimDaily
                      ? 'bg-[#F05A1A] text-white'
                      : 'bg-[#F4F4F6] text-[#8A8A8E] cursor-default'
                  }`}
                >
                  {canClaimDaily ? 'Claim' : 'Claimed'}
                </button>
              </div>

              <div className="pt-2 border-t border-[#ECECEE] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[12px] text-[#111111]">
                  <Backpack className="w-4 h-4 text-[#111111] shrink-0" strokeWidth={1.75} />
                  <span>
                    {prog.ownedCueIds.length + prog.ownedTableIds.length + prog.ownedBallSetIds.length}{' '}
                    skins · {prog.inventory.coinBoostPacks} boosts · {prog.inventory.mysteryCrates} crates
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap();
                    navigate('inventory');
                  }}
                  className="press-feedback min-h-[32px] px-3 rounded-full bg-[#111111] text-white text-[11px] font-semibold cursor-pointer shrink-0"
                >
                  Inventory
                </button>
              </div>
            </Card>

            {/* Preferences */}
            <Card padding="none" className="divide-y divide-[#ECECEE]">
              <div className="p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[14px] font-semibold text-[#111111]">Sound effects</div>
                  <div className="text-[11px] text-[#8A8A8E]">
                    Cue strike, ball clacks, and pocket drops
                  </div>
                </div>
                <OrangeToggle
                  checked={!prog.settings.muted}
                  onChange={() => prog.toggleMute()}
                  label="Toggle sound effects"
                />
              </div>

              <div className="p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[14px] font-semibold text-[#111111]">Haptic feedback</div>
                  <div className="text-[11px] text-[#8A8A8E]">
                    Tactile pulse on breaks and pockets
                  </div>
                </div>
                <OrangeToggle
                  checked={prog.settings.hapticsEnabled}
                  onChange={() => {
                    soundEngine.playUiTap();
                    prog.updateSettings({ hapticsEnabled: !prog.settings.hapticsEnabled });
                  }}
                  label="Toggle haptic feedback"
                />
              </div>

              <div className="p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[14px] font-semibold text-[#111111]">
                    Swap power slider
                  </div>
                  <div className="text-[11px] text-[#8A8A8E]">
                    Move power slider to right edge for left-handed play
                  </div>
                </div>
                <OrangeToggle
                  checked={prog.settings.leftHanded}
                  onChange={() => {
                    soundEngine.playUiTap();
                    prog.updateSettings({ leftHanded: !prog.settings.leftHanded });
                  }}
                  label="Swap power slider side for left-handed players"
                />
              </div>

              <div className="p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[14px] font-semibold text-[#111111]">
                    Auto-call pocket
                  </div>
                  <div className="text-[11px] text-[#8A8A8E]">
                    Automatically select clear target pocket when aiming
                  </div>
                </div>
                <OrangeToggle
                  checked={prog.settings.autoCallPocket}
                  onChange={() => {
                    soundEngine.playUiTap();
                    prog.updateSettings({ autoCallPocket: !prog.settings.autoCallPocket });
                  }}
                  label="Toggle auto-call pocket"
                />
              </div>

              <div className="p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[14px] font-semibold text-[#111111]">Aiming guideline</div>
                  <div className="text-[11px] text-[#8A8A8E]">
                    Pro shortens sightline and deflection lines
                  </div>
                </div>
                <div className="flex items-center gap-1 p-1 rounded-full bg-[#F4F4F6]">
                  {(['standard', 'pro'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap();
                        prog.updateSettings({ guideDifficulty: g });
                      }}
                      className={`min-h-[32px] px-2.5 rounded-full text-[11px] font-semibold capitalize cursor-pointer ${
                        prog.settings.guideDifficulty === g
                          ? 'bg-[#111111] text-white'
                          : 'text-[#8A8A8E]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[14px] font-semibold text-[#111111]">Graphics quality</div>
                  <div className="text-[11px] text-[#8A8A8E]">
                    High adds 3D rolling balls, bevels, and table shadows
                  </div>
                </div>
                <div className="flex items-center gap-1 p-1 rounded-full bg-[#F4F4F6]">
                  {(['low', 'medium', 'high'] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap();
                        prog.updateSettings({ renderQuality: q });
                      }}
                      className={`min-h-[32px] px-2.5 rounded-full text-[11px] font-semibold capitalize cursor-pointer ${
                        prog.settings.renderQuality === q
                          ? 'bg-[#111111] text-white'
                          : 'text-[#8A8A8E]'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="text-[14px] font-semibold text-[#111111]">Fine-aim sensitivity</div>
                  <span className="text-[12px] font-num font-semibold text-[#F05A1A]">
                    {prog.settings.fineAimSensitivity.toFixed(1)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={1.6}
                  step={0.1}
                  value={prog.settings.fineAimSensitivity}
                  onChange={(e) =>
                    prog.updateSettings({ fineAimSensitivity: Number(e.target.value) })
                  }
                  className="w-full accent-[#F05A1A] cursor-pointer"
                />
              </div>
            </Card>

            {/* Developer Economy Debug Toggle + Simulator Link */}
            <Card padding="none" className="divide-y divide-[#ECECEE]">
              <div className="p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[14px] font-semibold text-[#111111]">Economy debug mode</div>
                  <div className="text-[11px] text-[#8A8A8E]">
                    Show pacing simulator and curve charts
                  </div>
                </div>
                <OrangeToggle
                  checked={prog.debugEconomy}
                  onChange={() => {
                    soundEngine.playUiTap();
                    prog.toggleDebugEconomy();
                  }}
                  label="Toggle economy debug mode"
                />
              </div>

              {prog.debugEconomy && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap();
                    navigate('simulator');
                  }}
                  className="press-feedback w-full p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-[#F4F4F6] text-[#111111] flex items-center justify-center shrink-0">
                      <LineChart className="w-4 h-4" strokeWidth={1.75} />
                    </div>
                    <div>
                      <div className="text-[14px] font-semibold text-[#111111]">
                        Open economy simulator
                      </div>
                      <div className="text-[11px] text-[#8A8A8E]">
                        Test multi-day wallet curves and pacing
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#8A8A8E] shrink-0" strokeWidth={1.75} />
                </button>
              )}
            </Card>

            {/* Developer Unlock All Levels / Skins */}
            <Card padding="none" className="divide-y divide-[#ECECEE]">
              <div className="p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-[#111111]">
                    Developer · unlock everything
                  </div>
                  <div className="text-[11px] text-[#8A8A8E]">
                    {prog.isDevAllUnlocked()
                      ? 'All stages cleared (3★) and all skins owned · testing only'
                      : 'Unlock all levels, stars, and skins for testing'}
                  </div>
                </div>
                <Chip variant={prog.isDevAllUnlocked() ? 'accent' : 'neutral'}>
                  {prog.isDevAllUnlocked() ? 'Unlocked' : 'Locked'}
                </Chip>
              </div>

              <div className="p-3.5 flex items-center gap-2">
                <button
                  type="button"
                  disabled={prog.isDevAllUnlocked()}
                  onClick={() => {
                    soundEngine.playUiTap();
                    prog.unlockAllDev();
                  }}
                  className={`press-feedback flex-1 min-h-[38px] px-3.5 rounded-full text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 ${
                    prog.isDevAllUnlocked()
                      ? 'bg-[#F4F4F6] text-[#8A8A8E] cursor-default'
                      : 'bg-[#F05A1A] text-white cursor-pointer'
                  }`}
                >
                  <Unlock className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Unlock all
                </button>
                <button
                  type="button"
                  disabled={!prog.isDevAllUnlocked()}
                  onClick={() => {
                    soundEngine.playUiTap();
                    prog.lockAllDev();
                  }}
                  className={`press-feedback flex-1 min-h-[38px] px-3.5 rounded-full text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 ${
                    prog.isDevAllUnlocked()
                      ? 'bg-[#111111] text-white cursor-pointer'
                      : 'bg-[#F4F4F6] text-[#8A8A8E] cursor-default'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Lock again
                </button>
              </div>
            </Card>

            {/* Reset Save */}
            <Card padding="sm" className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[14px] font-semibold text-[#111111]">Reset progress</div>
                <div className="text-[11px] text-[#8A8A8E]">
                  Clear coins, stars, and unlocks
                </div>
              </div>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="press-feedback min-h-[38px] px-3.5 rounded-full bg-[#F4F4F6] text-[#111111] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Reset
                </button>
              ) : (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[36px] px-3 rounded-full bg-[#F4F4F6] text-[#111111] text-[12px] font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      prog.resetSave();
                      setConfirmReset(false);
                    }}
                    className="min-h-[36px] px-3 rounded-full bg-[#F05A1A] text-white text-[12px] font-semibold cursor-pointer"
                  >
                    Confirm
                  </button>
                </div>
              )}
            </Card>
          </div>

          {/* Right Column: Wallet History Panel */}
          <Card padding="none" className="col-span-6 h-full min-h-0 flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-[#ECECEE] flex items-center justify-between gap-2 shrink-0">
              <div>
                <h2 className="text-[15px] font-semibold text-[#111111]">Wallet history</h2>
                <div className="text-[11px] text-[#8A8A8E] font-num">
                  Practice {prog.practiceRemainingToday}/{ECONOMY_CONFIG.practiceDailyCap} left today ·{' '}
                  {prog.transactions.length} entries
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  navigate('wallet');
                }}
                className="text-[12px] font-medium text-[#F05A1A] hover:underline cursor-pointer shrink-0"
              >
                Expand
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto custom-scroll divide-y divide-[#ECECEE]">
              {prog.transactions.length === 0 ? (
                <div className="px-4 py-10 text-center text-[13px] text-[#8A8A8E]">
                  No wallet activity recorded yet.
                </div>
              ) : (
                prog.transactions.map((tx) => {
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
                    <div
                      key={tx.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                            isPositive
                              ? 'bg-[#FFF1EA] text-[#F05A1A]'
                              : 'bg-[#F4F4F6] text-[#111111]'
                          }`}
                        >
                          <Icon className="w-4 h-4" strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-[#111111] truncate">
                            {tx.reason}
                          </div>
                          <div className="text-[10px] text-[#8A8A8E]">
                            {TYPE_LABELS[tx.type]} · {formatTxTime(tx.timestamp)}
                          </div>
                        </div>
                      </div>

                      <div
                        className={`text-[13px] font-semibold font-num shrink-0 ${
                          isPositive ? 'text-[#F05A1A]' : 'text-[#111111]'
                        }`}
                      >
                        {isPositive ? `+${tx.amount}` : tx.amount}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
