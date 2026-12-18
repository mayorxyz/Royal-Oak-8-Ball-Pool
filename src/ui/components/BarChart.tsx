import React from 'react';

export interface PairedBarDatum {
  label: string;
  baseline: number;
  highlight: number;
}

interface BarChartProps {
  data: PairedBarDatum[];
  baselineLabel: string;
  highlightLabel: string;
}

export const BarChart: React.FC<BarChartProps> = ({
  data,
  baselineLabel,
  highlightLabel,
}) => {
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.baseline, d.highlight])
  );

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center justify-end gap-4 mb-2 text-[12px] text-[#8A8A8E] dark:text-[#9CA3AF] shrink-0">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-[3px] bg-[#D9D9DD] dark:bg-white/25" />
          {baselineLabel}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-[3px] bg-[#F05A1A]" />
          {highlightLabel}
        </span>
      </div>

      <div className="flex-1 min-h-[104px] h-compact:min-h-[84px] flex items-end justify-between gap-2 pt-1">
        {data.map((d) => {
          const baseH = Math.max(10, Math.round((d.baseline / maxVal) * 100));
          const highH = Math.max(10, Math.round((d.highlight / maxVal) * 100));
          return (
            <div key={d.label} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
              <div className="flex items-end gap-1 flex-1 w-full justify-center">
                <div
                  className="w-3 rounded-t-[4px] bg-[#D9D9DD] dark:bg-white/25 transition-all duration-200"
                  style={{ height: `${baseH}%` }}
                />
                <div
                  className="w-3 rounded-t-[4px] bg-[#F05A1A] transition-all duration-200"
                  style={{ height: `${highH}%` }}
                />
              </div>
              <span className="text-[12px] text-[#8A8A8E] dark:text-[#9CA3AF] shrink-0">{d.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
