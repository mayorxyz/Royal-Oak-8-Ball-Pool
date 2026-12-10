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
        <div className="flex items-center justify-end gap-2.5">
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
      }
    >
      <div className="flex items-center gap-2.5 px-1">
        <div className="w-10 h-10 rounded-full bg-[#FFF1EA] text-[#F05A1A] flex items-center justify-center shrink-0">
          <ShieldAlert className="w-5 h-5" strokeWidth={1.75} />
        </div>
        <p className="text-[12px] text-[#8A8A8E] leading-snug">
          New tour rule active for this tier. Review before break.
        </p>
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
    </Modal>
  );
};
