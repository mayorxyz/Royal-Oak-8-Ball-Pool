import React from 'react';
import { LogOut } from 'lucide-react';
import { Button } from './Button';

interface ExitConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirmExit: () => void;
}

export const ExitConfirmModal: React.FC<ExitConfirmModalProps> = ({
  open,
  onCancel,
  onConfirmExit,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/45 flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-[20px] bg-white border border-[#ECECEE] p-5 space-y-4 animate-card-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-full bg-[#FFF1EA] text-[#F05A1A] flex items-center justify-center shrink-0">
            <LogOut className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-[18px] font-semibold text-[#111111]">Leave Royal Oak?</h2>
            <p className="text-[13px] text-[#8A8A8E] mt-0.5">
              Your coins, skins, and tour progress are saved automatically.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="secondary" fullWidth onClick={onCancel}>
            Stay
          </Button>
          <Button variant="primary" fullWidth onClick={onConfirmExit}>
            Exit
          </Button>
        </div>
      </div>
    </div>
  );
};
