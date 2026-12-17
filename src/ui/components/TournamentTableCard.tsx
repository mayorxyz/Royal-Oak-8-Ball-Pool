import React from 'react';
import { Crown, Lock, Play, Sparkles } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import type { TournamentDef, TournamentId } from '../../modes/tournaments';
import { formatDollar, formatNumber } from '../../utils/format';
import { FullTableCardCanvas, getTableCardGeometry } from './FullTableCardCanvas';
import { TournamentTrophySvg } from './TournamentTrophySvg';

const formatLabel = (f: TournamentDef['gameFormat']) =>
  f === 'eightBall' ? '8-Ball' : f === 'nineBall' ? '9-Ball' : '8 & 9-Ball';

interface TournamentTableCardProps {
  tourn: TournamentDef;
  prevTournamentName?: string;
  cardBox: { width: number; height: number };
  isSelected: boolean;
  unlocked: boolean;
  wins: number;
  live: boolean;
  isLiveHere: boolean;
  canAfford: boolean;
  onCardClick: () => void;
  onResumeClick: () => void;
  onFinishOtherClick: () => void;
  onEnterClick: () => void;
}

interface CardVisualSpec {
  selectionRing: string;
  selectionGlow: string;
  titleFont: string;
  accentColor: string;
  secondaryAccent: string;
  scrimStyle: React.CSSProperties;
  ctaBase: string;
  ctaShadow: string;
  ctaResume: string;
  ctaNeed: string;
  ctaRadius: string;
  ctaFont?: string;
}

