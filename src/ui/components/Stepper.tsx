import React from 'react';

export type StepStatus = 'done' | 'active' | 'pending';

interface StepperProps {
  steps: { label: string; status: StepStatus }[];
  dark?: boolean;
}

export const Stepper: React.FC<StepperProps> = ({ steps, dark = false }) => {
  return (
    <div className="flex items-center w-full gap-1.5 min-w-0">
      {steps.map((step, idx) => {
        const isLast = idx === steps.length - 1;
        return (
          <React.Fragment key={`${step.label}-${idx}`}>
            <div className="flex items-center gap-1 min-w-0 shrink">
              <div
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  step.status === 'done'
                    ? dark
                      ? 'bg-white'
                      : 'bg-[#111111]'
                    : step.status === 'active'
                    ? 'bg-[#FFF1EA] border-2 border-[#F05A1A]'
                    : dark
                    ? 'bg-white/25'
                    : 'bg-[#D9D9DD]'
                }`}
              />
              <span
                className={`text-[11px] sm:text-[12px] truncate ${
                  step.status === 'done'
                    ? dark
                      ? 'text-white font-medium'
                      : 'text-[#111111] font-medium'
                    : step.status === 'active'
                    ? 'text-[#F05A1A] font-semibold'
                    : dark
                    ? 'text-white/55'
                    : 'text-[#8A8A8E]'
                }`}
              >
                {step.label}
              </span>
            </div>
            {!isLast && (
              <div
                className={`flex-1 h-[1.5px] min-w-[8px] ${
                  step.status === 'done'
                    ? dark
                      ? 'bg-white/70'
                      : 'bg-[#111111]'
                    : dark
                    ? 'bg-white/15'
                    : 'bg-[#ECECEE]'
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
