import React, { useMemo, useState } from 'react';
import { Disc, Gift, Plus, Settings, ShoppingBag } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { BALL_SET_SKINS, CUE_SKINS, TABLE_SKINS } from '../../data/skins';
import { dailyLoginReward } from '../../economy/formulas';
import { useGameStore } from '../../store/useGameStore';
import { useProgressionStore } from '../../store/useProgressionStore';
import { LobbyBadge } from './LobbyPrimitives';

const PlayerAvatarCrest: React.FC = () => (
  <svg viewBox="0 0 40 40" className="w-8 h-8 rounded-[8px] shrink-0" aria-hidden="true">
    <defs>
      <linearGradient id="avatarSky" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#264778" />
        <stop offset="100%" stopColor="#0E1D36" />
      </linearGradient>
    </defs>
    <rect width="40" height="40" rx="8" fill="url(#avatarSky)" />
    {/* Stylized player cueist badge */}
    <circle cx="20" cy="15.5" r="7" fill="#E6EEF8" />
    <path d="M9 36 C9 27.5 14 24.5 20 24.5 C26 24.5 31 27.5 31 36 Z" fill="#FFC21A" />
    {/* Diagonal cue accent */}
    <line x1="7" y1="33" x2="33" y2="9" stroke="#35C51B" strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
  </svg>
);

const CueIconSvg: React.FC = () => (
  <svg viewBox="0 0 28 24" className="w-5 h-5 shrink-0" aria-hidden="true">
    <line x1="4" y1="20" x2="24" y2="4" stroke="#E8C794" strokeWidth="3.2" strokeLinecap="round" />
    <line x1="4" y1="20" x2="12" y2="13.6" stroke="#2B190E" strokeWidth="3.2" strokeLinecap="round" />
    <line x1="21.5" y1="6" x2="24" y2="4" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" />
  </svg>
);

const CoinStackSvg: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
    <defs>
      <radialGradient id="coinGoldTop" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#FFF08A" />
        <stop offset="55%" stopColor="#FFC21A" />
        <stop offset="100%" stopColor="#C47C08" />
      </radialGradient>
    </defs>
    <circle cx="12" cy="12" r="10" fill="url(#coinGoldTop)" stroke="#7A4904" strokeWidth="1.4" />
    <circle cx="12" cy="12" r="6.8" fill="none" stroke="#FFF2A6" strokeWidth="1.2" opacity="0.85" />
    <text
      x="12"
      y="15.5"
      textAnchor="middle"
      fill="#6B3D00"
      fontSize="10"
      fontWeight="900"
      fontFamily="Nunito, sans-serif"
    >
      $
    </text>
  </svg>
);

