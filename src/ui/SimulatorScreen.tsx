import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, LineChart } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getReferenceEarn } from '../economy/formulas';
import { runEconomySimulation } from '../economy/simulate';
import { useGameStore } from '../store/useGameStore';
import { Card, Chip, NavRail, TopBar } from './components';

const LINE_COLORS = ['#8A8A8E', '#F05A1A', '#111111'] as const;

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

  const svgWidth = 480;
  const svgHeight = 160;
  const padL = 40;
  const padR = 12;
  const padT = 12;
  const padB = 22;
  const plotW = svgWidth - padL - padR;
  const plotH = svgHeight - padT - padB;

  const toX = (dayIdx: number) => padL + (dayIdx / Math.max(1, days)) * plotW;
  const toY = (val: number) => padT + plotH - (val / Math.max(1, maxWallet)) * plotH;

  return (
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-2.5 overflow-hidden">
      <NavRail activeTab="profile" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2.5 overflow-hidden">
        <TopBar
          title="Economy simulator"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('settings');
          }}
          rightContent={
            <div className="flex items-center gap-1.5 sm:gap-2">
              {output.warnings.length > 0 ? (
                <Chip variant="accent">
                  <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span className="hidden sm:inline">Pacing </span>warning
                </Chip>
              ) : (
                <Chip variant="neutral">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                  <span className="hidden sm:inline">Pacing </span>OK
                </Chip>
              )}
              <Chip variant="neutral" className="bg-white border border-[#ECECEE]">
                <LineChart className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num">Ref {refEarn.toFixed(1)}</span>
              </Chip>
            </div>
          }
        />

        <div className="flex-1 min-h-0 flex portrait:flex-col portrait:overflow-y-auto landscape:grid landscape:grid-cols-12 landscape:overflow-hidden gap-2.5 custom-scroll">
          {/* Left: Controls + SVG Chart */}
          <div className="landscape:col-span-6 landscape:h-full portrait:shrink-0 min-h-0 flex flex-col gap-2.5">
            <Card padding="sm" className="flex items-center justify-between gap-2.5 shrink-0 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-medium text-[#8A8A8E]">Players:</span>
                {[20, 40, 80].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap();
                      setPlayersPerProfile(n);
                    }}
                    className={`hit-expand relative min-h-[36px] px-2.5 rounded-full text-[12px] font-num font-semibold cursor-pointer ${
                      playersPerProfile === n
                        ? 'bg-[#111111] text-white'
                        : 'bg-[#F4F4F6] text-[#111111]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[12px] font-medium text-[#8A8A8E]">Days:</span>
                {[30, 60, 90].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap();
                      setDays(d);
                    }}
                    className={`hit-expand relative min-h-[36px] px-2.5 rounded-full text-[12px] font-num font-semibold cursor-pointer ${
                      days === d
                        ? 'bg-[#111111] text-white'
                        : 'bg-[#F4F4F6] text-[#111111]'
                    }`}
                  >
                    {d}d
                  </button>
                ))}
              </div>
            </Card>

            <Card padding="sm" className="landscape:flex-1 portrait:min-h-[220px] min-h-0 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2 shrink-0">
                <h2 className="text-[14px] font-semibold text-[#111111]">Wallet curve</h2>
                <div className="flex items-center gap-2 p-1 rounded-full bg-[#F4F4F6]">
                  {[5, 15, 30].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        soundEngine.playUiTap();
                        setChartMatchesPerDay(m);
                      }}
                      className={`hit-expand relative min-h-[34px] px-2.5 rounded-full text-[12px] font-num font-semibold cursor-pointer ${
                        chartMatchesPerDay === m
                          ? 'bg-[#111111] text-white'
                          : 'text-[#8A8A8E]'
                      }`}
                    >
                      {m}/d
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 min-h-0 flex items-center">
                <svg
                  viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                  className="w-full h-full max-h-full block"
                  role="img"
                  aria-label="Simulated wallet balance curves across win rates"
                >
                  {[0, 0.5, 1].map((frac) => {
                    const val = Math.round(maxWallet * frac);
                    const y = toY(val);
                    return (
                      <g key={frac}>
                        <line
                          x1={padL}
                          x2={svgWidth - padR}
                          y1={y}
                          y2={y}
                          stroke="#ECECEE"
                          strokeWidth={1}
                        />
                        <text
                          x={padL - 6}
                          y={y + 4}
                          textAnchor="end"
                          fill="#8A8A8E"
                          fontSize="10"
                        >
                          {val >= 1000 ? `${(val / 1000).toFixed(1)}k` : val}
                        </text>
                      </g>
                    );
                  })}

                  {[0, Math.round(days / 2), days].map((dayTick) => (
                    <text
                      key={dayTick}
                      x={toX(dayTick)}
                      y={svgHeight - 5}
                      textAnchor="middle"
                      fill="#8A8A8E"
                      fontSize="10"
                    >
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
                        strokeWidth={idx === 1 ? 2.5 : 1.75}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        points={pts}
                      />
                    );
                  })}
                </svg>
              </div>

              <div className="flex items-center gap-3 text-[12px] shrink-0">
                {chartProfiles.map((prof, idx) => (
                  <span key={prof.id} className="inline-flex items-center gap-1 font-num text-[#111111]">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: LINE_COLORS[idx % LINE_COLORS.length] }}
                    />
                    {Math.round(prof.winRate * 100)}% WR
                  </span>
                ))}
              </div>
            </Card>
          </div>

          {/* Right: Cohort Table scrolling inside its own panel */}
          <Card padding="none" className="landscape:col-span-6 landscape:h-full portrait:shrink-0 portrait:max-h-[340px] min-h-0 flex flex-col overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-[#ECECEE] flex items-center justify-between shrink-0">
              <h2 className="text-[14px] font-semibold text-[#111111]">Cohort pacing table</h2>
              <span className="text-[12px] text-[#8A8A8E]">Days to unlock</span>
            </div>

            {output.warnings.length > 0 && (
              <div className="px-3.5 py-2 bg-[#FFF1EA] border-b border-[#F05A1A]/30 text-[12px] text-[#F05A1A] shrink-0">
                {output.warnings[0]}
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-auto custom-scroll">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead className="sticky top-0 bg-[#FAFAFB] z-10">
                  <tr className="border-b border-[#ECECEE] text-[#8A8A8E]">
                    <th className="py-2 px-3 font-medium">Profile</th>
                    <th className="py-2 px-1.5 font-medium text-right">Coins/d</th>
                    <th className="py-2 px-1.5 font-medium text-right">Rare</th>
                    <th className="py-2 px-1.5 font-medium text-right">Epic</th>
                    <th className="py-2 px-1.5 font-medium text-right">Leg.</th>
                    <th className="py-2 px-3 font-medium text-right">All</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECEE] font-num">
                  {output.profiles.map((p) => {
                    const isBaseline =
                      Math.abs(p.winRate - 0.5) < 0.001 && p.matchesPerDay === 15;
                    return (
                      <tr
                        key={p.id}
                        className={isBaseline ? 'bg-[#FFF1EA]/60 font-semibold' : ''}
                      >
                        <td className="py-2 px-3 text-[#111111] whitespace-nowrap">
                          {Math.round(p.winRate * 100)}% · {p.matchesPerDay}/d
                        </td>
                        <td className="py-2 px-1.5 text-right text-[#111111]">
                          {p.coinsEarnedPerDay}
                        </td>
                        <td className="py-2 px-1.5 text-right text-[#111111]">
                          {p.daysToFirstRare !== null ? `${p.daysToFirstRare}d` : '—'}
                        </td>
                        <td className="py-2 px-1.5 text-right text-[#111111]">
                          {p.daysToFirstEpic !== null ? `${p.daysToFirstEpic}d` : '—'}
                        </td>
                        <td className="py-2 px-1.5 text-right text-[#F05A1A]">
                          {p.daysToFirstLegendary !== null ? `${p.daysToFirstLegendary}d` : '—'}
                        </td>
                        <td className="py-2 px-3 text-right text-[#8A8A8E]">
                          {p.daysToBuyAll !== null ? `${p.daysToBuyAll}d` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
