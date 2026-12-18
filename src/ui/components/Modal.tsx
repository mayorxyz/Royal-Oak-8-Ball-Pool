import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { pushBackOverlay } from '../../utils/backStack';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  headerBadge?: React.ReactNode;
  footer?: React.ReactNode;
  hideHeader?: boolean;
  maxWidthClass?: string;
  zLayer?: 'modal' | 'interrupt';
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  headerBadge,
  footer,
  hideHeader = false,
  maxWidthClass = 'max-w-md',
  zLayer = 'modal',
  children,
}) => {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    return pushBackOverlay(() => onCloseRef.current());
  }, [open]);

  if (!open) return null;

  const zClass = zLayer === 'interrupt' ? 'z-50' : 'z-40';

  return (
    <div
      role="dialog"
      aria-modal="true"
      className={`fixed inset-0 ${zClass} bg-black/50 flex items-center justify-center p-2 sm:p-3 h-xs:p-1.5 safe-area-inset`}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClass} max-w-[calc(var(--app-w,100dvw)-16px)] max-h-[calc(var(--app-h,100dvh)-16px)] h-xs:max-h-[calc(var(--app-h,100dvh)-10px)] rounded-[18px] bg-white dark:bg-[#141720] border border-[#ECECEE] dark:border-white/12 text-[#111111] dark:text-[#F3F4F6] shadow-soft dark:shadow-[0_24px_48px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden animate-card-enter`}
        onClick={(e) => e.stopPropagation()}
      >
        {!hideHeader && (
          <div className="shrink-0 px-3 sm:px-4 py-1.5 sm:py-2 border-b border-[#ECECEE] dark:border-white/10 flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              {title && (
                <h2 className="text-[clamp(14px,2dvw,18px)] font-semibold text-[#111111] dark:text-[#F3F4F6] leading-tight truncate">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-[11px] text-[#8A8A8E] dark:text-[#9CA3AF] truncate mt-0.5">{subtitle}</p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {headerBadge}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="press-feedback w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#F4F4F6] dark:bg-white/10 hover:bg-[#ECECEE] dark:hover:bg-white/18 flex items-center justify-center text-[#111111] dark:text-white cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-hidden p-2.5 sm:p-3.5 h-xs:p-2 flex flex-col justify-center gap-2">
          {children}
        </div>

        {footer && (
          <div className="shrink-0 px-3 sm:px-4 py-2 h-xs:py-1.5 border-t border-[#ECECEE] dark:border-white/10 bg-white dark:bg-[#141720]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
