import React from 'react';
import {
  Backpack,
  Calendar,
  Crown,
  Disc,
  Lock,
  ShoppingBag,
  Star,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Card, Chip, NavRail } from './components';

export const MainMenu: React.FC = () => {
  const { navigate, openTour } = useGameStore();
  const prog = useProgressionStore();

  const canFreeSpin = prog.canClaimFreeSpin();
  const activeClub = prog.getActiveClub();
  const nineBallUnlocked = prog.isNineBallTourUnlocked();

  const eightCount = prog.getTourCompletedCount('eightBall');
  const eightStars = prog.getTourTotalStars('eightBall');
  const nineCount = prog.getTourCompletedCount('nineBall');
  const nineStars = prog.getTourTotalStars('nineBall');

  const quickDestinations: Array<{
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    highlight?: boolean;
    onClick: () => void;
  }> = [
    {
      label: 'Tournaments',
      icon: Crown,
      highlight: prog.tournaments.activeBracket?.status === 'active',
      onClick: () => navigate('tournaments'),
    },
    {
      label: 'Champs',
      icon: Trophy,
      onClick: () => navigate('championships'),
    },
    {
      label: 'Challenges',
      icon: Target,
      onClick: () => navigate('challenges'),
    },
    {
      label: 'Events',
      icon: Calendar,
      onClick: () => navigate('events'),
    },
    {
      label: activeClub ? `[${activeClub.tag}] Club` : 'Clubs',
      icon: Users,
      onClick: () => navigate('clubs'),
    },
    {
      label: 'Lucky Spin',
      icon: Disc,
      highlight: canFreeSpin || prog.inventory.spinTokens > 0,
      onClick: () => navigate('lucky_spin'),
    },
    {
      label: 'Inventory',
      icon: Backpack,
      onClick: () => navigate('inventory'),
    },
    {
      label: 'Shop',
      icon: ShoppingBag,
      onClick: () => navigate('shop'),
    },
  ];

  return (
    <div className="h-dvh w-dvw bg-[#F2F2F4] flex safe-area-landscape gap-2.5 sm:gap-3 overflow-hidden">
      <NavRail activeTab="home" />

      {/* Main 2-column landscape grid */}
      <div className="flex-1 min-w-0 h-full grid grid-cols-12 gap-2.5 sm:gap-3 overflow-hidden">
        {/* Left Column: Tours Hero + 8 Unique Mode Tiles */}
        <div className="col-span-12 h-full min-h-0 flex flex-col gap-2.5 overflow-hidden">
          <Card
            padding="sm"
            className="flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-hidden sm:p-4"
          >
            <div className="flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h1 className="text-[clamp(16px,2.2dvw,19px)] font-semibold text-[#111111] leading-none">
                  Royal Oak Pool
                </h1>
                <p className="text-[12px] text-[#8A8A8E] mt-1 leading-none truncate">
                  100 stages per tour · Pro rules & exclusive tables
                </p>
              </div>
              <Chip variant="neutral" className="font-num shrink-0">
                {eightCount + nineCount}/200
              </Chip>
            </div>

            <div className="flex-1 min-h-0 grid grid-cols-2 gap-2.5">
              {/* 8-Ball Tour Tile */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  openTour('eightBall');
                }}
                className="press-feedback h-full min-h-[84px] rounded-[18px] bg-[#111111] text-white p-3 sm:p-3.5 text-left flex flex-col justify-between cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <span className="px-2.5 py-1 rounded-full bg-[#F05A1A] text-white text-[11px] font-semibold whitespace-nowrap">
                    8-Ball Tour
                  </span>
                  <span className="text-[12px] font-semibold font-num text-white/80 inline-flex items-center gap-1 shrink-0">
                    <Star className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]" strokeWidth={1.75} />
                    {eightStars}/300
                  </span>
                </div>

                <div className="space-y-0.5">
                  <div className="text-[clamp(20px,3dvw,24px)] font-bold font-num leading-none tracking-[-0.02em]">
                    {eightCount}
                    <span className="text-[13px] text-[#9A9A9A] font-medium">/100</span>
                  </div>
                  <div className="text-[12px] text-[#9A9A9A] truncate">
                    Solids & stripes · 10 halls
                  </div>
                </div>
              </button>

              {/* 9-Ball Tour Tile */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiTap();
                  openTour('nineBall');
                }}
                className={`press-feedback h-full min-h-[84px] rounded-[18px] p-3 sm:p-3.5 text-left flex flex-col justify-between cursor-pointer border ${
                  nineBallUnlocked
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-[#F4F4F6] text-[#111111] border-[#ECECEE]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                      nineBallUnlocked
                        ? 'bg-[#F05A1A] text-white'
                        : 'bg-white text-[#8A8A8E] border border-[#ECECEE]'
                    }`}
                  >
                    {!nineBallUnlocked && <Lock className="w-3 h-3" strokeWidth={2} />}
                    9-Ball Tour
                  </span>
                  <span
                    className={`text-[12px] font-semibold font-num inline-flex items-center gap-1 shrink-0 ${
                      nineBallUnlocked ? 'text-white/80' : 'text-[#8A8A8E]'
                    }`}
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        nineBallUnlocked
                          ? 'text-[#F05A1A] fill-[#F05A1A]'
                          : 'text-[#B5B5BA]'
                      }`}
                      strokeWidth={1.75}
                    />
                    {nineStars}/300
                  </span>
                </div>

                <div className="space-y-0.5">
                  {nineBallUnlocked ? (
                    <>
                      <div className="text-[clamp(20px,3dvw,24px)] font-bold font-num leading-none tracking-[-0.02em]">
                        {nineCount}
                        <span className="text-[13px] text-[#9A9A9A] font-medium">/100</span>
                      </div>
                      <div className="text-[12px] text-[#9A9A9A] truncate">
                        Lowest ball first · 10 clubs
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-[14px] font-semibold text-[#111111] leading-snug">
                        Locked
                      </div>
                      <div className="text-[12px] text-[#F05A1A] font-medium truncate">
                        Clear 8-Ball W1 boss
                      </div>
                    </>
                  )}
                </div>
              </button>
            </div>
          </Card>

          {/* 8 Unique Destinations (4x2 grid with >=8px gaps and >=44px height) */}
          <div className="grid grid-cols-4 gap-2 shrink-0">
            {quickDestinations.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.label}
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap();
                    tile.onClick();
                  }}
                  className={`press-feedback rounded-[14px] min-h-[46px] px-2 py-1.5 flex flex-col items-center justify-center gap-0.5 shadow-soft cursor-pointer border ${
                    tile.highlight
                      ? 'bg-[#FFF1EA] border-[#F05A1A]/40'
                      : 'bg-white border-[#ECECEE]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${
                      tile.highlight ? 'text-[#F05A1A]' : 'text-[#111111]'
                    }`}
                    strokeWidth={1.85}
                  />
                  <span
                    className={`text-[11px] sm:text-[12px] font-medium whitespace-nowrap truncate max-w-full leading-tight ${
                      tile.highlight ? 'text-[#F05A1A] font-semibold' : 'text-[#111111]'
                    }`}
                  >
                    {tile.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
