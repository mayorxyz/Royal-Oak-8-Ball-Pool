import React, { useSyncExternalStore, useState } from 'react';
import { Download, Share, SquarePlus } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import {
  canPromptInstall,
  isIosSafari,
  isStandalonePwa,
  promptPwaInstall,
  subscribeInstallPrompt,
} from '../../utils/pwa';
import { Modal } from './Modal';

export const InstallAppButton: React.FC = () => {
  const promptAvailable = useSyncExternalStore(
    subscribeInstallPrompt,
    canPromptInstall,
    () => false
  );
  const [iosHelpOpen, setIosHelpOpen] = useState(false);

  if (typeof window === 'undefined' || isStandalonePwa()) return null;

  const showIos = isIosSafari();
  if (!promptAvailable && !showIos) return null;

  const handleClick = async () => {
    soundEngine.playUiTap();
    if (promptAvailable) {
      await promptPwaInstall();
      return;
    }
    setIosHelpOpen(true);
  };

  return (
    <>
      <button
        type="button"
        title="Install app"
        aria-label="Install app"
        onClick={() => void handleClick()}
        className="press-feedback relative min-w-[34px] min-h-[34px] w-9 h-9 min-[840px]:w-auto min-[840px]:px-2 gap-1 rounded-xl flex items-center justify-center cursor-pointer border transition-transform active:translate-y-[1px] shrink-0 bg-gradient-to-b from-[#FFF6F1] to-[#FFE8DC] dark:from-[#361D12] dark:to-[#24130C] border-[#F05A1A]/45 dark:border-[#F05A1A]/55 shadow-[0_3px_8px_-2px_rgba(240,90,26,0.24),0_2px_0_rgba(240,90,26,0.25),inset_0_1px_0_#fff] dark:shadow-[0_3px_8px_-2px_rgba(0,0,0,0.5)]"
      >
        <Download className="w-3.5 h-3.5 text-[#F05A1A] dark:text-[#FF8547]" strokeWidth={1.85} />
        <span className="hidden min-[840px]:inline text-[10px] font-semibold text-[#111111] dark:text-[#F3F4F6] whitespace-nowrap">
          Install
        </span>
      </button>

      <Modal
        open={iosHelpOpen}
        onClose={() => setIosHelpOpen(false)}
        title="Install on iPhone / iPad"
        subtitle="Add Royal Oak Pool to your Home Screen"
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-2 text-[12px] sm:text-[13px] text-[#111111] dark:text-[#F3F4F6]">
          <div className="flex items-start gap-2 rounded-[12px] bg-[#F5F5F7] dark:bg-[#1C202C] border border-[#E6E6EB] dark:border-white/10 p-2.5">
            <Share className="w-4 h-4 mt-0.5 text-[#F05A1A] shrink-0" strokeWidth={2} />
            <div>
              <p className="font-bold">1. Tap the Share button</p>
              <p className="text-[#6E6E74] dark:text-[#9CA3AF]">
                In Safari&apos;s toolbar, tap the Share icon.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-[12px] bg-[#F5F5F7] dark:bg-[#1C202C] border border-[#E6E6EB] dark:border-white/10 p-2.5">
            <SquarePlus className="w-4 h-4 mt-0.5 text-[#F05A1A] shrink-0" strokeWidth={2} />
            <div>
              <p className="font-bold">2. Choose &ldquo;Add to Home Screen&rdquo;</p>
              <p className="text-[#6E6E74] dark:text-[#9CA3AF]">
                Scroll the share sheet and tap Add to Home Screen, then Add.
              </p>
            </div>
          </div>
          <p className="text-[11px] text-[#6E6E74] dark:text-[#9CA3AF] text-center pt-1">
            The game will launch fullscreen like a native app and work offline.
          </p>
        </div>
      </Modal>
    </>
  );
};
