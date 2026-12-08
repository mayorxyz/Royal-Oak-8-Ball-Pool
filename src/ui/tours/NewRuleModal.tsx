import React from 'react';
import { CheckCircle2, Clock, Play, ShieldAlert } from 'lucide-react';
import { RuleSet, TourId } from '../../modes/types';
import { Button, Chip } from '../components';

interface NewRuleModalProps {
  open: boolean;
  tourId: TourId;
  ruleSet: RuleSet;
  shotTimeSec: number;
  onDismissAndPlay: () => void;
  onCancel: () => void;
}

export const NewRuleModal: React.FC<NewRuleModalProps> = ({
  open,
  tourId,
  ruleSet,
  shotTimeSec,
  onDismissAndPlay,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-[20px] bg-white border border-[#ECECEE] p-5 space-y-4 animate-card-enter shadow-soft">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#FFF1EA] text-[#F05A1A] flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-[#8A8A8E]">
                {tourId === 'nineBall' ? '9-Ball Tour' : '8-Ball Tour'} · {ruleSet.levelName}
              </div>
              <h2 className="text-[18px] font-semibold text-[#111111] leading-snug">
                {ruleSet.newRuleBanner ?? ruleSet.levelName}
              </h2>
            </div>
          </div>

          <Chip variant="neutral" className="shrink-0">
            <Clock className="w-3 h-3 text-[#F05A1A]" strokeWidth={1.75} />
            <span className="font-num">{shotTimeSec}s</span>
          </Chip>
        </div>

        <div className="rounded-[16px] bg-[#F4F4F6] p-3.5 space-y-2">
          {ruleSet.bullets.map((line) => (
            <div key={line} className="flex items-start gap-2 text-[13px] text-[#111111]">
              <CheckCircle2
                className="w-4 h-4 text-[#F05A1A] shrink-0 mt-0.5"
                strokeWidth={1.75}
              />
              <span className="leading-snug">{line}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <Button variant="secondary" onClick={onCancel}>
            Back
          </Button>
          <Button
            variant="primary"
            icon={<Play className="w-4 h-4" strokeWidth={1.75} />}
            onClick={onDismissAndPlay}
          >
            Got it, start stage
          </Button>
        </div>
      </div>
    </div>
  );
};
