import React from 'react';
import { CueSkin } from '../../data/skins';

interface CueComparisonBarsProps {
  cue: CueSkin;
  equippedCue: CueSkin;
  compact?: boolean;
}

interface StatSpec {
  label: string;
  value: number;
  equippedValue: number;
  max: number;
}

export const CueComparisonBars: React.FC<CueComparisonBarsProps> = ({ cue, equippedCue, compact }) => {
  const isSame = cue.id === equippedCue.id;
  const stats: StatSpec[] = [
    { label: 'Aim accuracy', value: cue.aimLength, equippedValue: equippedCue.aimLength, max: 1.7 },
    { label: 'Power', value: cue.power, equippedValue: equippedCue.power, max: 1.25 },
    { label: 'Spin', value: cue.spin, equippedValue: equippedCue.spin, max: 1.45 },
  ];

  return (
    <div className={compact ? 'space-y-1' : 'space-y-2'}>
      {stats.map((s) => {
        const pct = Math.min(100, Math.max(10, (s.value / s.max) * 100));
        const eqPct = Math.min(100, Math.max(10, (s.equippedValue / s.max) * 100));
        const deltaPct = Math.round((s.value - s.equippedValue) * 100);

        return (
          <div
            key={s.label}
            className={`flex items-center ${compact ? 'gap-1.5 text-[10px] sm:text-[11px]' : 'gap-2.5 text-[12px]'}`}
          >
            <span className={`${compact ? 'w-14' : 'w-18'} text-[#8A8A8E] dark:text-[#9CA3AF] shrink-0`}>{s.label}</span>

            <div className={`relative flex-1 ${compact ? 'h-1.5' : 'h-2'} rounded-full bg-[#F4F4F6] dark:bg-white/10 overflow-hidden`}>
              {!isSame && (
                <div
                  className="absolute inset-y-0 left-0 bg-[#D9D9DD] dark:bg-white/25 rounded-full"
                  style={{ width: `${eqPct}%` }}
                />
              )}
              <div
                className="relative h-full bg-[#F05A1A] rounded-full transition-all duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div
              className={`${compact ? 'w-14 gap-1' : 'w-20 gap-1.5'} text-right font-num flex items-center justify-end shrink-0`}
            >
              <span className="font-semibold text-[#111111] dark:text-[#F3F4F6]">
                {Math.round(s.value * 100)}%
              </span>
              {!isSame && deltaPct !== 0 && (
                <span
                  className={`${compact ? 'text-[10px] sm:text-[11px]' : 'text-[12px]'} font-semibold ${
                    deltaPct > 0 ? 'text-[#F05A1A]' : 'text-[#8A8A8E] dark:text-[#9CA3AF]'
                  }`}
                >
                  {deltaPct > 0 ? `+${deltaPct}` : deltaPct}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
