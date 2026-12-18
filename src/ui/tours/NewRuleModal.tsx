import React from 'react';
import { CheckCircle2, Clock, Play, ShieldAlert } from 'lucide-react';
import { RuleSet, TourId } from '../../modes/types';
import { Button, Chip, Modal } from '../components';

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
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={ruleSet.newRuleBanner ?? ruleSet.levelName}
      subtitle={`${tourId === 'nineBall' ? '9-Ball Tour' : '8-Ball Tour'} · ${ruleSet.levelName}`}
      zLayer="modal"
      headerBadge={
        <Chip variant="neutral" className="shrink-0">
          <Clock className="w-3.5 h-3.5 text-[#F05A1A]" strokeWidth={1.75} />
          <span className="font-num text-[12px] font-semibold">{shotTimeSec}s</span>
        </Chip>
      }
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} className="min-h-[44px]">
            Back
          </Button>
          <Button
            variant="primary"
            icon={<Play className="w-4 h-4" strokeWidth={1.75} />}
            onClick={onDismissAndPlay}
            className="min-h-[44px]"
          >
            Got it, start stage
          </Button>
        </div>
      }
    >
      <div className="flex items-center gap-2 px-0.5">
        <div className="w-8 h-8 rounded-full bg-[#FFF1EA] dark:bg-[#F05A1A]/18 text-[#F05A1A] flex items-center justify-center shrink-0">
          <ShieldAlert className="w-4 h-4" strokeWidth={1.75} />
        </div>
        <p className="text-[11px] sm:text-[12px] text-[#8A8A8E] dark:text-[#9CA3AF] leading-snug">
          New tour rule active for this tier. Review before break.
        </p>
      </div>

      <div className="rounded-[14px] bg-[#F4F4F6] dark:bg-[#1C202C] border border-transparent dark:border-white/8 p-2.5 sm:p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {ruleSet.bullets.map((line) => (
          <div key={line} className="flex items-start gap-1.5 text-[11px] sm:text-[12px] text-[#111111] dark:text-[#F3F4F6]">
            <CheckCircle2
              className="w-3.5 h-3.5 text-[#F05A1A] shrink-0 mt-0.5"
              strokeWidth={1.75}
            />
            <span className="leading-snug">{line}</span>
          </div>
        ))}
      </div>
    </Modal>
  );
};
