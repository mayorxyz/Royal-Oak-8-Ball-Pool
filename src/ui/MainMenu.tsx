import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Backpack,
  Calendar,
  Coins,
  Crown,
  Disc,
  Gift,
  Lock,
  ShoppingBag,
  Star,
  Target,
  Trophy,
} from 'lucide-react';
import eightBallImg from '../assets/images/mode_eight_ball_1796914279724.jpg';
import nineBallImg from '../assets/images/mode_nine_ball_1796914280527.jpg';
import championshipsImg from '../assets/images/mode_championships_1796914280754.jpg';
import tournamentsImg from '../assets/images/mode_tournaments_1796914281814.jpg';
import challengesImg from '../assets/images/mode_challenges_1796914280798.jpg';
import eventsImg from '../assets/images/mode_events_1796914281671.jpg';
import { soundEngine } from '../audio/soundEngine';
import { dailyLoginReward } from '../economy/formulas';
import { getChampionships } from '../modes/championships';
import { getLiveEvents } from '../modes/events';
import { TOURNAMENTS } from '../modes/tournaments';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Chip, NavRail, useSwipeGuard } from './components';

type ModeCardThemeId =
  | 'eightBall'
  | 'nineBall'
  | 'championships'
  | 'tournaments'
  | 'challenges'
  | 'events';

interface CarouselModeCard {
  id: ModeCardThemeId;
  badge: string;
  title: string;
  subtitle: string;
  statLabel: string;
  imageUrl?: string;
  locked?: boolean;
  highlight?: boolean;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  onSelect: () => void;
}

interface ModeCardTheme {
  selectedBorder: string;
  idleBorder: string;
  badgeClass: string;
  iconColor: string;
  accentLine: string;
  scrimTint: string;
}

