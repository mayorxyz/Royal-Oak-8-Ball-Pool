import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, LineChart, TrendingUp, Users, Calendar } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getReferenceEarn } from '../economy/formulas';
import { runEconomySimulation } from '../economy/simulate';
import { useGameStore } from '../store/useGameStore';
import { formatDollar, formatNumber } from '../utils/format';
import { Chip, CurrencyIcon, NavRail, PagedGrid, TopBar } from './components';

const LINE_COLORS = ['#F05A1A', '#8A8A8E', '#38BDF8'] as const;

export const SimulatorScreen: React.FC = () => {
  const navigate = useGameStore((s) => s.navigate);
  const [playersPerProfile, setPlayersPerProfile] = useState(40);
  const [days, setDays] = useState(60);
  const [chartMatchesPerDay, setChartMatchesPerDay] = useState(15);

  const output = useMemo(
    () =>
      runEconomySimulation({
        playersPerProfile,
        days,
        winRates: [0.3, 0.5, 0.7],
        matchesPerDayOptions: [5, 15, 30],
      }),
    [playersPerProfile, days]
  );

  const chartProfiles = useMemo(
    () => output.profiles.filter((p) => p.matchesPerDay === chartMatchesPerDay),
    [output.profiles, chartMatchesPerDay]
  );

  const maxWallet = useMemo(() => {
    let maxVal = 500;
    for (const p of chartProfiles) {
      for (const v of p.walletCurve) {
        if (v > maxVal) maxVal = v;
      }
    }
    return Math.ceil(maxVal / 500) * 500;
  }, [chartProfiles]);

  const refEarn = getReferenceEarn();

  const svgWidth = 600;
  const svgHeight = 200;
  const padL = 45;
  const padR = 20;
  const padT = 16;
  const padB = 26;
  const plotW = svgWidth - padL - padR;
  const plotH = svgHeight - padT - padB;

  const toX = (dayIdx: number) => padL + (dayIdx / Math.max(1, days)) * plotW;
  const toY = (val: number) => padT + plotH - (val / Math.max(1, maxWallet)) * plotH;

  return (
    <div className="h-dvh w-dvw pool-cinematic-screen bg-[#111111] flex flex-row safe-area-landscape gap-2 overflow-hidden">
      <NavRail activeTab="profile" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 overflow-hidden">
        <TopBar
          title="Economy Simulator"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('settings');
          }}
          className="[&_h1]:text-white"
          rightContent={
            <div className="flex items-center gap-1.5">
              <Chip variant="dark" className="bg-white/10 border border-white/10 text-white">
                <LineChart className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num ml-1">Ref {refEarn.toFixed(1)}</span>
              </Chip>
              {output.warnings.length > 0 ? (
                <Chip variant="accent" className="bg-[#F05A1A]/20 text-[#F05A1A] border border-[#F05A1A]/30">
                  <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span className="hidden sm:inline ml-1">Warning</span>
                </Chip>
              ) : (
                <Chip variant="dark" className="bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/25">
                  <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span className="hidden sm:inline ml-1">Healthy</span>
                </Chip>
              )}
            </div>
          }
        />

        {/* Single Zero-Scroll Dashboard Card */}
        <div className="flex-1 min-h-0 bg-[#F2F2F4] dark:bg-[#141720] border border-transparent dark:border-white/12 rounded-[16px] shadow-2xl overflow-hidden flex flex-row">
          {/* LEFT: Controls & Chart */}
          <div className="w-[54%] flex flex-col min-h-0 border-r border-[#ECECEE] dark:border-white/10 overflow-hidden">
            <div className="px-2.5 py-1.5 border-b border-[#ECECEE] dark:border-white/10 bg-white dark:bg-[#141720] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#8A8A8E] dark:text-[#9CA3AF] shrink-0" />
                <div className="flex bg-[#F4F4F6] dark:bg-[#0E1118] rounded-lg p-0.5">
                  {[20, 40, 80].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap();
                        setPlayersPerProfile(n);
                      }}
                      className={`min-h-[44px] min-w-[44px] px-1.5 rounded-md text-[11px] font-bold font-num cursor-pointer transition-all ${
                        playersPerProfile === n ? 'bg-[#111111] dark:bg-[#F05A1A] text-white shadow-sm' : 'text-[#8A8A8E] dark:text-[#9CA3AF]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#8A8A8E] dark:text-[#9CA3AF] shrink-0" />
                <div className="flex bg-[#F4F4F6] dark:bg-[#0E1118] rounded-lg p-0.5">
                  {[30, 60, 90].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap();
                        setDays(d);
                      }}
                      className={`min-h-[44px] min-w-[44px] px-1.5 rounded-md text-[11px] font-bold font-num cursor-pointer transition-all ${
                        days === d ? 'bg-[#111111] dark:bg-[#F05A1A] text-white shadow-sm' : 'text-[#8A8A8E] dark:text-[#9CA3AF]'
                      }`}
                    >
                      {d}d
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex-1 min-h-0 p-2.5 flex flex-col bg-white dark:bg-[#141720] overflow-hidden">
              <div className="flex items-center justify-between mb-1 shrink-0">
                <h3 className="text-[11px] font-bold uppercase tracking-wide text-[#111111] dark:text-[#F3F4F6] flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-[#F05A1A]" />
                  Wallet Curve
                </h3>
                <div className="flex bg-[#F4F4F6] dark:bg-[#0E1118] rounded-full p-0.5">
                  {[5, 15, 30].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap();
                        setChartMatchesPerDay(m);
                      }}
                      className={`min-h-[44px] min-w-[44px] px-2 rounded-full text-[10px] font-bold font-num cursor-pointer transition-all ${
                        chartMatchesPerDay === m ? 'bg-[#111111] dark:bg-[#F05A1A] text-white' : 'text-[#8A8A8E] dark:text-[#9CA3AF]'
                      }`}
                    >
                      {m}/d
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 min-h-0 w-full text-[#E5E5EA] dark:text-white/10">
                <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-full block">
                  {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                    const val = Math.round(maxWallet * frac);
                    const y = toY(val);
                    return (
                      <g key={frac}>
                        <line x1={padL} x2={svgWidth - padR} y1={y} y2={y} stroke="currentColor" strokeWidth={1} />
                        <text x={padL - 6} y={y + 3} textAnchor="end" fill="#8A8A8E" fontSize="9" fontFamily="monospace">
                          ${formatNumber(val)}
                        </text>
                      </g>
                    );
                  })}

                  {[0, Math.round(days / 4), Math.round(days / 2), Math.round(days * 0.75), days].map((dayTick) => (
                    <text key={dayTick} x={toX(dayTick)} y={svgHeight - 6} textAnchor="middle" fill="#8A8A8E" fontSize="9" fontFamily="monospace">
                      D{dayTick}
                    </text>
                  ))}

                  {chartProfiles.map((prof, idx) => {
                    const pts = prof.walletCurve
                      .map((val, dayIdx) => `${toX(dayIdx).toFixed(1)},${toY(val).toFixed(1)}`)
                      .join(' ');
                    return (
                      <polyline
                        key={prof.id}
                        fill="none"
                        stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                        strokeWidth={idx === 1 ? 3 : 2}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        points={pts}
                      />
                    );
                  })}
                </svg>
              </div>

              <div className="flex justify-center gap-2 mt-1 shrink-0">
                {chartProfiles.map((prof, idx) => (
                  <span key={prof.id} className="inline-flex items-center gap-1 text-[10px] font-bold text-[#111111] dark:text-[#F3F4F6] bg-[#F4F4F6] dark:bg-[#1C202C] px-2 py-0.5 rounded-md">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: LINE_COLORS[idx % LINE_COLORS.length] }} />
                    {Math.round(prof.winRate * 100)}% WR
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Paged Cohort Rows */}
          <div className="w-[46%] flex flex-col min-h-0 bg-[#FAFAFA] dark:bg-[#10131C] overflow-hidden">
            <div className="px-3 py-2 border-b border-[#ECECEE] dark:border-white/10 bg-white dark:bg-[#141720] flex items-center justify-between shrink-0">
              <h3 className="text-[11px] font-bold uppercase tracking-wide text-[#111111] dark:text-[#F3F4F6] flex items-center gap-1">
                <CurrencyIcon className="w-3.5 h-3.5" />
                Cohort Pacing
              </h3>
              <span className="text-[10px] font-medium text-[#8A8A8E] dark:text-[#9CA3AF]">Days to Unlock</span>
            </div>

            <div className="px-2.5 py-1 bg-[#F2F2F4] dark:bg-[#0E1118] border-b border-[#ECECEE] dark:border-white/10 grid grid-cols-5 text-[10px] font-bold uppercase text-[#8A8A8E] dark:text-[#9CA3AF] shrink-0">
              <span>Profile</span>
              <span className="text-right">Inc.</span>
              <span className="text-right">Rare</span>
              <span className="text-right">Epic</span>
              <span className="text-right text-[#F05A1A]">Leg.</span>
            </div>

            <div className="flex-1 min-h-0 p-1.5 flex flex-col overflow-hidden">
              <PagedGrid
                items={output.profiles}
                getKey={(p) => p.id}
                minCols={1}
                maxCols={1}
                minRows={3}
                maxRows={9}
                minItemHeight={28}
                gap={4}
                renderItem={(p) => {
                  const isBaseline = Math.abs(p.winRate - 0.5) < 0.001 && p.matchesPerDay === 15;
                  return (
                    <div
                      className={`w-full h-full px-2 rounded-[8px] border border-[#ECECEE] dark:border-white/10 grid grid-cols-5 items-center text-[11px] font-num ${
                        isBaseline ? 'bg-[#FFF1EA]/60 dark:bg-[#F05A1A]/15' : 'bg-white dark:bg-[#1A1E2A]'
                      }`}
                    >
                      <span className="text-[#111111] dark:text-[#F3F4F6] font-semibold truncate">
                        {Math.round(p.winRate * 100)}%·{p.matchesPerDay}
                      </span>
                      <span className="text-right text-[#15803D] dark:text-[#4ADE80] font-semibold">
                        {formatDollar(p.coinsEarnedPerDay)}
                      </span>
                      <span className="text-right text-[#8A8A8E] dark:text-[#9CA3AF]">
                        {p.daysToFirstRare !== null ? `${p.daysToFirstRare}d` : '—'}
                      </span>
                      <span className="text-right text-[#8A8A8E] dark:text-[#9CA3AF]">
                        {p.daysToFirstEpic !== null ? `${p.daysToFirstEpic}d` : '—'}
                      </span>
                      <span className="text-right font-bold text-[#F05A1A]">
                        {p.daysToFirstLegendary !== null ? `${p.daysToFirstLegendary}d` : '—'}
                      </span>
                    </div>
                  );
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};