export const LobbyTopBar: React.FC = () => {
  const navigate = useGameStore((s) => s.navigate);
  const prog = useProgressionStore();
  const [dailyToast, setDailyToast] = useState<string | null>(null);

  const eightStars = prog.getTourTotalStars('eightBall');
  const nineStars = prog.getTourTotalStars('nineBall');

  // Derive level strictly from actual accumulated player stats & progress
  const { level, xpIntoLevel, xpPerLevel } = useMemo(() => {
    const totalXp =
      prog.stats.wins * 40 +
      (eightStars + nineStars) * 15 +
      prog.stats.ballsPocketed * 2 +
      prog.challengeProgress.completedCount * 25 +
      prog.tournaments.trophies.length * 100;
    const perLevel = 200;
    const lvl = 1 + Math.floor(totalXp / perLevel);
    return {
      level: lvl,
      xpIntoLevel: totalXp % perLevel,
      xpPerLevel: perLevel,
    };
  }, [
    prog.stats.wins,
    prog.stats.ballsPocketed,
    prog.challengeProgress.completedCount,
    prog.tournaments.trophies.length,
    eightStars,
    nineStars,
  ]);

  const ownedSkinsCount =
    prog.ownedCueIds.length + prog.ownedTableIds.length + prog.ownedBallSetIds.length;
  const totalSkinsCount = CUE_SKINS.length + TABLE_SKINS.length + BALL_SET_SKINS.length;

  const canClaimDaily = prog.canClaimDaily();
  const canFreeSpin = prog.canClaimFreeSpin();
  const spinBadgeCount = prog.inventory.spinTokens > 0 ? prog.inventory.spinTokens : canFreeSpin ? '!' : 0;
  const hasCrateWaiting = prog.inventory.mysteryCrates > 0;

  const xpPct = Math.max(8, Math.round((xpIntoLevel / xpPerLevel) * 100));
  const skinsPct = Math.max(8, Math.round((ownedSkinsCount / Math.max(1, totalSkinsCount)) * 100));

  const handleDailyClick = () => {
    soundEngine.playUiTap();
    if (!canClaimDaily) {
      setDailyToast(`${prog.dailyStreak}d streak · claimed today`);
      window.setTimeout(() => setDailyToast(null), 1800);
      return;
    }
    const res = prog.claimDailyBonus();
    if (res) {
      soundEngine.playWin();
      setDailyToast(`+${res.coins} coins claimed!`);
      window.setTimeout(() => setDailyToast(null), 2200);
    }
  };

  return (
    <header
      className="relative z-20 w-full h-12 bg-[#172033] border-b-2 border-[#2A3B5E] shadow-[0_4px_14px_rgba(0,0,0,0.48)] flex items-center justify-between gap-1.5 sm:gap-2.5 shrink-0"
      style={{
        paddingLeft: 'max(8px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(8px, env(safe-area-inset-right, 0px))',
      }}
    >
      {/* Left: Avatar + Name + Level Bar, followed by Cues/Skins */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0">
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiTap();
            navigate('stats');
          }}
          aria-label="Open Profile & Stats"
          className="lobby-press min-h-[44px] flex items-center gap-1.5 px-1.5 py-1 rounded-[10px] hover:bg-white/5 cursor-pointer shrink-0"
        >
          <div className="relative p-[1.5px] rounded-[9px] bg-gradient-to-b from-[#6984B8] to-[#27385B] shadow">
            <PlayerAvatarCrest />
          </div>
          <div className="flex flex-col items-start min-w-[66px] sm:min-w-[82px]">
            <div className="flex items-center gap-1 leading-none">
              <span className="text-[12px] font-extrabold text-white lobby-text-shadow">You</span>
              <span className="text-[11px] font-extrabold text-[#FFC21A] font-num leading-none">
                Lv.{level}
              </span>
            </div>
            <div className="relative w-full h-3.5 mt-1 rounded-full bg-[#0B1220] border border-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-b from-[#FFD74D] to-[#E59E00]"
                style={{ width: `${xpPct}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold font-num text-white lobby-text-shadow leading-none">
                {xpIntoLevel}/{xpPerLevel}
              </span>
            </div>
          </div>
        </button>

        {/* Cues & Skins shortcut */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiTap();
            navigate('inventory');
          }}
          aria-label="Open Cues & Skins Inventory"
          className="lobby-press relative min-h-[44px] flex items-center gap-1.5 px-2 py-1 rounded-[10px] bg-[#1E2B45]/90 border border-[#344A75] hover:border-[#4D6BA6] cursor-pointer shrink-0"
        >
          <CueIconSvg />
          <div className="flex flex-col items-start min-w-[48px] sm:min-w-[66px]">
            <span className="text-[11px] font-extrabold text-white leading-none lobby-text-shadow">
              Skins
            </span>
            <div className="relative w-full h-3.5 mt-1 rounded-full bg-[#0B1220] border border-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-b from-[#44D830] to-[#219911]"
                style={{ width: `${skinsPct}%` }}
              />
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold font-num text-white lobby-text-shadow leading-none">
                {ownedSkinsCount}/{totalSkinsCount}
              </span>
            </div>
          </div>
          {hasCrateWaiting && (
            <LobbyBadge count={prog.inventory.mysteryCrates} className="absolute -top-0.5 -right-0.5" />
          )}
        </button>
      </div>

      {/* Middle/Right existing feature controls */}
      <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
        {/* Daily Gift */}
        <button
          type="button"
          onClick={handleDailyClick}
          title={
            canClaimDaily
              ? `Claim Daily Bonus (+${dailyLoginReward(prog.dailyStreak + 1)} coins)`
              : `${prog.dailyStreak}d Streak (Claimed today)`
          }
          className={`lobby-press relative min-w-[44px] min-h-[44px] px-2 sm:px-2.5 rounded-[10px] border flex items-center justify-center gap-1 cursor-pointer shrink-0 ${
            canClaimDaily
              ? 'bg-gradient-to-b from-[#FFD23F] to-[#D99000] border-[#FFE98E] text-[#2B1700]'
              : 'bg-[#1E2B45]/80 border-[#304368] text-white/85'
          }`}
        >
          <Gift
            className={`w-4 h-4 shrink-0 ${canClaimDaily ? 'text-[#2B1700]' : 'text-[#FFC21A]'}`}
            strokeWidth={2.2}
          />
          <span
            className={`text-[12px] font-extrabold leading-none hidden min-[680px]:inline ${
              canClaimDaily ? 'text-[#2B1700]' : 'text-white lobby-text-shadow'
            }`}
          >
            {canClaimDaily ? 'Gift' : `${prog.dailyStreak}d`}
          </span>
          {canClaimDaily && <LobbyBadge count="!" className="absolute -top-0.5 -right-0.5" />}
        </button>

        {/* Lucky Spin */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiTap();
            navigate('lucky_spin');
          }}
          aria-label="Open Lucky Spin"
          className="lobby-press relative min-w-[44px] min-h-[44px] px-2 sm:px-2.5 rounded-[10px] bg-[#1E2B45]/90 border border-[#344A75] hover:border-[#4D6BA6] flex items-center justify-center gap-1 text-white cursor-pointer shrink-0"
        >
          <Disc className="w-4 h-4 text-[#FFC21A] shrink-0" strokeWidth={2.2} />
          <span className="text-[12px] font-extrabold leading-none lobby-text-shadow hidden min-[680px]:inline">
            Spin
          </span>
          {spinBadgeCount !== 0 && (
            <LobbyBadge count={spinBadgeCount} className="absolute -top-0.5 -right-0.5" />
          )}
        </button>

        {/* Shop */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiTap();
            navigate('shop');
          }}
          aria-label="Open Pro Shop"
          className="lobby-press min-w-[44px] min-h-[44px] px-2 sm:px-2.5 rounded-[10px] bg-[#1E2B45]/90 border border-[#344A75] hover:border-[#4D6BA6] flex items-center justify-center gap-1 text-white cursor-pointer shrink-0"
        >
          <ShoppingBag className="w-4 h-4 text-[#4FE634] shrink-0" strokeWidth={2.2} />
          <span className="text-[12px] font-extrabold leading-none lobby-text-shadow hidden min-[680px]:inline">
            Shop
          </span>
        </button>

        {/* Settings */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playUiTap();
            navigate('settings');
          }}
          aria-label="Open Settings"
          className="lobby-press w-11 min-h-[44px] rounded-[10px] bg-[#1E2B45]/90 border border-[#344A75] hover:border-[#4D6BA6] flex items-center justify-center text-white/90 cursor-pointer shrink-0"
        >
          <Settings className="w-4 h-4" strokeWidth={2.1} />
        </button>

        {/* Coin Balance on the right */}
        <div className="min-h-[44px] flex items-center rounded-[10px] bg-[#0C1322] border border-[#2F4369] overflow-hidden shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              navigate('wallet');
            }}
            aria-label="Open Wallet History"
            className="lobby-press h-11 px-2 sm:px-2.5 flex items-center gap-1.5 cursor-pointer"
          >
            <CoinStackSvg />
            <span className="text-[13px] font-black font-num text-[#FFC21A] lobby-text-shadow leading-none">
              {prog.coins.toLocaleString()}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiTap();
              navigate('shop');
            }}
            aria-label="Go to Shop"
            className="lobby-press w-8 h-11 bg-gradient-to-b from-[#45D92B] to-[#239C10] border-l border-[#6BF055]/60 flex items-center justify-center text-white cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
          </button>
        </div>
      </div>

      {dailyToast && (
        <div className="pointer-events-none absolute top-[54px] right-3 z-30 px-3 py-1.5 rounded-[10px] bg-[#172033] border-2 border-[#FFC21A] text-[#FFC21A] text-[12px] font-extrabold shadow-lg animate-card-enter">
          {dailyToast}
        </div>
      )}
    </header>
  );
};
