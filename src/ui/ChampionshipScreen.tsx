import React from 'react';
import { Coins, Lock, Play, Star, Trophy } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  computeChampionshipDifficulty,
  getChampionships,
} from '../modes/championships';
import { useGameStore } from '../store/useGameStore';
import { useProgressionStore } from '../store/useProgressionStore';
import { Button, Card, Chip, NavRail, TopBar } from './components';
import { TablePreviewCanvas } from './shop/ShopPreviewCanvas';

export const ChampionshipScreen: React.FC = () => {
  const { navigate, startChampionship } = useGameStore();
  const prog = useProgressionStore();
  const championships = getChampionships();

  const unlockedCount = championships.filter(
    (c) => prog.getChampionshipRecord(c.id).unlocked
  ).length;
  const totalStars = championships.reduce(
    (acc, c) => acc + prog.getChampionshipRecord(c.id).stars,
    0
  );

  return (
    <div className="h-dvh w-screen bg-[#F2F2F4] flex safe-area-landscape gap-2 overflow-hidden">
      <NavRail activeTab="play" />

      <div className="flex-1 min-w-0 h-full flex flex-col gap-2 overflow-hidden">
        <TopBar
          title="Championships"
          leftMode="back"
          onLeftClick={() => {
            soundEngine.playUiTap();
            navigate('menu');
          }}
          rightContent={
            <div className="flex items-center gap-2">
              <Chip
                variant="neutral"
                className="py-1.5 px-2.5 rounded-full bg-white border border-[#ECECEE]"
              >
                <Trophy className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[12px]">
                  {unlockedCount}/{championships.length}
                </span>
              </Chip>
              <Chip
                variant="neutral"
                className="py-1.5 px-2.5 rounded-full bg-white border border-[#ECECEE]"
              >
                <Star className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[12px]">{totalStars}</span>
              </Chip>
              <Chip
                variant="neutral"
                className="py-1.5 px-2.5 rounded-full bg-white border border-[#ECECEE]"
              >
                <Coins className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
                <span className="font-num font-semibold text-[12px]">{prog.coins}</span>
              </Chip>
            </div>
          }
        />

        <div className="flex-1 min-h-0 overflow-y-auto custom-scroll pr-1">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 pb-2">
            {championships.map((champ) => {
              const rec = prog.getChampionshipRecord(champ.id);
              const lockReason = prog.getChampionshipUnlockReason(champ.id);
              const unlocked = rec.unlocked;
              const target = champ.starsToUnlockNext;
              const pct = Math.max(0, Math.min(100, Math.round((rec.stars / target) * 100)));
              const maxed = rec.stars >= target;
              const diff = computeChampionshipDifficulty(champ.index, rec.matchesPlayed);
              const diffPct = Math.round(diff * 100);

              return (
                <Card
                  key={champ.id}
                  padding="sm"
                  className={`flex flex-col justify-between gap-2 transition-opacity ${
                    unlocked ? '' : 'opacity-80'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="relative">
                      <TablePreviewCanvas table={champ.tableSkin} compact />
                      <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#111111]/85 text-white text-[12px] font-semibold font-num">
                        #{champ.index} · {champ.gameType === 'nineBall' ? '9-Ball' : '8-Ball'}
                      </div>
                      {!unlocked && (
                        <div className="absolute inset-0 rounded-[12px] bg-[#111111]/45 flex items-center justify-center">
                          <div className="w-8 h-8 rounded-full bg-white text-[#111111] flex items-center justify-center shadow-soft">
                            <Lock className="w-4 h-4" strokeWidth={2} />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <div className="min-w-0">
                        <h3 className="text-[14px] font-semibold text-[#111111] truncate leading-tight">
                          {champ.name}
                        </h3>
                        <p className="text-[12px] text-[#8A8A8E] truncate mt-0.5">
                          {champ.tableSkin.name} · AI {diffPct}% · {rec.wins}/{rec.matchesPlayed} W
                        </p>
                      </div>
                      <Chip variant={maxed ? 'accent' : 'neutral'}>
                        {maxed ? 'Cleared' : champ.tableSkin.rarity}
                      </Chip>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="text-[#8A8A8E]">Unlock progress</span>
                        <span className="font-num font-semibold text-[#111111] inline-flex items-center gap-1">
                          <Star
                            className="w-3.5 h-3.5 text-[#F05A1A] fill-[#F05A1A]"
                            strokeWidth={1.75}
                          />
                          {rec.stars}/{target}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#F4F4F6] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#F05A1A] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {unlocked ? (
                    <Button
                      variant="primary"
                      fullWidth
                      icon={<Play className="w-3.5 h-3.5" strokeWidth={2} />}
                      onClick={() => {
                        soundEngine.playUiTap();
                        startChampionship(champ.id);
                      }}
                      className="min-h-[44px] text-[13px]"
                    >
                      {maxed ? 'Play (Coins only)' : 'Play match'}
                    </Button>
                  ) : (
                    <div className="min-h-[44px] rounded-full bg-[#F4F4F6] border border-[#ECECEE] px-3 flex items-center justify-center gap-1.5 text-[12px] font-medium text-[#8A8A8E]">
                      <Lock className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                      <span className="truncate">{lockReason ?? 'Locked'}</span>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
