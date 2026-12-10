import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ECONOMY_CONFIG } from '../economy/config';
import { WalletTransactionType } from '../economy/wallet';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Card, Chip, NavRail, TopBar } from './components';

const TYPE_LABELS: Record<WalletTransactionType, string> = {
  earn: 'Earned',
  prize: 'Match prize',
  spend: 'Shop purchase',
  fee: 'Entry fee',
  floor: 'Floor protection',
};

function formatTimestamp(ts: number): string {
  const d = new Date(ts);
  const month = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  return `${month} · ${time}`;
}

export const WalletHistoryScreen: React.FC = () => {
  const navigate = useGameStore((s) => s.navigate);
  const coins = useProgressionStore((s) => s.coins);
  const transactions = useProgressionStore((s) => s.transactions);
  const dailyStreak = useProgressionStore((s) => s.dailyStreak);
  const practiceRemaining = useProgressionStore((s) => s.practiceRemainingToday);

  return (
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-2.5 overflow-hidden">
      <NavRail activeTab="profile" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2.5 overflow-hidden">
        <TopBar
          title="Wallet history"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('settings');
          }}
          rightContent={
            <Chip variant="neutral" className="py-1.5 px-3 rounded-full bg-white border border-[#ECECEE]">
              <Coins className="w-4 h-4 text-[#F05A1A]" strokeWidth={1.75} />
              <span className="font-num font-semibold text-[13px]">{coins}</span>
            </Chip>
          }
        />

        <div className="flex-1 min-h-0 flex portrait:flex-col portrait:overflow-y-auto landscape:grid landscape:grid-cols-12 landscape:overflow-hidden gap-2.5 custom-scroll">
          <div className="landscape:col-span-4 landscape:h-full portrait:shrink-0 min-h-0 landscape:overflow-y-auto custom-scroll grid grid-cols-3 landscape:flex landscape:flex-col gap-2">
            <Card padding="sm" className="space-y-1">
              <div className="text-[12px] text-[#8A8A8E] truncate">Balance</div>
              <div className="text-[clamp(16px,3.2dvw,28px)] font-bold font-num text-[#111111] truncate">{coins}</div>
            </Card>
            <Card padding="sm" className="space-y-1">
              <div className="text-[12px] text-[#8A8A8E] truncate">Streak</div>
              <div className="text-[clamp(16px,2.8dvw,24px)] font-bold font-num text-[#F05A1A]">{dailyStreak}d</div>
            </Card>
            <Card padding="sm" className="space-y-1">
              <div className="text-[12px] text-[#8A8A8E] truncate">Practice cap</div>
              <div className="text-[clamp(16px,2.8dvw,24px)] font-bold font-num text-[#111111]">
                {practiceRemaining}/{ECONOMY_CONFIG.practiceDailyCap}
              </div>
            </Card>
          </div>

          <Card padding="none" className="landscape:col-span-8 landscape:h-full portrait:flex-1 portrait:min-h-[260px] min-h-0 flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-[#ECECEE] flex items-center justify-between shrink-0">
              <h2 className="text-[15px] font-semibold text-[#111111]">Recent transactions</h2>
              <span className="text-[12px] font-num text-[#8A8A8E]">
                {transactions.length} entries
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto custom-scroll divide-y divide-[#ECECEE]">
              {transactions.length === 0 ? (
                <div className="px-4 py-10 text-center text-[13px] text-[#8A8A8E]">
                  No wallet activity recorded yet.
                </div>
              ) : (
                transactions.map((tx) => {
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
                      className="px-4 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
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
                          <div className="text-[12px] text-[#8A8A8E]">
                            {TYPE_LABELS[tx.type]} · {formatTimestamp(tx.timestamp)}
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
