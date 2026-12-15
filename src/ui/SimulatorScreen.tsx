import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, LineChart, TrendingUp, Users, Calendar, Coins } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getReferenceEarn } from '../economy/formulas';
import { runEconomySimulation } from '../economy/simulate';
import { useGameStore } from '../store/useGameStore';
import { Card, Chip, NavRail, TopBar } from './components';

const LINE_COLORS = ['#F05A1A', '#8A8A8E', '#111111'] as const;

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

  // Chart Dimensions
  const svgWidth = 600;
  const svgHeight = 220;
  const padL = 45;
  const padR = 20;
  const padT = 20;
  const padB = 30;
  const plotW = svgWidth - padL - padR;
  const plotH = svgHeight - padT - padB;

  const toX = (dayIdx: number) => padL + (dayIdx / Math.max(1, days)) * plotW;
  const toY = (val: number) => padT + plotH - (val / Math.max(1, maxWallet)) * plotH;

  return (
    <div className="h-dvh w-dvw bg-[#111111] flex flex-col safe-area-landscape overflow-hidden">
      <NavRail activeTab="profile" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2 p-2">
        <TopBar
          title="Economy Simulator"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('settings');
          }}
          rightContent={
            <div className="flex items-center gap-2">
              <Chip variant="neutral" className="bg-white/10 border-white/10 text-white">
                <LineChart className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num ml-1">Ref {refEarn.toFixed(1)}</span>
              </Chip>
              {output.warnings.length > 0 ? (
                <Chip variant="accent" className="bg-[#F05A1A]/20 text-[#F05A1A] border-[#F05A1A]/30">
                  <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span className="hidden sm:inline ml-1">Pacing Warning</span>
                </Chip>
              ) : (
                <Chip variant="neutral" className="bg-[#10B981]/10 text-[#10B981] border-[#10B981]/20">
                  <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span className="hidden sm:inline ml-1">Healthy Economy</span>
                </Chip>
              )}
            </div>
          }
        />

        {/* SINGLE DASHBOARD CARD */}
        <div className="flex-1 min-h-0 bg-[#F2F2F4] rounded-xl shadow-2xl overflow-hidden flex flex-col landscape:flex-row">
          
          {/* LEFT: Controls & Chart (55%) */}
          <div className="landscape:w-[55%] portrait:w-full flex flex-col min-h-0 border-b landscape:border-b-0 landscape:border-r border-[#ECECEE]">
            
            {/* Compact Control Bar */}
            <div className="p-3 border-b border-[#ECECEE] bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#8A8A8E]" />
                <div className="flex bg-[#F4F4F6] rounded-lg p-0.5">
                  {[20, 40, 80].map((n) => (
                    <button
                      key={n}
                      onClick={() => { soundEngine.playUiTap(); setPlayersPerProfile(n); }}
                      className={`px-3 py-1 rounded-md text-[11px] font-bold font-num transition-all ${
                        playersPerProfile === n ? 'bg-[#111111] text-white shadow-sm' : 'text-[#8A8A8E] hover:text-[#111111]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#8A8A8E]" />
                <div className="flex bg-[#F4F4F6] rounded-lg p-0.5">
                  {[30, 60, 90].map((d) => (
                    <button
                      key={d}
                      onClick={() => { soundEngine.playUiTap(); setDays(d); }}
                      className={`px-3 py-1 rounded-md text-[11px] font-bold font-num transition-all ${
                        days === d ? 'bg-[#111111] text-white shadow-sm' : 'text-[#8A8A8E] hover:text-[#111111]'
                      }`}
                    >
                      {d}d
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Chart Area */}
            <div className="flex-1 min-h-0 p-4 flex flex-col bg-white relative">
              <div className="flex items-center justify-between mb-2 shrink-0">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#111111] flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-[#F05A1A]" />
                  Wallet Projection
                </h3>
                <div className="flex bg-[#F4F4F6] rounded-full p-0.5">
                  {[5, 15, 30].map((m) => (
                    <button
                      key={m}
                      onClick={() => { soundEngine.playUiTap(); setChartMatchesPerDay(m); }}
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold font-num transition-all ${
                        chartMatchesPerDay === m ? 'bg-[#111111] text-white' : 'text-[#8A8A8E]'
                      }`}
                    >
                      {m}/d
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 min-h-0 w-full">
                <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-full block">
                  {/* Grid Lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                    const val = Math.round(maxWallet * frac);
                    const y = toY(val);
                    return (
                      <g key={frac}>
                        <line x1={padL} x2={svgWidth - padR} y1={y} y2={y} stroke="#F2F2F4" strokeWidth={1} />
                        <text x={padL - 8} y={y + 3} textAnchor="end" fill="#8A8A8E" fontSize="9" fontFamily="monospace">
                          {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                        </text>
                      </g>
                    );
                  })}

                  {/* X Axis Labels */}
                  {[0, Math.round(days / 4), Math.round(days / 2), Math.round(days * 0.75), days].map((dayTick) => (
                    <text key={dayTick} x={toX(dayTick)} y={svgHeight - 8} textAnchor="middle" fill="#8A8A8E" fontSize="9" fontFamily="monospace">
                      D{dayTick}
                    </text>
                  ))}

                  {/* Data Lines */}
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
                        className="drop-shadow-sm"
                      />
                    );
                  })}
                </svg>
              </div>

              {/* Legend */}
              <div className="flex justify-center gap-4 mt-2 shrink-0">
                {chartProfiles.map((prof, idx) => (
                  <span key={prof.id} className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#111111] bg-[#F4F4F6] px-2 py-1 rounded-md">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: LINE_COLORS[idx % LINE_COLORS.length] }} />
                    {Math.round(prof.winRate * 100)}% WR
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Cohort Table (45%) */}
          <div className="landscape:w-[45%] portrait:w-full flex flex-col min-h-0 bg-[#FAFAFA]">
            <div className="px-4 py-3 border-b border-[#ECECEE] bg-white flex items-center justify-between shrink-0">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#111111] flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-[#F05A1A]" />
                Cohort Pacing
              </h3>
              <span className="text-[10px] font-medium text-[#8A8A8E]">Days to Unlock</span>
            </div>

            {output.warnings.length > 0 && (
              <div className="px-4 py-2 bg-[#FFF1EA] border-b border-[#F05A1A]/20 text-[11px] text-[#F05A1A] font-medium shrink-0 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5" />
                {output.warnings[0]}
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-auto custom-scroll">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead className="sticky top-0 bg-[#F2F2F4] z-10 shadow-sm">
                  <tr className="text-[#8A8A8E] font-bold uppercase tracking-wide">
                    <th className="py-2 px-3">Profile</th>
                    <th className="py-2 px-2 text-right">Income</th>
                    <th className="py-2 px-2 text-right">Rare</th>
                    <th className="py-2 px-2 text-right">Epic</th>
                    <th className="py-2 px-3 text-right text-[#F05A1A]">Leg.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECEE] font-num">
                  {output.profiles.map((p) => {
                    const isBaseline = Math.abs(p.winRate - 0.5) < 0.001 && p.matchesPerDay === 15;
                    return (
                      <tr key={p.id} className={`hover:bg-white transition-colors ${isBaseline ? 'bg-[#FFF1EA]/40' : ''}`}>
                        <td className="py-2 px-3 text-[#111111] font-semibold whitespace-nowrap">
                          {Math.round(p.winRate * 100)}% <span className="text-[#8A8A8E] font-normal">·</span> {p.matchesPerDay}/d
                        </td>
                        <td className="py-2 px-2 text-right text-[#111111]">{p.coinsEarnedPerDay}</td>
                        <td className="py-2 px-2 text-right text-[#8A8A8E]">
                          {p.daysToFirstRare !== null ? <span className="bg-[#F4F4F6] px-1.5 py-0.5 rounded">{p.daysToFirstRare}d</span> : '—'}
                        </td>
                        <td className="py-2 px-2 text-right text-[#8A8A8E]">
                          {p.daysToFirstEpic !== null ? <span className="bg-[#F4F4F6] px-1.5 py-0.5 rounded">{p.daysToFirstEpic}d</span> : '—'}
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-[#F05A1A]">
                          {p.daysToFirstLegendary !== null ? p.daysToFirstLegendary : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};