const CARD_SPECS: Record<TournamentId, CardVisualSpec> = {
  rio_carnival: {
    selectionRing: '#FBBF24',
    selectionGlow: 'rgba(16, 185, 129, 0.48)',
    titleFont: "'Fredoka', 'Nunito', sans-serif",
    accentColor: '#FDE047',
    secondaryAccent: '#34D399',
    scrimStyle: {
      background:
        'linear-gradient(155deg, rgba(6, 56, 44, 0.56) 0%, rgba(10, 68, 52, 0.14) 48%, rgba(4, 34, 27, 0.66) 100%)',
    },
    ctaBase:
      'bg-gradient-to-r from-[#F59E0B] via-[#FACC15] to-[#F59E0B] hover:brightness-105 text-[#062C22] border border-[#FEF08A]/80',
    ctaShadow: '0 3px 0 #92400E',
    ctaResume:
      'bg-gradient-to-r from-[#059669] to-[#10B981] hover:brightness-105 text-white border border-[#A7F3D0]/60',
    ctaNeed:
      'bg-[#062B22]/80 hover:bg-[#08382C]/90 text-[#FDE68A] border border-[#FBBF24]/55',
    ctaRadius: 'rounded-full',
    ctaFont: "'Fredoka', sans-serif",
  },

  amsterdam_night: {
    selectionRing: '#E2B45A',
    selectionGlow: 'rgba(59, 130, 246, 0.45)',
    titleFont: "'Playfair Display', Georgia, serif",
    accentColor: '#F3D081',
    secondaryAccent: '#93C5FD',
    scrimStyle: {
      background:
        'radial-gradient(ellipse 85% 65% at 50% 18%, rgba(226, 180, 90, 0.14) 0%, rgba(12, 22, 46, 0.34) 55%, rgba(7, 13, 28, 0.72) 100%)',
    },
    ctaBase:
      'bg-gradient-to-b from-[#1A2D54] to-[#0E1931] hover:from-[#223968] hover:to-[#132242] text-[#F8E2A6] border border-[#E2B45A]/80',
    ctaShadow: '0 3px 0 #070D1A',
    ctaResume:
      'bg-gradient-to-b from-[#D4A448] to-[#A77B29] hover:brightness-105 text-[#0D162B] border border-[#F8E2A6]/80',
    ctaNeed:
      'bg-[#0D162A]/82 hover:bg-[#14223F]/90 text-[#CBD5E1] border border-[#93C5FD]/40',
    ctaRadius: 'rounded-[8px]',
    ctaFont: "'Playfair Display', Georgia, serif",
  },

  barcelona_palace: {
    selectionRing: '#F43F5E',
    selectionGlow: 'rgba(225, 29, 72, 0.46)',
    titleFont: "'Cinzel', Georgia, serif",
    accentColor: '#F5D06B',
    secondaryAccent: '#FDA4AF',
    scrimStyle: {
      background:
        'linear-gradient(180deg, rgba(64, 12, 26, 0.62) 0%, rgba(84, 18, 34, 0.18) 50%, rgba(42, 7, 17, 0.72) 100%)',
    },
    ctaBase:
      'bg-gradient-to-r from-[#9F1239] via-[#BE123C] to-[#881337] hover:brightness-110 text-[#FFF5E1] border border-[#F5D06B]/75',
    ctaShadow: '0 3px 0 #4C0519',
    ctaResume:
      'bg-gradient-to-r from-[#D9A441] via-[#F5D06B] to-[#C6902E] hover:brightness-105 text-[#3B0815] border border-[#FEF3C7]/80',
    ctaNeed:
      'bg-[#3A0A17]/82 hover:bg-[#4F0F20]/90 text-[#FDE68A] border border-[#F5D06B]/45',
    ctaRadius: 'rounded-[6px]',
    ctaFont: "'Cinzel', Georgia, serif",
  },

  tokyo_neon: {
    selectionRing: '#22D3EE',
    selectionGlow: 'rgba(34, 211, 238, 0.55)',
    titleFont: "'Orbitron', ui-monospace, monospace",
    accentColor: '#22D3EE',
    secondaryAccent: '#F472B6',
    scrimStyle: {
      background:
        'linear-gradient(135deg, rgba(11, 10, 36, 0.64) 0%, rgba(20, 16, 56, 0.22) 50%, rgba(8, 7, 26, 0.76) 100%)',
    },
    ctaBase:
      'bg-gradient-to-r from-[#06B6D4] via-[#22D3EE] to-[#EC4899] hover:brightness-110 text-[#050816] border border-[#A5F3FC]/80',
    ctaShadow: '0 0 14px rgba(34, 211, 238, 0.45), 0 3px 0 #164E63',
    ctaResume:
      'bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] hover:brightness-110 text-white border border-[#F9A8D4]/75',
    ctaNeed:
      'bg-[#0A0A22]/85 hover:bg-[#131338]/90 text-[#67E8F9] border border-[#22D3EE]/55',
    ctaRadius: 'rounded-[4px]',
    ctaFont: "'Orbitron', ui-monospace, monospace",
  },

  singapore_dragon: {
    selectionRing: '#FBBF24',
    selectionGlow: 'rgba(251, 191, 36, 0.46)',
    titleFont: "'Bebas Neue', Impact, sans-serif",
    accentColor: '#FDE68A',
    secondaryAccent: '#F87171',
    scrimStyle: {
      background:
        'radial-gradient(circle at 50% 45%, rgba(251, 191, 36, 0.12) 0%, rgba(6, 44, 34, 0.36) 52%, rgba(3, 24, 18, 0.74) 100%)',
    },
    ctaBase:
      'bg-gradient-to-b from-[#D97706] via-[#B45309] to-[#92400E] hover:brightness-110 text-[#FFFBEB] border border-[#FDE68A]/75',
    ctaShadow: '0 3px 0 #451A03',
    ctaResume:
      'bg-gradient-to-b from-[#DC2626] to-[#991B1B] hover:brightness-110 text-[#FEF3C7] border border-[#FBBF24]/80',
    ctaNeed:
      'bg-[#05261D]/84 hover:bg-[#08382B]/90 text-[#FDE68A] border border-[#FBBF24]/50',
    ctaRadius: 'rounded-[8px]',
    ctaFont: "'Bebas Neue', sans-serif",
  },

  monte_carlo_royale: {
    selectionRing: '#FACC15',
    selectionGlow: 'rgba(250, 204, 21, 0.5)',
    titleFont: "'Playfair Display', Georgia, serif",
    accentColor: '#FEF08A',
    secondaryAccent: '#7DD3FC',
    scrimStyle: {
      background:
        'radial-gradient(ellipse 80% 70% at 50% 48%, rgba(250, 204, 21, 0.13) 0%, rgba(9, 28, 48, 0.38) 54%, rgba(5, 13, 24, 0.78) 100%)',
    },
    ctaBase:
      'bg-gradient-to-r from-[#090F1C] via-[#1C2740] to-[#090F1C] hover:brightness-115 text-[#FEF08A] border border-[#FACC15]/85',
    ctaShadow: '0 0 12px rgba(250, 204, 21, 0.25), 0 3px 0 #030712',
    ctaResume:
      'bg-gradient-to-r from-[#EAB308] via-[#FDE047] to-[#CA8A04] hover:brightness-105 text-[#090F1C] border border-[#FEF9C3]',
    ctaNeed:
      'bg-[#081222]/85 hover:bg-[#0E1E38]/92 text-[#FEF08A] border border-[#FACC15]/45',
    ctaRadius: 'rounded-[10px]',
    ctaFont: "'Cinzel', Georgia, serif",
  },
};

