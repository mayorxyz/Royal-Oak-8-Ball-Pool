import React, { useCallback, useMemo, useState } from 'react';
import {
  Award,
  ChevronLeft,
  Clock,
  Gift,
  Play,
  Trophy,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getTableSkin } from '../data/skins';
import {
  type EventArtPattern,
  getEffectiveEventBotName,
  getLiveEvents,
} from '../modes/events';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { formatNumber } from '../utils/format';
import {
  Chip,
  CoverflowCarousel,
  CurrencyIcon,
  NavRail,
  Stepper,
  type CoverflowCardSize,
} from './components';

const ROUND_LABELS = ['Round of 16', 'Quarterfinal', 'Semifinal', 'Final'];

/* Unique procedural artwork per rotating event using its own pattern, felt, and accent palette. */
const EventArt: React.FC<{
  felt: string;
  accent: string;
  secondary: string;
  pattern: EventArtPattern;
  nine: boolean;
  cup: boolean;
}> = ({ felt, accent, secondary, pattern, nine, cup }) => {
  const rows = nine ? [1, 2, 3, 2, 1] : [1, 2, 3, 4, 5];
  const colors = ['#F7C600', '#1F5FD6', '#E0342B', '#6B2FA0', '#F26B1D', '#12894A', '#8E1F2F', '#111111'];
  let n = 0;

  return (
    <svg viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden="true">
      <rect width="120" height="120" fill={felt} />

      {pattern === 'spotlight_rays' && (
        <g opacity="0.22">
          <polygon points="60,0 10,120 38,120" fill={secondary} />
          <polygon points="60,0 82,120 110,120" fill={accent} />
          <circle cx="60" cy="54" r="36" fill="none" stroke={secondary} strokeWidth="1.5" strokeDasharray="4 4" />
        </g>
      )}

      {pattern === 'crossed_cues' && (
        <g opacity="0.32" strokeLinecap="round">
          <line x1="14" y1="106" x2="106" y2="14" stroke={secondary} strokeWidth="4.5" />
          <line x1="14" y1="14" x2="106" y2="106" stroke={accent} strokeWidth="4.5" />
          <circle cx="60" cy="60" r="26" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
        </g>
      )}

      {pattern === 'chronograph' && (
        <g opacity="0.34" fill="none" stroke={secondary}>
          <circle cx="60" cy="58" r="38" strokeWidth="2.5" strokeDasharray="6 4" />
          <circle cx="60" cy="58" r="28" strokeWidth="1.4" stroke="#FFFFFF" />
          <line x1="60" y1="58" x2="60" y2="34" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <line x1="60" y1="58" x2="78" y2="58" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {pattern === 'crown_emblem' && (
        <g opacity="0.28" fill={secondary}>
          <circle cx="60" cy="56" r="42" fill="none" stroke={accent} strokeWidth="2" />
          <path d="M32 76 L38 42 L51 56 L60 36 L69 56 L82 42 L88 76 Z" />
        </g>
      )}

      <ellipse cx="60" cy="50" rx="54" ry="48" fill="#fff" opacity="0.09" />

      {(pattern === 'diamond_rack' || pattern === 'triangle_rack' || pattern === 'spotlight_rays') &&
        rows.map((count, row) =>
          Array.from({ length: count }, (_, i) => {
            const x = 38 + row * 10.5;
            const y = 60 + (i - (count - 1) / 2) * 12;
            return (
              <circle
                key={`${row}-${i}`}
                cx={x}
                cy={y}
                r="5.6"
                fill={colors[n++ % colors.length]}
                stroke="#000"
                strokeOpacity="0.28"
              />
            );
          })
        )}

      {(pattern === 'crossed_cues' || pattern === 'chronograph' || pattern === 'crown_emblem') && (
        <g>
          <circle cx="48" cy="64" r="7.5" fill={accent} stroke="#000" strokeOpacity="0.35" />
          <circle cx="72" cy="64" r="7.5" fill={secondary} stroke="#000" strokeOpacity="0.35" />
          <circle cx="60" cy="48" r="7.5" fill="#111111" stroke="#fff" strokeOpacity="0.45" />
          <circle cx="60" cy="48" r="3.4" fill="#FFFFFF" />
        </g>
      )}

      <circle cx="60" cy="96" r="5.6" fill="#fff" />

      {cup && (
        <g transform="translate(60 14)" fill={secondary}>
          <path d="M-10 0H10V6C10 13 5 17 0 17S-10 13 -10 6Z" />
          <path d="M-10 3h-5c0 6 3 8 7 8M10 3h5c0 6-3 8-7 8" fill="none" stroke={secondary} strokeWidth="2" />
          <path d="M-2 16h4v6h5v3H-7v-3h5z" />
        </g>
      )}
    </svg>
  );
};

export const EventsScreen: React.FC = () => {
  const { navigate, startEventMatch } = useGameStore();
  const prog = useProgressionStore();

  const events = useMemo(() => getLiveEvents(), []);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  const measureEventCard = useCallback(
    (rect: { width: number; height: number }): CoverflowCardSize => {
      const height = Math.min(rect.height - 6, 330);
      const width = Math.min(rect.width - 28, Math.max(rect.width * 0.74, 330), 520);

      return {
        width: Math.max(220, Math.round(width)),
        height: Math.max(150, Math.round(height)),
        vertical: false,
      };
    },
    []
  );

  return (
    <div className="h-dvh w-dvw bg-[#ECECEF] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-2 overflow-hidden">
      <NavRail activeTab="home" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2 overflow-hidden">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-1.5 px-0.5 shrink-0 min-h-[36px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              aria-label="Back to menu"
              onClick={() => {
                soundEngine.playUiTap();
                navigate('menu');
              }}
              className="press-feedback w-9 h-9 rounded-full bg-black/55 hover:bg-black/75 border border-white/18 text-white flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2.2} />
            </button>
            <div className="min-w-0">
              <h1 className="text-[clamp(14px,2dvw,18px)] font-bold text-white tracking-tight leading-none truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                Live Events
              </h1>
              <p className="hidden sm:block text-[11px] text-white/75 mt-0.5 leading-none truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
                Rotating local cups · Fresh names &amp; themes every cycle
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <Chip
              variant="neutral"
              className="py-1 px-2 rounded-full bg-white dark:bg-[#141720]/90 border border-[#E2E2E7] dark:border-white/14 text-[#111111] dark:text-[#F3F4F6]"
            >
              <Trophy className="w-3 h-3 text-[#F05A1A]" strokeWidth={1.85} />
              <span className="font-num font-semibold text-[11px]">
                {formatNumber(prog.inventory.eventTrophies.length)}
                <span className="hidden sm:inline">
                  {' '}
                  {prog.inventory.eventTrophies.length === 1 ? 'trophy' : 'trophies'}
                </span>
              </span>
            </Chip>
            <Chip
              variant="neutral"
              className="py-1 px-2 rounded-full bg-white dark:bg-[#141720]/90 border border-[#E2E2E7] dark:border-white/14 text-[#111111] dark:text-[#F3F4F6]"
            >
              <CurrencyIcon className="w-3 h-3" strokeWidth={2.4} />
              <span className="font-num font-semibold text-[11px]">{formatNumber(prog.coins)}</span>
            </Chip>
          </div>
        </header>

        {/* Center 3D Vinyl-Crate Event Stage */}
        <div className="relative flex-1 min-h-0 w-full">
          <CoverflowCarousel
            items={events}
            getKey={(ev) => ev.id}
            measureCard={measureEventCard}
            onIndexChange={setSelectedIdx}
            onStepInteraction={() => soundEngine.playUiTap()}
            ariaLabel="Live events carousel"
            renderItem={(ev, _idx, { isSelected, centerCard }) => {
              const rec = prog.getEventProgress(ev.id);
              const opp = getEffectiveEventBotName(ev, rec.bracketRound);
              const table = getTableSkin(ev.tableSkinId);
              const pres = ev.presentation;
              const claimableMilestone = ev.milestones.find(
                (m) => rec.points >= m.pointsRequired && !rec.claimedMilestoneIds.includes(m.id)
              );
              const nextMilestone =
                ev.milestones.find((m) => !rec.claimedMilestoneIds.includes(m.id)) ??
                ev.milestones[ev.milestones.length - 1];
              const maxPoints = ev.milestones[ev.milestones.length - 1]?.pointsRequired ?? 400;

              return (
                <div
                  onClick={() => {
                    if (isSelected) return;
                    soundEngine.playUiTap();
                    centerCard();
                  }}
                  style={{
                    background: pres.cardBg,
                    borderColor: isSelected ? pres.accentColor : 'rgba(255,255,255,0.12)',
                    boxShadow: isSelected
                      ? `0 0 0 2px ${pres.accentColor}55, 0 18px 34px -10px rgba(0,0,0,0.55)`
                      : undefined,
                  }}
                  className="w-full h-full rounded-[20px] p-2 h-xs:p-1.5 flex flex-row gap-2 sm:gap-3 transition-[box-shadow,border-color] duration-200 cursor-pointer border-2 overflow-hidden text-white"
                >
                  <div className="relative rounded-[14px] overflow-hidden w-[34%] shrink-0">
                    <EventArt
                      felt={pres.artBg || table.feltPrimary}
                      accent={pres.accentColor}
                      secondary={pres.secondaryColor}
                      pattern={pres.artPattern}
                      nine={ev.poolVariant === 'nineBall'}
                      cup={ev.bracketRounds > 1}
                    />
                    <span
                      style={{ backgroundColor: pres.accentColor, color: pres.badgeTextColor }}
                      className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold shadow-sm"
                    >
                      {ev.cadenceLabel}
                    </span>
                    <span className="absolute bottom-1.5 inset-x-1.5 rounded-[7px] bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-center truncate">
                      {table.name}
                    </span>
                  </div>

                  <div className="min-w-0 min-h-0 flex-1 flex flex-col justify-between gap-1 px-0.5 py-0.5 overflow-hidden">
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-1.5 text-[10px] sm:text-[11px] font-num">
                        <span className="inline-flex items-center gap-1 text-white/80 truncate">
                          <Clock className="w-3 h-3 shrink-0" style={{ color: pres.secondaryColor }} strokeWidth={2} />
                          {ev.endsInLabel}
                        </span>
                        <span className="font-bold text-white/90 shrink-0">
                          {formatNumber(rec.points)} / {formatNumber(maxPoints)} pts
                        </span>
                      </div>
                      <h2 className="text-[clamp(14px,2.2dvw,17px)] font-bold tracking-tight truncate leading-tight">
                        {ev.title}
                      </h2>
                      <p className="text-[11px] text-white/70 truncate h-short:hidden">{ev.subtitle}</p>
                      <p className="text-[10px] sm:text-[11px] text-white/85 font-num truncate inline-flex items-center gap-1">
                        <span>{ev.poolVariant === 'nineBall' ? '9-Ball' : '8-Ball'} · {ev.shotTimeSec}s ·</span>
                        <span className="inline-flex items-center gap-0.5 text-[#22C55E] font-bold">
                          <CurrencyIcon tone="bright" className="w-3 h-3" strokeWidth={2.5} />
                          {ev.winCoinMultiplier}x
                        </span>
                      </p>
                    </div>

                    {ev.bracketRounds > 1 ? (
                      <div className="rounded-[10px] bg-white/8 px-2 py-1 min-w-0">
                        <Stepper
                          dark
                          steps={ROUND_LABELS.slice(-ev.bracketRounds).map((label, i) => ({
                            label,
                            status:
                              rec.bracketRound > i + 1
                                ? ('done' as const)
                                : rec.bracketRound === i + 1
                                ? ('active' as const)
                                : ('pending' as const),
                          }))}
                        />
                      </div>
                    ) : (
                      <div className="rounded-[10px] bg-white/8 px-2 py-1 text-[10px] sm:text-[11px] leading-snug text-white/85 flex items-center justify-between gap-2 min-w-0">
                        <span className="truncate">{ev.rulesNote}</span>
                        {nextMilestone && (
                          <span className="shrink-0 font-num font-bold text-[#22C55E]">
                            {formatNumber(nextMilestone.pointsRequired)} pts → {nextMilestone.label}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10 shrink-0">
                      <div className="min-w-0 text-[11px] sm:text-[12px]">
                        <div className="text-white/85 truncate">
                          vs <strong className="text-white">{opp}</strong>
                        </div>
                        <div className="flex items-center gap-1 text-white/70 min-w-0">
                          <Award
                            className="w-3 h-3 shrink-0"
                            style={{ color: rec.trophyEarned ? pres.secondaryColor : 'rgba(255,255,255,0.5)' }}
                            strokeWidth={2}
                          />
                          <span className="truncate">
                            {rec.trophyEarned ? `Won: ${ev.trophyName}` : ev.trophyName}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {claimableMilestone && isSelected && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              soundEngine.playWin();
                              prog.claimEventMilestone(ev.id, claimableMilestone.id);
                            }}
                            className="press-feedback min-h-[44px] px-2.5 rounded-[12px] bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Gift className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                            <span>Claim {claimableMilestone.label}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            soundEngine.playUiTap();
                            if (!isSelected) centerCard();
                            else startEventMatch(ev.id);
                          }}
                          style={{ backgroundColor: pres.accentColor }}
                          className="press-feedback shrink-0 min-h-[44px] min-w-[74px] px-3.5 rounded-[12px] hover:brightness-110 text-white font-bold text-[12px] sm:text-[13px] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                        >
                          {isSelected && <Play className="w-3.5 h-3.5 fill-white" strokeWidth={2} />}
                          <span>{isSelected ? 'Play' : 'View'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            }}
          />
        </div>

        {/* Active Card Position Indicator */}
        <div
          aria-hidden="true"
          className="hidden shrink-0 items-center justify-center gap-1.5 py-0.5 pointer-events-none"
        >
          {events.map((ev, idx) => (
            <span
              key={ev.id}
              className={`h-1.5 rounded-full transition-all duration-200 ${
                idx === selectedIdx
                  ? 'w-5 bg-[#111111]/80 dark:bg-white/85'
                  : 'w-1.5 bg-[#111111]/25 dark:bg-white/30'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};