import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ECONOMY_CONFIG } from '../economy/config';
import { WalletTransactionType } from '../economy/wallet';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { formatDollar, formatNumber } from '../utils/format';
import { Card, Chip, CurrencyIcon, NavRail, PagedGrid, TopBar } from './components';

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
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex flex-row safe-area-landscape gap-2 overflow-hidden">
      <NavRail activeTab="profile" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 overflow-hidden">
        <TopBar
          title="Wallet history"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('settings');
          }}
          rightContent={
            <Chip variant="neutral" className="py-1.5 px-3 rounded-full bg-white dark:bg-[#141720]/90 border border-[#ECECEE] dark:border-white/14 text-[#111111] dark:text-[#F3F4F6]">
              <CurrencyIcon className="w-4 h-4" strokeWidth={2.4} />
              <span className="font-num font-semibold text-[13px]">{formatNumber(coins)}</span>
            </Chip>
          }
        />

        <div className="flex-1 min-h-0 grid grid-cols-12 overflow-hidden gap-2">
          {/* Left Summary Column */}
          <div className="col-span-4 h-full min-h-0 flex flex-col gap-1.5 overflow-hidden">
            <Card padding="sm" className="flex-1 min-h-0 flex flex-col justify-center">
              <div className="text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] truncate">Balance</div>
              <div className="text-[clamp(16px,2.8dvw,26px)] font-bold font-num text-[#16A34A] dark:text-[#4ADE80] truncate leading-tight">
                {formatDollar(coins)}
              </div>
            </Card>
            <Card padding="sm" className="flex-1 min-h-0 flex flex-col justify-center">
              <div className="text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] truncate">Daily streak</div>
              <div className="text-[clamp(16px,2.6dvw,24px)] font-bold font-num text-[#F05A1A] leading-tight">
                {dailyStreak}d
              </div>
            </Card>
            <Card padding="sm" className="flex-1 min-h-0 flex flex-col justify-center">
              <div className="text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] truncate">Practice cap</div>
              <div className="text-[clamp(16px,2.6dvw,24px)] font-bold font-num text-[#111111] dark:text-[#F3F4F6] leading-tight">
                {formatDollar(practiceRemaining)}/{formatDollar(ECONOMY_CONFIG.practiceDailyCap)}
              </div>
            </Card>
          </div>

          {/* Right Paged Transactions */}
          <Card padding="none" className="col-span-8 h-full min-h-0 flex flex-col overflow-hidden">
            <div className="px-3 py-2 border-b border-[#ECECEE] dark:border-white/10 flex items-center justify-between shrink-0">
              <h2 className="text-[13px] sm:text-[15px] font-semibold text-[#111111] dark:text-[#F3F4F6]">Recent transactions</h2>
              <span className="text-[11px] font-num text-[#8A8A8E] dark:text-[#9CA3AF]">
                {formatNumber(transactions.length)} entries
              </span>
            </div>

            <div className="flex-1 min-h-0 p-2 flex flex-col overflow-hidden">
              <PagedGrid
                items={transactions}
                getKey={(tx) => tx.id}
                minCols={1}
                maxCols={1}
                minRows={2}
                maxRows={8}
                minItemHeight={44}
                gap={5}
                emptyState={
                  <div className="text-center text-[13px] text-[#8A8A8E] dark:text-[#9CA3AF]">
                    No wallet activity recorded yet.
                  </div>
                }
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
                    <div className="w-full h-full px-2.5 py-1 rounded-[10px] bg-[#F8F8FA] dark:bg-[#1C202C] border border-[#ECECEE] dark:border-white/8 flex items-center justify-between gap-2 overflow-hidden">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                            isPositive
                              ? 'bg-[#FFF1EA] dark:bg-[#F05A1A]/18 text-[#F05A1A] dark:text-[#FF8547]'
                              : 'bg-white dark:bg-white/8 text-[#111111] dark:text-[#D1D5DB] border border-[#ECECEE] dark:border-white/10'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[12px] font-medium text-[#111111] dark:text-[#F3F4F6] truncate leading-tight">
                            {tx.reason}
                          </div>
                          <div className="text-[10px] text-[#8A8A8E] dark:text-[#9CA3AF] truncate">
                            {TYPE_LABELS[tx.type]} · {formatTimestamp(tx.timestamp)}
                          </div>
                        </div>
                      </div>

                      <div
                        className={`text-[12px] sm:text-[13px] font-semibold font-num shrink-0 ${
                          isPositive ? 'text-[#16A34A] dark:text-[#4ADE80]' : 'text-[#111111] dark:text-[#F3F4F6]'
                        }`}
                      >
                        {formatDollar(tx.amount, { signed: true })}
                      </div>
                    </div>
                  );
                }}
              />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
