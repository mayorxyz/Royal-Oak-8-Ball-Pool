import React from 'react';
import { Award, Sparkles, Trophy } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getTournamentById } from '../modes/tournaments';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { formatDollar, formatNumber } from '../utils/format';
import { Button, CurrencyIcon } from './components';
import { TournamentTrophySvg } from './components/TournamentTrophySvg';

export const TournamentTrophyScreen: React.FC = () => {
  const { resultSummary, navigate } = useGameStore();
  const coins = useProgressionStore((s) => s.coins);

  const tourn = resultSummary?.tournamentId
    ? getTournamentById(resultSummary.tournamentId)
    : undefined;

  if (!resultSummary || !tourn) {
    return null;
  }

  return (
    <div
      className="pool-cinematic-screen h-dvh w-dvw flex items-center justify-center safe-area-landscape overflow-hidden relative text-white"
      style={{ background: tourn.theme.arenaBackground }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background: `radial-gradient(circle at 50% 40%, ${tourn.theme.trophyPalette.glow} 0%, transparent 62%)`,
        }}
      />

      <div className="relative z-10 max-w-2xl w-full rounded-[22px] bg-[#111111]/80 backdrop-blur-md border border-white/15 p-3 sm:p-5 shadow-card animate-card-enter grid grid-cols-2 gap-3 sm:gap-5 items-center overflow-hidden">
        {/* Left: Trophy Showcase */}
        <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/12 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-white/90 max-w-full">
            <Sparkles className="w-3 h-3 text-[#F05A1A] shrink-0" strokeWidth={2} />
            <span className="truncate">{tourn.theme.city} · Champion</span>
          </div>

          <TournamentTrophySvg
            motif={tourn.theme.trophyPalette.motif}
            primary={tourn.theme.trophyPalette.primary}
            secondary={tourn.theme.trophyPalette.secondary}
            size={76}
            className="h-xs:w-[58px] h-xs:h-[58px]"
          />

          <h1 className="text-[clamp(16px,2.8dvw,24px)] font-bold tracking-tight leading-tight truncate max-w-full">
            {tourn.theme.trophyName}
          </h1>
          <p className="text-[11px] sm:text-[12px] text-white/80 truncate max-w-full">
            {tourn.name} · {tourn.playerCount}-Player Draw
          </p>
        </div>

        {/* Right: Prize & Actions */}
        <div className="flex flex-col gap-2 sm:gap-2.5 min-w-0">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-[14px] bg-white/10 border border-white/10 p-2 text-center">
              <div className="text-[10px] sm:text-[11px] text-white/70">Champion Prize</div>
              <div className="text-[clamp(15px,2.2dvw,20px)] font-bold font-num text-[#22C55E] inline-flex items-center justify-center gap-0.5 mt-0.5">
                +<CurrencyIcon tone="bright" className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                {formatNumber(resultSummary.prizeCoins)}
              </div>
            </div>

            <div className="rounded-[14px] bg-white/10 border border-white/10 p-2 text-center">
              <div className="text-[10px] sm:text-[11px] text-white/70">New Bankroll</div>
              <div className="text-[clamp(15px,2.2dvw,20px)] font-bold font-num text-white mt-0.5">
                {formatDollar(coins)}
              </div>
            </div>
          </div>

          {resultSummary.unlockedNextTournamentName && (
            <div className="rounded-[12px] bg-[#F05A1A]/20 border border-[#F05A1A]/50 px-3 py-1.5 text-[11px] font-semibold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-[#F05A1A] shrink-0" strokeWidth={2} />
              <span className="truncate">
                Unlocked: {resultSummary.unlockedNextTournamentName}!
              </span>
            </div>
          )}

          <div className="flex flex-col gap-2 pt-0.5">
            <Button
              variant="primary"
              icon={<Trophy className="w-4 h-4" strokeWidth={2} />}
              onClick={() => {
                soundEngine.playUiTap();
                navigate('tournaments');
              }}
              className="w-full min-h-[44px]"
            >
              View Bracket &amp; Trophies
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                soundEngine.playUiTap();
                navigate('results');
              }}
              className="w-full min-h-[44px] bg-white/15 text-white border border-white/20 hover:bg-white/25"
            >
              Match Summary
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