/** Distinct decorative SVG motifs layered lightly over each tournament table felt */
const CardDecorLayer: React.FC<{ id: TournamentId }> = ({ id }) => {
  switch (id) {
    case 'rio_carnival':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {/* Sunburst rays from top-right */}
          <svg
            viewBox="0 0 240 160"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full opacity-25"
          >
            <g transform="translate(210, 12)">
              {Array.from({ length: 10 }).map((_, i) => (
                <polygon
                  key={i}
                  points="0,0 -8,140 8,140"
                  fill="#FDE047"
                  opacity={i % 2 === 0 ? 0.55 : 0.25}
                  transform={`rotate(${i * 18 + 15})`}
                />
              ))}
            </g>
            {/* Festive bunting diamonds along top edge */}
            <path
              d="M0,4 L12,11 L24,4 L36,11 L48,4 L60,11 L72,4 L84,11 L96,4 L108,11 L120,4 L132,11 L144,4 L156,11 L168,4 L180,11 L192,4 L204,11 L216,4 L228,11 L240,4"
              fill="none"
              stroke="#FACC15"
              strokeWidth="1.2"
              opacity="0.7"
            />
          </svg>
        </div>
      );

    case 'amsterdam_night':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {/* Double Art-Deco brass lounge frame */}
          <div className="absolute inset-1.5 rounded-[5px] border border-[#E2B45A]/50" />
          <div className="absolute inset-2.5 rounded-[3px] border border-[#E2B45A]/22" />
          {/* Four brass corner diamonds */}
          <span className="absolute top-[3px] left-[3px] w-1.5 h-1.5 rotate-45 bg-[#E2B45A]/80" />
          <span className="absolute top-[3px] right-[3px] w-1.5 h-1.5 rotate-45 bg-[#E2B45A]/80" />
          <span className="absolute bottom-[3px] left-[3px] w-1.5 h-1.5 rotate-45 bg-[#E2B45A]/80" />
          <span className="absolute bottom-[3px] right-[3px] w-1.5 h-1.5 rotate-45 bg-[#E2B45A]/80" />
        </div>
      );

    case 'barcelona_palace':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {/* Ornate Catalan corner filigree brackets */}
          <svg
            viewBox="0 0 320 180"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
          >
            {/* Top-left filigree */}
            <path
              d="M8,28 L8,8 L34,8 M13,22 L13,13 L26,13"
              fill="none"
              stroke="#F5D06B"
              strokeWidth="1.4"
              opacity="0.75"
            />
            {/* Top-right filigree */}
            <path
              d="M312,28 L312,8 L286,8 M307,22 L307,13 L294,13"
              fill="none"
              stroke="#F5D06B"
              strokeWidth="1.4"
              opacity="0.75"
            />
            {/* Bottom-left filigree */}
            <path
              d="M8,152 L8,172 L34,172 M13,158 L13,167 L26,167"
              fill="none"
              stroke="#F5D06B"
              strokeWidth="1.4"
              opacity="0.75"
            />
            {/* Bottom-right filigree */}
            <path
              d="M312,152 L312,172 L286,172 M307,158 L307,167 L294,167"
              fill="none"
              stroke="#F5D06B"
              strokeWidth="1.4"
              opacity="0.75"
            />
          </svg>
        </div>
      );

    case 'tokyo_neon':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {/* Subtle cyber scanline texture */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(34,211,238,0.22) 0px, rgba(34,211,238,0.22) 1px, transparent 1px, transparent 5px)',
            }}
          />
          {/* Neon cyan & magenta HUD corner brackets */}
          <span className="absolute top-1.5 left-1.5 w-4 h-4 border-t-2 border-l-2 border-[#22D3EE] shadow-[0_0_8px_#22D3EE]" />
          <span className="absolute top-1.5 right-1.5 w-4 h-4 border-t-2 border-r-2 border-[#F472B6] shadow-[0_0_8px_#F472B6]" />
          <span className="absolute bottom-1.5 left-1.5 w-4 h-4 border-b-2 border-l-2 border-[#F472B6] shadow-[0_0_8px_#F472B6]" />
          <span className="absolute bottom-1.5 right-1.5 w-4 h-4 border-b-2 border-r-2 border-[#22D3EE] shadow-[0_0_8px_#22D3EE]" />
        </div>
      );

    case 'singapore_dragon':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {/* Imperial jade & gold fretwork corner ornaments */}
          <svg
            viewBox="0 0 320 180"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
          >
            {/* Top-left lattice */}
            <path
              d="M6,26 L6,6 L30,6 L30,14 L14,14 L14,22 L22,22"
              fill="none"
              stroke="#FBBF24"
              strokeWidth="1.5"
              opacity="0.72"
            />
            {/* Top-right lattice */}
            <path
              d="M314,26 L314,6 L290,6 L290,14 L306,14 L306,22 L298,22"
              fill="none"
              stroke="#FBBF24"
              strokeWidth="1.5"
              opacity="0.72"
            />
            {/* Bottom-left lattice */}
            <path
              d="M6,154 L6,174 L30,174 L30,166 L14,166 L14,158 L22,158"
              fill="none"
              stroke="#FBBF24"
              strokeWidth="1.5"
              opacity="0.72"
            />
            {/* Bottom-right lattice */}
            <path
              d="M314,154 L314,174 L290,174 L290,166 L306,166 L306,158 L298,158"
              fill="none"
              stroke="#FBBF24"
              strokeWidth="1.5"
              opacity="0.72"
            />
          </svg>
        </div>
      );

    case 'monte_carlo_royale':
      return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {/* Champagne gold Riviera medallion double frame */}
          <div className="absolute inset-1.5 rounded-[7px] border border-[#FACC15]/60" />
          <div className="absolute inset-[10px] rounded-[4px] border border-dashed border-[#FEF08A]/25" />
          {/* Subtle top/bottom champagne glow line */}
          <div className="absolute top-1.5 left-1/4 right-1/4 h-[2px] bg-gradient-to-r from-transparent via-[#FEF08A]/90 to-transparent" />
          <div className="absolute bottom-1.5 left-1/4 right-1/4 h-[2px] bg-gradient-to-r from-transparent via-[#FACC15]/70 to-transparent" />
        </div>
      );
  }
};

