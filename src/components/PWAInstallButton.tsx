import { useCallback, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { useAccessibleDialog } from '../hooks/useAccessibleDialog';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const iosDialogRef = useRef<HTMLDivElement>(null);
  const closeIOSGuide = useCallback(() => setShowIOSGuide(false), []);
  useAccessibleDialog(showIOSGuide, closeIOSGuide, iosDialogRef);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#321E14]/35 bg-[#F2E5CB] text-[#321E14] hover:bg-[#FAB4B4]/45 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#321E14] ${
          compact ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2 text-[12px]'
        }`}
        style={{ fontFamily: 'var(--font-present)' }}
      >
        <Download className="w-3.5 h-3.5 text-[#F15F57]" aria-hidden="true" />
        <span>install app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-[#321E14]/30 bg-[#F2E5CB] text-[#321E14] hover:bg-[#FAB4B4]/45 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#321E14] ${
            compact ? 'px-3 py-1.5 text-[11px]' : 'px-4 py-2 text-[12px]'
          }`}
          style={{ fontFamily: 'var(--font-present)' }}
        >
          <Download className="w-3.5 h-3.5 text-[#F15F57]" aria-hidden="true" />
          <span>add to home</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#321E14]/65 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                closeIOSGuide();
              }
            }}
          >
            <div
              ref={iosDialogRef}
              tabIndex={-1}
              className="w-full max-w-xs rounded-[22px] bg-[#FAF0DC] border-[1.5px] border-[#321E14] p-1.5 shadow-2xl"
            >
              <div className="rounded-[17px] bg-[#FAF0DC] p-5 text-center border border-[#321E14]/20">
                <h3
                  id="ios-install-title"
                  className="text-[22px] font-light text-[#321E14]"
                  style={{ fontFamily: 'var(--font-archive)' }}
                >
                  add to home screen
                </h3>
                <p
                  className="mt-2.5 text-[13px] leading-relaxed text-[#5F493C]"
                  style={{ fontFamily: 'var(--font-voice)' }}
                >
                  1. Tap the <strong className="text-[#321E14] font-medium">Share</strong> icon in Safari.
                  <br />
                  2. Choose <strong className="text-[#321E14] font-medium">Add to Home Screen</strong> to play offline anytime.
                </p>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="mt-4 w-full rounded-[10px] bg-[#F15F57] border border-[#321E14] py-2 text-[13px] text-[#321E14] font-medium hover:bg-[#FAB4B4] transition-colors cursor-pointer"
                  style={{ fontFamily: 'var(--font-voice)' }}
                >
                  close
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
