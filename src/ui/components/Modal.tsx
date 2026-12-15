import React from 'react';
import { X } from 'lucide-react';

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
  if (!open) return null;

  const zClass = zLayer === 'interrupt' ? 'z-50' : 'z-40';

  return (
    <div
      role="dialog"
      aria-modal="true"
      className={`fixed inset-0 ${zClass} bg-black/45 flex items-center justify-center p-2.5 sm:p-4 h-short:p-1.5 safe-area-inset`}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidthClass} max-w-[calc(100dvw-20px)] max-h-[calc(100dvh-20px)] h-short:max-h-[calc(100dvh-12px)] rounded-[20px] bg-white border border-[#ECECEE] shadow-soft flex flex-col overflow-hidden animate-card-enter`}
        onClick={(e) => e.stopPropagation()}
      >
        {!hideHeader && (
          <div className="shrink-0 px-3.5 sm:px-4 py-2.5 sm:py-3 h-short:px-3 h-short:py-2 border-b border-[#ECECEE] flex items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              {title && (
                <h2 className="text-[clamp(16px,2.2dvw,19px)] h-short:text-[15px] font-semibold text-[#111111] leading-tight truncate">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-[12px] h-short:text-[11px] text-[#8A8A8E] truncate mt-0.5">{subtitle}</p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {headerBadge}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="press-feedback w-11 h-11 h-short:w-9 h-short:h-9 rounded-full bg-[#F4F4F6] hover:bg-[#ECECEE] flex items-center justify-center text-[#111111] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5 h-short:w-4 h-short:h-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-3.5 sm:p-4 h-short:p-2.5 space-y-3">
          {children}
        </div>

        {footer && (
          <div className="shrink-0 px-3.5 sm:px-4 py-2.5 sm:py-3 h-short:px-3 h-short:py-2 border-t border-[#ECECEE] bg-white">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