export const TournamentTableCard: React.FC<TournamentTableCardProps> = ({
  tourn,
  prevTournamentName,
  cardBox,
  isSelected,
  unlocked,
  wins,
  live,
  isLiveHere,
  canAfford,
  onCardClick,
  onResumeClick,
  onFinishOtherClick,
  onEnterClick,
}) => {
  const spec = CARD_SPECS[tourn.id];
  const { cornerRadius, feltPadX, feltPadY } = getTableCardGeometry(
    cardBox.width,
    cardBox.height,
    false
  );
  const isCompact = cardBox.height < 225;
  const trophySize = isCompact ? 26 : 34;

  const triggerCta = (e: React.MouseEvent, fn: () => void) => {
    e.stopPropagation();
    soundEngine.playUiTap();
    fn();
  };

  const renderBottomAction = () => {
    if (!unlocked) {
      return (
        <div
          className={`min-h-[44px] ${spec.ctaRadius} bg-black/68 border border-white/20 px-3 flex items-center justify-center gap-1.5 text-[11px] font-bold text-center text-white/95`}
        >
          <Lock className="w-3.5 h-3.5 shrink-0 text-amber-300" />
          <span className="truncate">
            Win {prevTournamentName ?? 'previous cup'} to unlock
          </span>
        </div>
      );
    }

    if (isLiveHere) {
      return (
        <button
          type="button"
          onClick={(e) => triggerCta(e, onResumeClick)}
          style={{
            boxShadow: spec.ctaShadow,
            fontFamily: spec.ctaFont,
          }}
          className={`w-full min-h-[44px] px-3.5 ${spec.ctaRadius} flex items-center justify-center gap-1.5 text-[12px] sm:text-[13px] font-black uppercase tracking-wider cursor-pointer transition-transform active:translate-y-[2px] ${spec.ctaResume}`}
        >
          <Play className="w-4 h-4" fill="currentColor" />
          <span>Resume Draw</span>
        </button>
      );
    }

    if (live) {
      return (
        <button
          type="button"
          onClick={(e) => triggerCta(e, onFinishOtherClick)}
          className={`w-full min-h-[44px] px-3.5 ${spec.ctaRadius} bg-white/92 hover:bg-white text-[#111111] border border-white/40 flex items-center justify-center gap-1.5 text-[11px] sm:text-[12px] font-black uppercase tracking-wide cursor-pointer transition-transform active:translate-y-[2px]`}
        >
          Finish current draw
        </button>
      );
    }

    const ctaClass = canAfford ? spec.ctaBase : spec.ctaNeed;
    return (
      <button
        type="button"
        onClick={(e) => triggerCta(e, onEnterClick)}
        style={{
          boxShadow: canAfford ? spec.ctaShadow : undefined,
          fontFamily: spec.ctaFont,
        }}
        className={`w-full min-h-[44px] px-3.5 ${spec.ctaRadius} flex items-center justify-center gap-1.5 ${
          tourn.id === 'singapore_dragon'
            ? 'text-[15px] sm:text-[17px] tracking-[0.12em]'
            : tourn.id === 'tokyo_neon'
              ? 'text-[11px] sm:text-[12px] tracking-[0.12em]'
              : 'text-[12px] sm:text-[13px] tracking-wider'
        } font-black uppercase cursor-pointer transition-transform active:translate-y-[2px] ${ctaClass}`}
      >
        <span>{canAfford ? 'Enter' : 'Need'}</span>
        <span className="font-num font-black">{formatDollar(tourn.entryFee)}</span>
      </button>
    );
  };

  const renderInnerDesign = () => {
    switch (tourn.id) {
      /* 1. RIO CARNIVAL — Tropical Sunburst Fiesta */
      case 'rio_carnival':
        return (
          <>
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="shrink-0 w-7 h-7 rounded-full bg-gradient-to-br from-[#FDE047] to-[#F59E0B] text-[#052E16] font-num font-black text-[11px] flex items-center justify-center shadow-[0_2px_8px_rgba(250,204,21,0.55)] border border-white/60">
                  01
                </span>
                <div className="min-w-0">
                  <h3
                    style={{ fontFamily: spec.titleFont }}
                    className="text-[clamp(15px,2.5dvw,22px)] font-bold tracking-wide leading-none text-[#FEF9C3] drop-shadow-[0_2px_4px_rgba(4,47,36,0.9)] truncate"
                  >
                    {tourn.name}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-[1px] rounded-full bg-[#FACC15]/22 border border-[#FDE047]/55 text-[#FEF08A]">
                      {tourn.playerCount}P · {formatLabel(tourn.gameFormat)}
                    </span>
                    <span className="text-[9px] sm:text-[10px] font-bold text-[#A7F3D0] truncate">
                      {tourn.theme.city}
                    </span>
                  </div>
                </div>
              </div>
              <TournamentTrophySvg
                motif={tourn.theme.trophyPalette.motif}
                primary={tourn.theme.trophyPalette.primary}
                secondary={tourn.theme.trophyPalette.secondary}
                size={trophySize}
                className="shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]"
                locked={!unlocked && wins === 0}
              />
            </div>

            <div className="relative z-10 my-auto flex flex-col items-center text-center">
              <div className="inline-flex flex-col items-center px-3.5 py-1 rounded-2xl bg-[#042F24]/75 border border-[#FDE047]/40">
                <span className="font-num font-black text-[clamp(22px,4dvw,34px)] leading-none text-[#4ADE80] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                  {formatDollar(tourn.winnerPrize)}
                </span>
                <span className="text-[9px] sm:text-[10px] font-bold text-[#FEF08A] tracking-wide mt-0.5 truncate max-w-full">
                  {tourn.twist.summaryLabel}
                  {wins > 0 ? ` · Won ${formatNumber(wins)}x` : ''}
                </span>
              </div>
              {!isCompact && (
                <div className="text-[9px] text-[#D1FAE5]/85 font-medium mt-1 truncate max-w-[92%]">
                  {tourn.theme.venueTagline}
                </div>
              )}
            </div>
          </>
        );

      /* 2. AMSTERDAM NIGHT LOUNGE — Nocturnal Jazz & Brass Club */
      case 'amsterdam_night':
        return (
          <>
            <div className="relative z-10 flex items-start justify-between gap-2 px-1">
              <div className="w-7 shrink-0 hidden sm:flex flex-col items-center pt-1 opacity-80">
                <span className="text-[9px] font-serif italic text-[#E2B45A]">No.</span>
                <span className="text-[11px] font-serif font-bold text-[#F8E2A6] leading-none">
                  II
                </span>
              </div>
              <div className="min-w-0 flex-1 text-center">
                <div className="flex items-center justify-center gap-1.5 text-[8.5px] sm:text-[9.5px] uppercase tracking-[0.2em] text-[#E2B45A] font-semibold">
                  <span className="h-[1px] w-4 bg-[#E2B45A]/60" />
                  <span className="truncate">
                    {tourn.theme.city} · {tourn.playerCount}P · {formatLabel(tourn.gameFormat)}
                  </span>
                  <span className="h-[1px] w-4 bg-[#E2B45A]/60" />
                </div>
                <h3
                  style={{ fontFamily: spec.titleFont }}
                  className="text-[clamp(14px,2.3dvw,20px)] font-bold italic tracking-wide leading-tight text-[#FFF8E7] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] truncate mt-0.5"
                >
                  {tourn.name}
                </h3>
              </div>
              <TournamentTrophySvg
                motif={tourn.theme.trophyPalette.motif}
                primary={tourn.theme.trophyPalette.primary}
                secondary={tourn.theme.trophyPalette.secondary}
                size={trophySize - 2}
                className="shrink-0"
                locked={!unlocked && wins === 0}
              />
            </div>

            <div className="relative z-10 my-auto text-center px-2">
              <div className="flex items-center justify-center gap-2">
                <span className="h-[1px] flex-1 max-w-[36px] bg-gradient-to-r from-transparent to-[#E2B45A]/70" />
                <span className="font-num font-black text-[clamp(21px,3.8dvw,32px)] leading-none text-[#4ADE80] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                  {formatDollar(tourn.winnerPrize)}
                </span>
                <span className="h-[1px] flex-1 max-w-[36px] bg-gradient-to-l from-transparent to-[#E2B45A]/70" />
              </div>
              <div
                style={{ fontFamily: spec.titleFont }}
                className="text-[10px] sm:text-[11px] italic text-[#E2B45A] truncate mt-0.5"
              >
                {tourn.twist.summaryLabel}
                {wins > 0 ? ` · Won ${formatNumber(wins)}x` : ''}
              </div>
              {!isCompact && (
                <div className="text-[9px] text-[#BFDBFE]/80 tracking-wide truncate mt-0.5">
                  {tourn.theme.venueTagline}
                </div>
              )}
            </div>
          </>
        );

      /* 3. BARCELONA PALACE — Catalan Royal Mosaic Hall */
      case 'barcelona_palace':
        return (
          <>
            <div className="relative z-10 flex items-center justify-between gap-2 px-1">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span
                    style={{ fontFamily: spec.titleFont }}
                    className="text-[9px] font-black tracking-[0.18em] text-[#F5D06B] px-1.5 py-[1px] border border-[#F5D06B]/60 bg-[#3B0815]/70"
                  >
                    PALAU III
                  </span>
                  <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.12em] text-[#FDA4AF] truncate">
                    {tourn.playerCount}P · {formatLabel(tourn.gameFormat)}
                  </span>
                </div>
                <h3
                  style={{ fontFamily: spec.titleFont }}
                  className="text-[clamp(13px,2.2dvw,19px)] font-black uppercase tracking-[0.1em] leading-tight text-[#FFF5E1] drop-shadow-[0_2px_6px_rgba(40,4,14,0.95)] truncate mt-0.5"
                >
                  {tourn.name}
                </h3>
              </div>
              <div className="shrink-0 p-1 rounded-full bg-[#3A0714]/65 border border-[#F5D06B]/55">
                <TournamentTrophySvg
                  motif={tourn.theme.trophyPalette.motif}
                  primary={tourn.theme.trophyPalette.primary}
                  secondary={tourn.theme.trophyPalette.secondary}
                  size={trophySize - 4}
                  locked={!unlocked && wins === 0}
                />
              </div>
            </div>

            {/* Catalan diamond divider + prize */}
            <div className="relative z-10 my-auto text-center px-2">
              <div className="flex items-center justify-center gap-1.5 mb-0.5 opacity-80">
                <span className="h-[1px] w-8 bg-gradient-to-r from-transparent to-[#F5D06B]" />
                <span className="w-1.5 h-1.5 rotate-45 bg-[#F5D06B]" />
                <span className="w-1.5 h-1.5 rotate-45 bg-[#FB7185]" />
                <span className="w-1.5 h-1.5 rotate-45 bg-[#F5D06B]" />
                <span className="h-[1px] w-8 bg-gradient-to-l from-transparent to-[#F5D06B]" />
              </div>
              <div className="font-num font-black text-[clamp(21px,3.8dvw,32px)] leading-none text-[#4ADE80] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                {formatDollar(tourn.winnerPrize)}
              </div>
              <div className="text-[9.5px] sm:text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#FDE68A] truncate mt-0.5">
                {tourn.twist.summaryLabel}
                {wins > 0 ? ` · ${formatNumber(wins)}x Champ` : ''}
              </div>
              {!isCompact && (
                <div className="text-[9px] text-[#FECDD3]/80 truncate mt-0.5">
                  {tourn.theme.venueTagline}
                </div>
              )}
            </div>
          </>
        );

      /* 4. TOKYO NEON ARENA — Shibuya Cyber-HUD */
      case 'tokyo_neon':
        return (
          <>
            <div className="relative z-10 flex items-start justify-between gap-2 px-1">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 font-mono text-[8.5px] sm:text-[9.5px] tracking-[0.14em] text-[#22D3EE]">
                  <span className="px-1 bg-[#22D3EE]/18 border border-[#22D3EE]/60 font-bold">
                    ARC_04
                  </span>
                  <span className="text-[#F472B6] font-bold truncate">
                    {tourn.playerCount}P // {formatLabel(tourn.gameFormat).toUpperCase()}
                  </span>
                </div>
                <h3
                  style={{
                    fontFamily: spec.titleFont,
                    textShadow: '0 0 12px rgba(34,211,238,0.65), 0 2px 4px rgba(0,0,0,0.9)',
                  }}
                  className="text-[clamp(12px,2.05dvw,17px)] font-black uppercase tracking-[0.09em] leading-tight text-white truncate mt-1"
                >
                  {tourn.name}
                </h3>
              </div>
              <TournamentTrophySvg
                motif={tourn.theme.trophyPalette.motif}
                primary={tourn.theme.trophyPalette.primary}
                secondary={tourn.theme.trophyPalette.secondary}
                size={trophySize - 2}
                className="shrink-0 drop-shadow-[0_0_8px_rgba(34,211,238,0.55)]"
                locked={!unlocked && wins === 0}
              />
            </div>

            {/* Cyber HUD Telemetry Prize Box */}
            <div className="relative z-10 my-auto px-1">
              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#07071A]/72 border-l-2 border-r-2 border-l-[#22D3EE] border-r-[#F472B6] border-y border-y-white/10">
                <div className="min-w-0 text-left">
                  <div className="font-mono text-[8px] uppercase tracking-[0.18em] text-[#67E8F9]">
                    PRIZE_POOL
                  </div>
                  <div className="font-mono text-[9px] sm:text-[10px] text-[#F9A8D4] truncate">
                    [{tourn.twist.summaryLabel}]
                    {wins > 0 ? ` ×${formatNumber(wins)}` : ''}
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: spec.titleFont,
                    textShadow: '0 0 10px rgba(74,222,128,0.55)',
                  }}
                  className="shrink-0 font-num font-black text-[clamp(19px,3.4dvw,28px)] leading-none text-[#4ADE80]"
                >
                  {formatDollar(tourn.winnerPrize)}
                </div>
              </div>
              {!isCompact && (
                <div className="font-mono text-[8.5px] text-[#A5F3FC]/80 tracking-wider text-center truncate mt-1">
                  // {tourn.theme.venueTagline.toUpperCase()}
                </div>
              )}
            </div>
          </>
        );

      /* 5. SINGAPORE DRAGON — Imperial Jade & Gold Dynasty */
      case 'singapore_dragon':
        return (
          <>
            <div className="relative z-10 flex items-center justify-between gap-2 px-1">
              {/* Crimson imperial chop-seal */}
              <div className="shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-[4px] bg-gradient-to-br from-[#DC2626] to-[#7F1D1D] border border-[#FDE68A]/80 flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.65)]">
                <span
                  style={{ fontFamily: "'Cinzel', serif" }}
                  className="text-[12px] sm:text-[13px] font-black text-[#FEF3C7] leading-none"
                >
                  V
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <h3
                  style={{
                    fontFamily: spec.titleFont,
                    textShadow: '0 2px 0 #1A0A04, 0 4px 10px rgba(0,0,0,0.85)',
                  }}
                  className="text-[clamp(18px,3.1dvw,27px)] uppercase tracking-[0.1em] leading-none text-[#FEF08A] truncate"
                >
                  {tourn.name}
                </h3>
                <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.14em] text-[#6EE7B7] truncate mt-0.5">
                  {tourn.theme.city} · {tourn.playerCount}P · {formatLabel(tourn.gameFormat)}
                </div>
              </div>
              <TournamentTrophySvg
                motif={tourn.theme.trophyPalette.motif}
                primary={tourn.theme.trophyPalette.primary}
                secondary={tourn.theme.trophyPalette.secondary}
                size={trophySize}
                className="shrink-0 drop-shadow-[0_2px_6px_rgba(251,191,36,0.45)]"
                locked={!unlocked && wins === 0}
              />
            </div>

            <div className="relative z-10 my-auto text-center px-1">
              <div className="inline-flex items-center gap-2 px-3 py-0.5 border-y border-[#FBBF24]/55 bg-[#031F17]/55">
                <span className="w-1.5 h-1.5 bg-[#EF4444] rotate-45 shrink-0" />
                <span className="font-num font-black text-[clamp(22px,3.9dvw,33px)] leading-none text-[#4ADE80] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                  {formatDollar(tourn.winnerPrize)}
                </span>
                <span className="w-1.5 h-1.5 bg-[#EF4444] rotate-45 shrink-0" />
              </div>
              <div className="text-[9.5px] sm:text-[10.5px] font-bold tracking-wider uppercase text-[#FDE68A] truncate mt-0.5">
                {tourn.twist.summaryLabel}
                {wins > 0 ? ` · Won ${formatNumber(wins)}x` : ''}
              </div>
              {!isCompact && (
                <div className="text-[9px] text-[#A7F3D0]/80 truncate mt-0.5">
                  {tourn.theme.venueTagline}
                </div>
              )}
            </div>
          </>
        );

      /* 6. MONTE CARLO ROYALE — Black-Tie Riviera Grand Finale */
      case 'monte_carlo_royale':
        return (
          <>
            <div className="relative z-10 flex items-center justify-between gap-2 px-1.5">
              <div className="shrink-0 w-7 h-7 rounded-full bg-[#090F1C]/80 border border-[#FACC15]/75 flex items-center justify-center text-[#FACC15] shadow-[0_0_10px_rgba(250,204,21,0.3)]">
                <Crown className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0 flex-1 text-center">
                <div className="flex items-center justify-center gap-1 text-[8px] sm:text-[9px] font-bold uppercase tracking-[0.22em] text-[#FACC15]">
                  <Sparkles className="w-2.5 h-2.5 shrink-0" />
                  <span className="truncate">
                    GRAND FINALE · {tourn.playerCount}P · {formatLabel(tourn.gameFormat)}
                  </span>
                </div>
                <h3
                  style={{ fontFamily: spec.titleFont }}
                  className="text-[clamp(14px,2.4dvw,21px)] font-black tracking-[0.06em] leading-tight text-[#FFFBEB] drop-shadow-[0_2px_8px_rgba(0,0,0,0.92)] truncate mt-0.5"
                >
                  {tourn.name}
                </h3>
              </div>
              <TournamentTrophySvg
                motif={tourn.theme.trophyPalette.motif}
                primary={tourn.theme.trophyPalette.primary}
                secondary={tourn.theme.trophyPalette.secondary}
                size={trophySize}
                className="shrink-0 drop-shadow-[0_0_8px_rgba(250,204,21,0.45)]"
                locked={!unlocked && wins === 0}
              />
            </div>

            <div className="relative z-10 my-auto text-center px-2">
              <div className="inline-flex items-center gap-2">
                <span className="text-[#FACC15] text-[10px]">◆</span>
                <span
                  style={{ textShadow: '0 2px 10px rgba(0,0,0,0.95)' }}
                  className="font-num font-black text-[clamp(22px,4.1dvw,34px)] leading-none text-[#4ADE80]"
                >
                  {formatDollar(tourn.winnerPrize)}
                </span>
                <span className="text-[#FACC15] text-[10px]">◆</span>
              </div>
              <div className="text-[9.5px] sm:text-[10.5px] font-semibold tracking-wide text-[#FEF08A] truncate mt-0.5">
                {tourn.twist.summaryLabel}
                {wins > 0 ? ` · Won ${formatNumber(wins)}x` : ''}
              </div>
              {!isCompact && (
                <div
                  style={{ fontFamily: spec.titleFont }}
                  className="text-[9.5px] italic text-[#BAE6FD]/85 truncate mt-0.5"
                >
                  {tourn.theme.venueTagline}
                </div>
              )}
            </div>
          </>
        );
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onCardClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onCardClick();
        }
      }}
      style={{
        borderRadius: `${cornerRadius}px`,
        boxShadow: isSelected
          ? `0 0 0 2.5px ${spec.selectionRing}, 0 20px 38px -10px ${spec.selectionGlow}`
          : '0 12px 24px -8px rgba(0, 0, 0, 0.36)',
      }}
      className={`group relative w-full h-full transition-shadow duration-200 select-none ${
        unlocked ? 'cursor-pointer' : 'cursor-not-allowed'
      }`}
    >
      <FullTableCardCanvas
        skin={tourn.theme.tableSkin}
        width={cardBox.width}
        height={cardBox.height}
        vertical={false}
        dimmed={!unlocked}
        priority={isSelected}
      />

      <div
        style={{
          top: `${feltPadY}px`,
          bottom: `${feltPadY}px`,
          left: `${feltPadX}px`,
          right: `${feltPadX}px`,
        }}
        className="absolute flex flex-col justify-between p-2 h-xs:p-1.5 sm:p-3 text-white rounded-[8px] overflow-hidden"
      >
        <div
          aria-hidden="true"
          style={spec.scrimStyle}
          className="pointer-events-none absolute inset-0"
        />
        <CardDecorLayer id={tourn.id} />

        {renderInnerDesign()}

        <div className="relative z-10">{renderBottomAction()}</div>
      </div>
    </div>
  );
};
