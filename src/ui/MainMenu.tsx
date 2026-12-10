import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Backpack,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Disc,
  Gift,
  Lock,
  ShoppingBag,
  Star,
  Target,
  Trophy,
  Users,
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
import { Card, Chip, NavRail, useSwipeGuard } from './components';

interface CarouselModeCard {
  id: string;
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
  const [cardSize, setCardSize] = useState<number>(190);

  const canFreeSpin = prog.canClaimFreeSpin();
  const canClaimDaily = prog.canClaimDaily();
  const activeClub = prog.getActiveClub();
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
    {
      id: 'clubs',
      badge: 'Clubs',
      title: activeClub ? `[${activeClub.tag}]` : 'Join Club',
      subtitle: activeClub ? activeClub.name : 'Weekly chests & captain sparring',
      statLabel: activeClub ? `${prog.clubsProgress.clubXp} XP` : 'Open',
      icon: Users,
      onSelect: () => navigate('clubs'),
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
      const step = Math.max(rect.width + 12, 1);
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
      const isNarrow = rect.width < 520;
      const computed = isNarrow
        ? Math.min(rect.width * 0.68, rect.height * 0.9, 276)
        : Math.min(Math.max(134, rect.height * 0.88), rect.width * 0.44, 248);
      setCardSize(Math.max(126, Math.round(computed)));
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

  const scrollModes = (dir: -1 | 1) => {
    soundEngine.playUiTap();
    scrollToIndex(selectedIndex + dir);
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

  const compactCard = cardSize < 168;

  return (
    <div className="h-dvh w-dvw bg-gradient-to-b from-[#EAECEF] to-[#DCDFE5] flex portrait:flex-col-reverse landscape:flex-row safe-area-landscape gap-2 sm:gap-3 overflow-hidden">
      <NavRail activeTab="home" />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-2 sm:gap-2.5 overflow-hidden">
        <Card
          padding="sm"
          className="flex-1 min-h-0 flex flex-col justify-between gap-1.5 sm:gap-2 overflow-hidden sm:p-4 shadow-[0_14px_32px_-10px_rgba(17,17,17,0.14),0_2px_0_rgba(255,255,255,0.9)_inset] border border-white/80"
        >
          <div className="flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <h1 className="text-[clamp(16px,2.2dvw,19px)] font-semibold text-[#111111] leading-none truncate">
                Royal Oak Pool
              </h1>
              <p className="text-[12px] text-[#8A8A8E] mt-1 leading-none truncate hidden sm:block">
                Scroll left &amp; right to choose a mode
              </p>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <Chip
                variant="neutral"
                className="font-num py-1.5 px-2.5 shadow-[0_2px_6px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.8)]"
              >
                <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span>{prog.coins}</span>
              </Chip>
              <button
                type="button"
                aria-label="Scroll modes left"
                onClick={() => scrollModes(-1)}
                disabled={selectedIndex === 0}
                className="press-feedback w-11 h-11 rounded-full bg-[#F4F4F6] text-[#111111] flex items-center justify-center cursor-pointer disabled:opacity-40 shadow-[0_3px_8px_rgba(0,0,0,0.08),inset_0_1px_0_#fff]"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={2} />
              </button>
              <button
                type="button"
                aria-label="Scroll modes right"
                onClick={() => scrollModes(1)}
                disabled={selectedIndex === modeCards.length - 1}
                className="press-feedback w-11 h-11 rounded-full bg-[#F4F4F6] text-[#111111] flex items-center justify-center cursor-pointer disabled:opacity-40 shadow-[0_3px_8px_rgba(0,0,0,0.08),inset_0_1px_0_#fff]"
              >
                <ChevronRight className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
          </div>

          {/* 3D Perspective Horizontal Carousel */}
          <div
            className="relative flex-1 min-h-0 w-full flex items-center"
            style={{ perspective: '1000px' }}
          >
            <div
              ref={scrollerRef}
              onScroll={update3DTransforms}
              {...swipeGuard}
              style={{
                transformStyle: 'preserve-3d',
                paddingInline: `max(12px, calc(50% - ${cardSize / 2}px))`,
              }}
              className="w-full h-full flex items-center gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar py-1"
            >
              {modeCards.map((card, idx) => {
                const Icon = card.icon;
                const isLocked = Boolean(card.locked);
                const offset = cardOffsets[idx] ?? idx;
                const absOffset = Math.min(Math.abs(offset), 2.5);
                const isSelected = idx === selectedIndex && absOffset < 0.45;

                const scale = Math.max(0.76, 1 - absOffset * 0.14);
                const rotateY = Math.max(-28, Math.min(28, -offset * 16));
                const translateZ = -absOffset * 48;
                const translateY = absOffset * 5;
                const brightness = Math.max(0.62, 1 - absOffset * 0.22);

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
                      width: `${cardSize}px`,
                      height: `${cardSize}px`,
                      transform: `perspective(1000px) translate3d(0, ${translateY}px, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                      filter: `brightness(${brightness})`,
                      zIndex: Math.round(20 - absOffset * 5),
                    }}
                    className={`press-feedback relative overflow-hidden shrink-0 snap-center rounded-[20px] ${
                      compactCard ? 'p-2.5' : 'p-3'
                    } text-left flex flex-col justify-between cursor-pointer border bg-[#111111] text-white transition-[box-shadow,border-color] duration-200 will-change-transform ${
                      isSelected
                        ? 'border-[#F05A1A] ring-2 ring-[#F05A1A]/40 shadow-[0_20px_36px_-10px_rgba(0,0,0,0.55),0_8px_20px_-4px_rgba(240,90,26,0.32),inset_0_1px_1px_rgba(255,255,255,0.35)]'
                        : card.highlight
                        ? 'border-[#F05A1A]/70 shadow-[0_10px_20px_-8px_rgba(0,0,0,0.45)]'
                        : isLocked
                        ? 'border-white/15 shadow-[0_8px_18px_-8px_rgba(0,0,0,0.4)]'
                        : 'border-white/15 shadow-[0_10px_22px_-8px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.18)]'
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
                      className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/95 via-black/30 to-black/60"
                      aria-hidden="true"
                    />
                    <div
                      className="absolute inset-0 pointer-events-none rounded-[20px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),inset_0_-10px_20px_rgba(0,0,0,0.45)]"
                      aria-hidden="true"
                    />

                    <div className="relative z-10 flex items-center justify-between gap-1 min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded-full ${
                          compactCard ? 'text-[11px]' : 'text-[12px]'
                        } font-semibold inline-flex items-center gap-1 truncate shadow-sm ${
                          isLocked
                            ? 'bg-black/75 text-white/90 border border-white/25'
                            : 'bg-[#F05A1A] text-white'
                        }`}
                      >
                        {isLocked && <Lock className="w-3 h-3 shrink-0" strokeWidth={2} />}
                        <span className="truncate">{card.badge}</span>
                      </span>
                      <span
                        className={`${
                          compactCard ? 'text-[11px]' : 'text-[12px]'
                        } font-semibold font-num inline-flex items-center gap-1 shrink-0 text-white/90 drop-shadow`}
                      >
                        <Icon className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.85} />
                        {card.statLabel}
                      </span>
                    </div>

                    <div className="relative z-10 space-y-0.5 min-w-0">
                      <div className="text-[clamp(15px,2.4dvw,21px)] font-bold font-num leading-tight tracking-[-0.02em] truncate text-white drop-shadow">
                        {card.title}
                      </div>
                      <div
                        className={`text-[12px] truncate drop-shadow ${
                          isLocked ? 'text-[#FDBA74] font-medium' : 'text-white/80'
                        }`}
                      >
                        {card.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Pagination Dots */}
          <div className="flex items-center justify-center gap-1.5 shrink-0 pt-0.5">
            {modeCards.map((card, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={card.id}
                  type="button"
                  aria-label={`Focus ${card.badge}`}
                  onClick={() => {
                    soundEngine.playUiTap();
                    scrollToIndex(idx);
                  }}
                  className={`hit-expand h-2 rounded-full transition-all duration-200 cursor-pointer ${
                    active
                      ? 'w-5 bg-[#F05A1A] shadow-[0_1px_4px_rgba(240,90,26,0.5)]'
                      : 'w-2 bg-[#111111]/20 hover:bg-[#111111]/40'
                  }`}
                />
              );
            })}
          </div>
        </Card>

        {/* Utility Row: 2x2 in Portrait, 4-col in Landscape */}
        <div className="grid portrait:grid-cols-2 landscape:grid-cols-4 gap-2 shrink-0">
          {utilityTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.label}
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  tile.onClick();
                }}
                className={`press-feedback rounded-[14px] min-h-[48px] px-2.5 py-1.5 flex items-center justify-start sm:justify-center gap-2 cursor-pointer border transition-transform active:translate-y-[1px] min-w-0 ${
                  tile.highlight
                    ? 'bg-gradient-to-b from-[#FFF6F1] to-[#FFE8DC] border-[#F05A1A]/45 shadow-[0_4px_10px_-2px_rgba(240,90,26,0.22),0_2px_0_rgba(240,90,26,0.25),inset_0_1px_0_#fff]'
                    : 'bg-gradient-to-b from-white to-[#F7F7F9] border-[#E4E4E8] shadow-[0_4px_10px_-2px_rgba(17,17,17,0.08),0_2px_0_#DCDCE0,inset_0_1px_0_#fff]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    tile.highlight ? 'text-[#F05A1A]' : 'text-[#111111]'
                  }`}
                  strokeWidth={1.85}
                />
                <div className="min-w-0 text-left flex-1 sm:flex-initial">
                  <div
                    className={`text-[12px] font-semibold truncate leading-tight ${
                      tile.highlight ? 'text-[#F05A1A]' : 'text-[#111111]'
                    }`}
                  >
                    {tile.label}
                  </div>
                  <div className="text-[12px] text-[#8A8A8E] truncate leading-tight">
                    {tile.sublabel}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};