const MODE_CARD_THEMES: Record<ModeCardThemeId, ModeCardTheme> = {
  eightBall: {
    selectedBorder:
      'border-[#10B981] ring-2 ring-[#10B981]/40 shadow-[0_20px_36px_-10px_rgba(0,0,0,0.55),0_8px_20px_-4px_rgba(16,185,129,0.34),inset_0_1px_1px_rgba(255,255,255,0.35)]',
    idleBorder:
      'border-[#10B981]/35 shadow-[0_10px_22px_-8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(167,243,208,0.22)]',
    badgeClass: 'bg-[#065F46]/90 border border-[#34D399]/55 text-white rounded-md',
    iconColor: 'text-[#34D399]',
    accentLine: 'bg-gradient-to-r from-[#34D399] via-[#10B981]/60 to-transparent',
    scrimTint: 'from-[#031F16]/95 via-black/25 to-[#064E3B]/45',
  },
  nineBall: {
    selectedBorder:
      'border-[#3B82F6] ring-2 ring-[#3B82F6]/45 shadow-[0_20px_36px_-10px_rgba(0,0,0,0.55),0_8px_20px_-4px_rgba(59,130,246,0.35),inset_0_1px_1px_rgba(255,255,255,0.35)]',
    idleBorder:
      'border-[#60A5FA]/35 shadow-[0_10px_22px_-8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(147,197,253,0.22)]',
    badgeClass:
      'bg-[#1E3A8A]/90 border border-[#60A5FA]/60 text-[#EFF6FF] rounded-lg -skew-x-6',
    iconColor: 'text-[#FBBF24]',
    accentLine: 'bg-gradient-to-r from-[#38BDF8] via-[#FBBF24]/70 to-transparent',
    scrimTint: 'from-[#091534]/95 via-black/25 to-[#1E3A8A]/45',
  },
  championships: {
    selectedBorder:
      'border-[#F59E0B] ring-2 ring-[#F59E0B]/45 shadow-[0_20px_36px_-10px_rgba(0,0,0,0.55),0_8px_20px_-4px_rgba(245,158,11,0.34),inset_0_1px_1px_rgba(253,230,138,0.45)]',
    idleBorder:
      'border-[#F59E0B]/40 shadow-[0_10px_22px_-8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(253,230,138,0.24)]',
    badgeClass:
      'bg-[#1C1408]/90 border border-[#F59E0B]/70 text-[#FDE68A] rounded-[8px]',
    iconColor: 'text-[#FBBF24]',
    accentLine: 'bg-gradient-to-r from-[#FDE68A] via-[#F59E0B]/65 to-transparent',
    scrimTint: 'from-[#1C1204]/95 via-black/30 to-[#451A03]/45',
  },
  tournaments: {
    selectedBorder:
      'border-[#F05A1A] ring-2 ring-[#F05A1A]/45 shadow-[0_20px_36px_-10px_rgba(0,0,0,0.55),0_8px_20px_-4px_rgba(240,90,26,0.36),inset_0_1px_1px_rgba(255,255,255,0.35)]',
    idleBorder:
      'border-[#F05A1A]/35 shadow-[0_10px_22px_-8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(253,186,116,0.22)]',
    badgeClass:
      'bg-[#991B1B]/90 border border-[#FB923C]/55 text-white rounded-full',
    iconColor: 'text-[#FB923C]',
    accentLine: 'bg-gradient-to-r from-[#F05A1A] via-[#EF4444]/65 to-transparent',
    scrimTint: 'from-[#230907]/95 via-black/30 to-[#7F1D1D]/40',
  },
  challenges: {
    selectedBorder:
      'border-[#14B8A6] ring-2 ring-[#14B8A6]/45 shadow-[0_20px_36px_-10px_rgba(0,0,0,0.55),0_8px_20px_-4px_rgba(20,184,166,0.34),inset_0_1px_1px_rgba(255,255,255,0.35)]',
    idleBorder:
      'border-[#2DD4BF]/35 shadow-[0_10px_22px_-8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(153,246,228,0.22)]',
    badgeClass:
      'bg-[#0F172A]/90 border border-[#2DD4BF]/60 text-[#99F6E4] rounded-sm',
    iconColor: 'text-[#2DD4BF]',
    accentLine: 'bg-gradient-to-r from-[#2DD4BF] via-[#0EA5E9]/60 to-transparent',
    scrimTint: 'from-[#071A1E]/95 via-black/30 to-[#115E59]/40',
  },
  events: {
    selectedBorder:
      'border-[#C084FC] ring-2 ring-[#C084FC]/45 shadow-[0_20px_36px_-10px_rgba(0,0,0,0.55),0_8px_20px_-4px_rgba(192,132,252,0.36),inset_0_1px_1px_rgba(255,255,255,0.35)]',
    idleBorder:
      'border-[#C084FC]/35 shadow-[0_10px_22px_-8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(243,232,255,0.22)]',
    badgeClass:
      'bg-[#581C87]/90 border border-[#E879F9]/60 text-[#FAF5FF] rounded-full',
    iconColor: 'text-[#FDE047]',
    accentLine: 'bg-gradient-to-r from-[#E879F9] via-[#FDE047]/65 to-transparent',
    scrimTint: 'from-[#1E0836]/95 via-black/30 to-[#581C87]/45',
  },
};

