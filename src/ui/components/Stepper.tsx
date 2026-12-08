import React from 'react';

export type StepStatus = 'done' | 'active' | 'pending';

interface StepperProps {
  steps: { label: string; status: StepStatus }[];
}

export const Stepper: React.FC<StepperProps> = ({ steps }) => {
  return (
    <div className="flex items-center w-full gap-1.5">
      {steps.map((step, idx) => {
        const isLast = idx === steps.length - 1;
        return (
          <React.Fragment key={`${step.label}-${idx}`}>
            <div className="flex items-center gap-1.5 shrink-0">
              <div
                className={`w-3 h-3 rounded-full shrink-0 ${
                  step.status === 'done'
                    ? 'bg-[#111111]'
                    : step.status === 'active'
                    ? 'bg-[#FFF1EA] border-2 border-[#F05A1A]'
                    : 'bg-[#D9D9DD]'
                }`}
              />
              <span
                className={`text-[12px] whitespace-nowrap ${
                  step.status === 'done'
                    ? 'text-[#111111] font-medium'
                    : step.status === 'active'
                    ? 'text-[#F05A1A] font-medium'
                    : 'text-[#8A8A8E]'
                }`}
              >
                {step.label}
              </span>
            </div>
            {!isLast && (
              <div
                className={`flex-1 h-[1.5px] min-w-[12px] ${
                  step.status === 'done' ? 'bg-[#111111]' : 'bg-[#ECECEE]'
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
