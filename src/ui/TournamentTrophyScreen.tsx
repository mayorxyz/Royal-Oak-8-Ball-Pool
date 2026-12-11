import React from 'react';
import { Award, Coins, Sparkles, Trophy } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getTournamentById } from '../modes/tournaments';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Button } from './components';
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
      className="pool-cinematic-screen h-dvh w-dvw flex items-center justify-center safe-area-landscape p-3 sm:p-4 overflow-hidden relative text-white"
      style={{ background: tourn.theme.arenaBackground }}
    >
      {/* Subtle luxury radial spotlight */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background: `radial-gradient(circle at 50% 40%, ${tourn.theme.trophyPalette.glow} 0%, transparent 62%)`,
        }}
      />

      <div className="relative z-10 max-w-xl w-full max-h-[calc(100dvh-20px)] overflow-y-auto custom-scroll rounded-[24px] bg-[#111111]/75 backdrop-blur-md border border-white/15 p-[clamp(14px,3dvh,24px)] h-short:p-3 text-center space-y-[clamp(8px,2dvh,14px)] h-short:space-y-1.5 shadow-card animate-card-enter">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 text-[12px] font-semibold uppercase tracking-wider text-white/90">
          <Sparkles className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={2} />
          {tourn.theme.city} · Tournament Champion
        </div>

        <div className="flex justify-center">
          <TournamentTrophySvg
            motif={tourn.theme.trophyPalette.motif}
            primary={tourn.theme.trophyPalette.primary}
            secondary={tourn.theme.trophyPalette.secondary}
            size={92}
            className="h-short:w-[64px] h-short:h-[64px]"
          />
        </div>

        <div className="space-y-1">
          <h1 className="text-[clamp(20px,3.2dvw,26px)] font-bold tracking-tight leading-tight">
            {tourn.theme.trophyName}
          </h1>
          <p className="text-[13px] text-white/80">
            {tourn.name} · {tourn.playerCount}-Player Draw Winner
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 h-short:gap-2 max-w-md mx-auto">
          <div className="rounded-[14px] bg-white/10 border border-white/10 p-2.5 h-short:p-2">
            <div className="text-[12px] text-white/70">Champion Prize</div>
            <div className="text-[clamp(18px,2.5dvw,22px)] font-bold font-num text-[#FACC15] inline-flex items-center gap-1 mt-0.5">
              <Coins className="w-4 h-4" strokeWidth={1.85} />
              +{resultSummary.prizeCoins.toLocaleString()}
            </div>
          </div>

          <div className="rounded-[14px] bg-white/10 border border-white/10 p-2.5 h-short:p-2">
            <div className="text-[12px] text-white/70">New Bankroll</div>
            <div className="text-[clamp(18px,2.5dvw,22px)] font-bold font-num text-white mt-0.5">
              {coins.toLocaleString()}
            </div>
          </div>
        </div>

        {resultSummary.unlockedNextTournamentName && (
          <div className="rounded-[14px] bg-[#F05A1A]/20 border border-[#F05A1A]/50 px-3.5 py-2 h-short:px-3 h-short:py-1.5 text-[12px] font-semibold text-white inline-flex items-center gap-2">
            <Award className="w-4 h-4 text-[#F05A1A] shrink-0" strokeWidth={2} />
            Unlocked Next Stop: {resultSummary.unlockedNextTournamentName}!
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 h-short:gap-2 pt-1 h-short:pt-0.5">
          <Button
            variant="secondary"
            onClick={() => {
              soundEngine.playUiTap();
              navigate('results');
            }}
            className="w-full sm:w-auto min-h-[44px] bg-white/15 text-white border border-white/20 hover:bg-white/25"
          >
            Match Summary
          </Button>
          <Button
            variant="primary"
            icon={<Trophy className="w-4 h-4" strokeWidth={2} />}
            onClick={() => {
              soundEngine.playUiTap();
              navigate('tournaments');
            }}
            className="w-full sm:w-auto min-h-[44px]"
          >
            View Bracket & Trophies
          </Button>
        </div>
      </div>
    </div>
  );
};