const ModeCardMotif: React.FC<{ id: ModeCardThemeId; locked?: boolean }> = ({ id, locked }) => {
  if (locked) return null;

  switch (id) {
    case 'eightBall':
      return (
        <svg
          viewBox="0 0 120 120"
          className="absolute inset-0 w-full h-full pointer-events-none select-none opacity-45"
          aria-hidden="true"
        >
          <path d="M92 14 H108 V30" fill="none" stroke="#6EE7B7" strokeWidth="1.4" />
          <path d="M12 90 V106 H28" fill="none" stroke="#6EE7B7" strokeWidth="1.4" />
          <circle cx="98" cy="52" r="14" fill="none" stroke="#34D399" strokeWidth="1" strokeDasharray="3 3" />
        </svg>
      );
    case 'nineBall':
      return (
        <svg
          viewBox="0 0 120 120"
          className="absolute inset-0 w-full h-full pointer-events-none select-none opacity-45"
          aria-hidden="true"
        >
          <polygon
            points="92,36 105,52 92,68 79,52"
            fill="none"
            stroke="#7DD3FC"
            strokeWidth="1.2"
          />
          <polygon
            points="92,42 100,52 92,62 84,52"
            fill="none"
            stroke="#FBBF24"
            strokeWidth="0.9"
          />
        </svg>
      );
    case 'championships':
      return (
        <svg
          viewBox="0 0 120 120"
          className="absolute inset-0 w-full h-full pointer-events-none select-none opacity-65"
          aria-hidden="true"
        >
          <path d="M8 22 V8 H22" fill="none" stroke="#FBBF24" strokeWidth="1.5" />
          <path d="M98 8 H112 V22" fill="none" stroke="#FBBF24" strokeWidth="1.5" />
          <path d="M8 98 V112 H22" fill="none" stroke="#FBBF24" strokeWidth="1.5" />
          <path d="M98 112 H112 V98" fill="none" stroke="#FBBF24" strokeWidth="1.5" />
          <circle cx="60" cy="8" r="1.5" fill="#FDE68A" />
        </svg>
      );
    case 'tournaments':
      return (
        <svg
          viewBox="0 0 120 120"
          className="absolute inset-0 w-full h-full pointer-events-none select-none opacity-50"
          aria-hidden="true"
        >
          <path
            d="M78 36 H90 V48 H102 M78 60 H90 V48 M90 48 H106"
            fill="none"
            stroke="#FDA4AF"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="106" cy="48" r="2.2" fill="#F05A1A" />
        </svg>
      );
    case 'challenges':
      return (
        <svg
          viewBox="0 0 120 120"
          className="absolute inset-0 w-full h-full pointer-events-none select-none opacity-50"
          aria-hidden="true"
        >
          <path
            d="M28 68 L62 42 L96 58"
            fill="none"
            stroke="#5EEAD4"
            strokeWidth="1.15"
            strokeDasharray="3 3"
          />
          <circle cx="96" cy="58" r="7" fill="none" stroke="#2DD4BF" strokeWidth="1.1" />
          <line x1="96" y1="48" x2="96" y2="68" stroke="#2DD4BF" strokeWidth="0.9" />
          <line x1="86" y1="58" x2="106" y2="58" stroke="#2DD4BF" strokeWidth="0.9" />
        </svg>
      );
    case 'events':
      return (
        <svg
          viewBox="0 0 120 120"
          className="absolute inset-0 w-full h-full pointer-events-none select-none opacity-55"
          aria-hidden="true"
        >
          <path d="M16 14 L104 14" stroke="#FDE047" strokeWidth="0.8" strokeDasharray="2 5" />
          <path d="M16 106 L104 106" stroke="#E879F9" strokeWidth="0.8" strokeDasharray="2 5" />
          <polygon points="96,42 98,47 103,49 98,51 96,56 94,51 89,49 94,47" fill="#FDE047" opacity="0.8" />
        </svg>
      );
  }
};

const ClubsCrestArt: React.FC = () => (
  <svg
    viewBox="0 0 240 240"
    className="absolute inset-0 w-full h-full pointer-events-none select-none"
    aria-hidden="true"
  >
    <defs>
      <radialGradient id="clubBgGlow" cx="50%" cy="42%" r="60%">
        <stop offset="0%" stopColor="#F05A1A" stopOpacity="0.34" />
        <stop offset="52%" stopColor="#1E242B" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#0D0E12" stopOpacity="1" />
      </radialGradient>
      <linearGradient id="clubCueGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#E6C79C" />
        <stop offset="45%" stopColor="#A66B38" />
        <stop offset="100%" stopColor="#2B1A0E" />
      </linearGradient>
    </defs>
    <rect width="240" height="240" fill="url(#clubBgGlow)" />
    <circle cx="120" cy="112" r="64" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="2" />
    <circle cx="120" cy="112" r="54" fill="rgba(17,17,17,0.55)" stroke="#F05A1A" strokeOpacity="0.55" strokeWidth="1.5" />
    <line x1="64" y1="168" x2="176" y2="56" stroke="url(#clubCueGrad)" strokeWidth="6" strokeLinecap="round" />
    <line x1="176" y1="168" x2="64" y2="56" stroke="url(#clubCueGrad)" strokeWidth="6" strokeLinecap="round" />
    <polygon
      points="120,78 152,134 88,134"
      fill="none"
      stroke="rgba(255,255,255,0.75)"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <circle cx="120" cy="100" r="8" fill="#F05A1A" />
    <circle cx="111" cy="116" r="8" fill="#FFFFFF" />
    <circle cx="129" cy="116" r="8" fill="#1D4ED8" />
  </svg>
);

