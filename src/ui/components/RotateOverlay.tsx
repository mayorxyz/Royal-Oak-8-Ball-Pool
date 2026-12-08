import React from 'react';
import { RotateCw } from 'lucide-react';

export const RotateOverlay: React.FC = () => {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label="Rotate your device to landscape"
      className="fixed inset-0 z-[100] bg-[#111111] text-white flex flex-col items-center justify-center p-6 text-center safe-area-inset"
    >
      <div className="w-16 h-16 rounded-full bg-[#1C1C1E] border border-white/15 flex items-center justify-center text-[#F05A1A] mb-5">
        <RotateCw className="w-8 h-8 animate-spin" style={{ animationDuration: '3s' }} strokeWidth={1.75} />
      </div>

      <h1 className="text-[22px] font-semibold tracking-tight text-white">
        Rotate your device
      </h1>
      <p className="text-[14px] text-[#9A9A9A] mt-2 max-w-[260px] leading-relaxed">
        Turn your screen sideways to play Royal Oak 8-Ball in landscape.
      </p>
    </div>
  );
};
