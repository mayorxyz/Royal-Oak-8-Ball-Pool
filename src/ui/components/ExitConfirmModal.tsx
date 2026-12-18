import React from 'react';
import { LogOut } from 'lucide-react';
import { Button } from './Button';
import { Modal } from './Modal';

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
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title="Leave Royal Oak?"
      zLayer="interrupt"
      maxWidthClass="max-w-sm"
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="secondary" fullWidth onClick={onCancel}>
            Stay
          </Button>
          <Button variant="primary" fullWidth onClick={onConfirmExit}>
            Exit
          </Button>
        </div>
      }
    >
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-full bg-[#FFF1EA] dark:bg-[#F05A1A]/18 text-[#F05A1A] flex items-center justify-center shrink-0">
          <LogOut className="w-5 h-5" strokeWidth={1.75} />
        </div>
        <p className="text-[13px] text-[#8A8A8E] dark:text-[#9CA3AF] leading-relaxed">
          Your balance, skins, and tour progress are saved automatically.
        </p>
      </div>
    </Modal>
  );
};