export const MainMenu: React.FC = () => {
  const { navigate, openTour } = useGameStore();
  const prog = useProgressionStore();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const swipeGuard = useSwipeGuard();

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [cardOffsets, setCardOffsets] = useState<number[]>([]);
  const [cardBox, setCardBox] = useState<{ width: number; height: number }>({
    width: 300,
    height: 280,
  });

  const canFreeSpin = prog.canClaimFreeSpin();
  const canClaimDaily = prog.canClaimDaily();
  const nineBallUnlocked = prog.isNineBallTourUnlocked();

  const eightCount = prog.getTourCompletedCount('eightBall');
  const eightStars = prog.getTourTotalStars('eightBall');
  const nineCount = prog.getTourCompletedCount('nineBall');
  const nineStars = prog.getTourTotalStars('nineBall');

  const championships = useMemo(() => getChampionships(), []);
  const champUnlocked = championships.filter((c) => prog.championships[c.id]?.unlocked).length;
  const champStars = championships.reduce(
    (sum, c) => sum + (prog.championships[c.id]?.stars ?? 0),
    0
  );

  const tournActive = prog.tournaments.activeBracket?.status === 'active';
  const tournActiveDef = tournActive
    ? TOURNAMENTS.find((t) => t.id === prog.tournaments.activeBracket?.tournamentId)
    : undefined;
  const tournUnlocked = prog.tournaments.unlockedIds.length;
  const tournTrophies = prog.tournaments.trophies.length;

  const liveEvents = useMemo(() => getLiveEvents(), []);
  const topEvent = liveEvents[0];
  const eventPts = Object.values(prog.eventsProgress.byEventId).reduce(
    (sum, r) => sum + r.points,
    0
  );

  const modeCards: CarouselModeCard[] = [
    {
      id: 'eightBall',
      badge: '8-Ball Tour',
      title: `${eightCount}/100`,
      subtitle: 'Solids & stripes · 10 halls',
      statLabel: `${eightStars}/300`,
      imageUrl: eightBallImg,
      icon: Star,
      onSelect: () => openTour('eightBall'),
    },
    {
      id: 'nineBall',
      badge: '9-Ball Tour',
      title: nineBallUnlocked ? `${nineCount}/100` : 'Locked',
      subtitle: nineBallUnlocked
        ? 'Lowest ball first · 10 clubs'
        : 'Clear 8-Ball W1 boss',
      statLabel: `${nineStars}/300`,
      imageUrl: nineBallImg,
      locked: !nineBallUnlocked,
      icon: Star,
      onSelect: () => openTour('nineBall'),
    },
    {
      id: 'championships',
      badge: 'Championships',
      title: `${champUnlocked}/${championships.length}`,
      subtitle: 'Win stars to unlock tables',
      statLabel: `${champStars} ★`,
      imageUrl: championshipsImg,
      icon: Trophy,
      onSelect: () => navigate('championships'),
    },
    {
      id: 'tournaments',
      badge: 'Tournaments',
      title: tournActiveDef ? tournActiveDef.name : `${tournUnlocked}/${TOURNAMENTS.length}`,
      subtitle: tournActive
        ? `Round ${(prog.tournaments.activeBracket?.currentRoundIndex ?? 0) + 1} in progress`
        : 'Single-elimination city cups',
      statLabel: `${tournTrophies} cups`,
      imageUrl: tournamentsImg,
      highlight: tournActive,
      icon: Crown,
      onSelect: () => navigate('tournaments'),
    },
    {
      id: 'challenges',
      badge: 'Challenges',
      title: `Lv.${prog.challengeProgress.currentLevel}`,
      subtitle: 'Trick shots, banks & spin trials',
      statLabel: `${prog.challengeProgress.completedCount} won`,
      imageUrl: challengesImg,
      icon: Target,
      onSelect: () => navigate('challenges'),
    },
    {
      id: 'events',
      badge: 'Events',
      title: `${liveEvents.length} Live`,
      subtitle: topEvent ? topEvent.title : 'Seasonal cups & milestone rewards',
      statLabel: `${eventPts} pts`,
      imageUrl: eventsImg,
      icon: Calendar,
      onSelect: () => navigate('events'),
    },
  ];

  const update3DTransforms = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const scrollerRect = scroller.getBoundingClientRect();
    const scrollerCenter = scrollerRect.left + scrollerRect.width / 2;

    let closestIdx = 0;
    let minAbsDist = Infinity;

    const offsets = cardRefs.current.map((cardEl, idx) => {
      if (!cardEl) return 0;
      const rect = cardEl.getBoundingClientRect();
      const cardCenter = rect.left + rect.width / 2;
      const step = Math.max(rect.width + 10, 1);
      const normalized = (cardCenter - scrollerCenter) / step;

      const absDist = Math.abs(normalized);
      if (absDist < minAbsDist) {
        minAbsDist = absDist;
        closestIdx = idx;
      }
      return normalized;
    });

    setCardOffsets(offsets);
    setSelectedIndex(closestIdx);
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const measure = () => {
      const rect = scroller.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const isPortrait = rect.height > rect.width * 1.02;
      let width: number;
      let height: number;

      if (isPortrait) {
        width = Math.min(rect.width - 28, Math.max(260, rect.width * 0.84), 390);
        height = Math.min(rect.height * 0.9, Math.max(width * 1.36, 360), 440);
      } else {
        height = Math.min(rect.height * 0.94, 420);
        const targetWidth = Math.max(height * 1.24, 280);
        width = Math.min(rect.width - 36, Math.max(rect.width * 0.64, 260), targetWidth, 420);
      }

      setCardBox({
        width: Math.max(180, Math.round(width)),
        height: Math.max(150, Math.round(height)),
      });
      window.requestAnimationFrame(update3DTransforms);
    };

    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    measure();
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [update3DTransforms]);

  const scrollToIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(modeCards.length - 1, index));
    const cardEl = cardRefs.current[clamped];
    if (cardEl) {
      cardEl.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
    setSelectedIndex(clamped);
  };

  const ownedSkinsCount =
    prog.ownedCueIds.length + prog.ownedTableIds.length + prog.ownedBallSetIds.length;

  const utilityTiles: Array<{
    label: string;
    sublabel: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    highlight?: boolean;
    onClick: () => void;
  }> = [
    {
      label: canClaimDaily ? 'Daily Gift' : `${prog.dailyStreak}d Streak`,
      sublabel: canClaimDaily
        ? `+${dailyLoginReward(prog.dailyStreak + 1)} coins`
        : 'Claimed today',
      icon: Gift,
      highlight: canClaimDaily,
      onClick: () => {
        if (!canClaimDaily) return;
        const res = prog.claimDailyBonus();
        if (res) soundEngine.playWin();
      },
    },
    {
      label: 'Lucky Spin',
      sublabel: canFreeSpin
        ? 'Free spin ready'
        : `${prog.inventory.spinTokens} tokens`,
      icon: Disc,
      highlight: canFreeSpin || prog.inventory.spinTokens > 0,
      onClick: () => navigate('lucky_spin'),
    },
    {
      label: 'Inventory',
      sublabel: `${ownedSkinsCount} skins`,
      icon: Backpack,
      onClick: () => navigate('inventory'),
    },
    {
      label: 'Shop',
      sublabel: `${prog.coins} coins`,
      icon: ShoppingBag,
      onClick: () => navigate('shop'),
    },
  ];

  const compactCard = cardBox.height < 230 || cardBox.width < 240;

  return (
    <div className="h-dvh w-dvw flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-2 sm:gap-3 overflow-hidden">
      <NavRail activeTab="home" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
        <section className="flex-1 min-h-0 flex flex-col justify-between gap-1 sm:gap-1.5 overflow-hidden">
          <div className="flex items-center justify-between gap-2 shrink-0 min-h-[44px]">
            <div className="min-w-0">
              <h1 className="text-[clamp(14px,3.6dvw,19px)] font-semibold text-[#111111] leading-none truncate">
                Royal Oak Pool
              </h1>
              <p className="text-[12px] text-[#8A8A8E] mt-1 leading-none truncate hidden md:block">
                Scroll left &amp; right to choose a mode
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {utilityTiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <button
                    key={tile.label}
                    type="button"
                    title={`${tile.label} · ${tile.sublabel}`}
                    aria-label={`${tile.label} · ${tile.sublabel}`}
                    onClick={() => {
                      soundEngine.playUiTap();
                      tile.onClick();
                    }}
                    className={`press-feedback hit-expand relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center cursor-pointer border transition-transform active:translate-y-[1px] shrink-0 ${
                      tile.highlight
                        ? 'bg-gradient-to-b from-[#FFF6F1] to-[#FFE8DC] border-[#F05A1A]/45 shadow-[0_3px_8px_-2px_rgba(240,90,26,0.24),0_2px_0_rgba(240,90,26,0.25),inset_0_1px_0_#fff]'
                        : 'bg-gradient-to-b from-white to-[#F7F7F9] border-[#E4E4E8] shadow-[0_3px_8px_-2px_rgba(17,17,17,0.08),0_2px_0_#DCDCE0,inset_0_1px_0_#fff]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${
                        tile.highlight ? 'text-[#F05A1A]' : 'text-[#111111]'
                      }`}
                      strokeWidth={1.85}
                    />
                    {tile.highlight && (
                      <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#F05A1A]" />
                    )}
                  </button>
                );
              })}
              <Chip
                variant="neutral"
                className="font-num py-1.5 px-2.5 shadow-[0_2px_6px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.8)]"
              >
                <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span>{prog.coins}</span>
              </Chip>
            </div>
          </div>

          {/* 3D Perspective Horizontal Carousel */}
          <div
            className="relative flex-1 min-h-0 w-full flex items-center"
            style={{ perspective: '1100px' }}
          >
            <div
              ref={scrollerRef}
              onScroll={update3DTransforms}
              {...swipeGuard}
              style={{
                transformStyle: 'preserve-3d',
                paddingInline: `max(12px, calc(50% - ${cardBox.width / 2}px))`,
              }}
              className="w-full h-full flex items-center gap-2.5 sm:gap-3.5 overflow-x-auto overflow-y-hidden snap-x snap-mandatory no-scrollbar py-1"
            >
              {modeCards.map((card, idx) => {
                const Icon = card.icon;
                const theme = MODE_CARD_THEMES[card.id];
                const isLocked = Boolean(card.locked);
                const offset = cardOffsets[idx] ?? idx;
                const absOffset = Math.min(Math.abs(offset), 2.5);
                const isSelected = idx === selectedIndex && absOffset < 0.45;

                const scale = Math.max(0.84, 1 - absOffset * 0.12);
                const rotateY = Math.max(-20, Math.min(20, -offset * 14));
                const translateZ = -absOffset * 90;
                const translateY = absOffset * 4;
                const brightness = Math.max(0.68, 1 - absOffset * 0.18);

                return (
                  <button
                    key={card.id}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    type="button"
                    onClick={() => {
                      soundEngine.playUiTap();
                      if (!isSelected) {
                        scrollToIndex(idx);
                      } else {
                        card.onSelect();
                      }
                    }}
                    style={{
                      width: `${cardBox.width}px`,
                      height: `${cardBox.height}px`,
                      transform: `perspective(1100px) translate3d(0, ${translateY}px, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                      filter: `brightness(${brightness})`,
                      zIndex: Math.round(20 - absOffset * 5),
                    }}
                    className={`press-feedback relative overflow-hidden shrink-0 snap-center rounded-[22px] ${
                      compactCard ? 'p-3' : 'p-4 sm:p-5'
                    } text-left flex flex-col justify-between cursor-pointer border-2 bg-[#111111] text-white transition-[box-shadow,border-color] duration-200 will-change-transform ${
                      isSelected
                        ? theme.selectedBorder
                        : card.highlight
                        ? 'border-[#F05A1A]/75 shadow-[0_10px_20px_-8px_rgba(0,0,0,0.45)]'
                        : isLocked
                        ? 'border-white/15 shadow-[0_8px_18px_-8px_rgba(0,0,0,0.4)]'
                        : theme.idleBorder
                    }`}
                  >
                    {card.imageUrl ? (
                      <img
                        src={card.imageUrl}
                        alt={card.badge}
                        referrerPolicy="no-referrer"
                        className={`absolute inset-0 w-full h-full object-cover pointer-events-none select-none transition-transform duration-300 ${
                          isSelected ? 'scale-105' : 'scale-100'
                        } ${isLocked ? 'opacity-40 grayscale' : 'opacity-90'}`}
                      />
                    ) : (
                      <ClubsCrestArt />
                    )}

                    <div
                      className={`absolute inset-0 pointer-events-none bg-gradient-to-t ${
                        isLocked ? 'from-black/95 via-black/35 to-black/65' : theme.scrimTint
                      }`}
                      aria-hidden="true"
                    />
                    <ModeCardMotif id={card.id} locked={isLocked} />
                    <div
                      className="absolute inset-0 pointer-events-none rounded-[22px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),inset_0_-12px_24px_rgba(0,0,0,0.48)]"
                      aria-hidden="true"
                    />

                    <div className="relative z-10 flex items-center justify-between gap-2 min-w-0">
                      <span
                        className={`px-2.5 py-1 text-[12px] sm:text-[13px] font-semibold inline-flex items-center gap-1.5 truncate shadow-sm ${
                          isLocked
                            ? 'rounded-full bg-black/75 text-white/90 border border-white/25'
                            : theme.badgeClass
                        }`}
                      >
                        {isLocked && <Lock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />}
                        <span className="truncate">{card.badge}</span>
                      </span>
                      <span className="text-[12px] sm:text-[13px] font-semibold font-num inline-flex items-center gap-1 shrink-0 text-white/95 drop-shadow">
                        <Icon
                          className={`w-4 h-4 ${isLocked ? 'text-white/60' : theme.iconColor}`}
                          strokeWidth={1.9}
                        />
                        {card.statLabel}
                      </span>
                    </div>

                    <div className="relative z-10 flex items-end justify-between gap-3 min-w-0">
                      <div className="space-y-0.5 min-w-0 flex-1">
                        {!isLocked && (
                          <div className={`h-[3px] w-12 rounded-full mb-1.5 ${theme.accentLine}`} />
                        )}
                        <div className="text-[clamp(22px,4dvw,30px)] h-short:text-[clamp(20px,5.2dvh,26px)] font-bold font-num leading-tight tracking-[-0.02em] truncate text-white drop-shadow">
                          {card.title}
                        </div>
                        <div
                          className={`text-[clamp(12px,2.2dvw,14px)] truncate drop-shadow ${
                            isLocked ? 'text-[#FDBA74] font-medium' : 'text-white/85'
                          }`}
                        >
                          {card.subtitle}
                        </div>
                      </div>

                      <span
                        aria-hidden="true"
                        className={`shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border transition-opacity ${
                          isSelected
                            ? 'bg-white/18 border-white/35 text-white opacity-100 backdrop-blur-sm'
                            : 'bg-black/25 border-white/15 text-white/60 opacity-65'
                        }`}
                      >
                        {isLocked ? (
                          <Lock className="w-4 h-4" strokeWidth={2} />
                        ) : (
                          <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Card Position Indicator */}
          <div
            aria-hidden="true"
            className="shrink-0 flex items-center justify-center gap-1.5 py-0.5 pointer-events-none"
          >
            {modeCards.map((card, idx) => (
              <span
                key={card.id}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  idx === selectedIndex
                    ? 'w-5 bg-[#111111]/80'
                    : 'w-1.5 bg-[#111111]/25'
                }`}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};