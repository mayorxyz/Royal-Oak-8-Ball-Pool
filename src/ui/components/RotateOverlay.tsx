import React from 'react';
import { RotateCw, Smartphone } from 'lucide-react';

interface RotateOverlayProps {
  isGameActive?: boolean;
}

export const RotateOverlay: React.FC<RotateOverlayProps> = ({ isGameActive = false }) => {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label="Rotate your device to landscape"
      className="fixed inset-0 z-[60] bg-[#0B1324] text-white flex flex-col items-center justify-center p-6 text-center safe-area-inset overflow-hidden select-none"
      style={{ touchAction: 'none' }}
    >
      <div className="relative w-20 h-20 rounded-[22px] bg-[#16233B] border border-white/15 flex items-center justify-center text-[#F05A1A] mb-5 shadow-lg">
        <Smartphone className="w-9 h-9 text-white/85 -rotate-90" strokeWidth={1.75} />
        <span className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-[#F05A1A] text-white flex items-center justify-center shadow">
          <RotateCw className="w-4 h-4 animate-spin" style={{ animationDuration: '2.8s' }} strokeWidth={2.2} />
        </span>
      </div>

      <h1 className="text-[22px] font-bold tracking-tight text-white">
        Rotate your device
      </h1>
      <p className="text-[14px] text-white/70 mt-2 max-w-[270px] leading-relaxed">
        Turn your phone sideways to play Royal Oak Pool in landscape mode.
      </p>

      {isGameActive && (
        <div className="mt-4 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-[12px] font-semibold text-[#FFC21A]">
          Match &amp; shot clock paused
        </div>
      )}
    </div>
  );
};
