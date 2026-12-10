import { useRef } from 'react';
import { useAccessibleDialog } from '../hooks/useAccessibleDialog';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function GuideModal({ open, onClose }: GuideModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useAccessibleDialog(open, onClose, dialogRef);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#321E14]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="w-full max-w-[400px] rounded-[26px] bg-[#FAF0DC] border-[1.5px] border-[#321E14] p-[6px] shadow-2xl"
      >
        <div className="rounded-[20px] bg-[#FAF0DC] p-5 border border-[#321E14]/20 max-h-[85vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div
                className="text-[13px]"
                style={{
                  fontFamily: 'var(--font-whisper)',
                  color: 'var(--reading-ink-muted)',
                }}
              >
                petit guide
              </div>
              <h2
                id="guide-modal-title"
                className="text-[24px] font-light text-[#321E14] leading-none"
                style={{ fontFamily: 'var(--font-archive)' }}
              >
                how to play
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close guide"
              className="px-3 py-1 rounded-[8px] border border-[#321E14]/30 text-[12px] text-[#321E14] bg-[#F2E5CB] hover:bg-[#FAB4B4]/45 cursor-pointer transition-colors"
              style={{ fontFamily: 'var(--font-voice)' }}
            >
              close
            </button>
          </div>

          <div className="space-y-4 text-[13px] leading-relaxed text-[#321E14]">
            <div>
              <div
                className="text-[9px] uppercase tracking-[0.15em] mb-1.5 text-[#5F493C]"
                style={{ fontFamily: 'var(--font-present)' }}
              >
                keyboard &amp; touch
              </div>
              <div className="rounded-[12px] bg-[#F2E5CB] border border-[#321E14]/20 p-3 space-y-1.5 text-[12px]">
                <div className="flex justify-between items-center">
                  <span
                    className="px-1.5 py-0.5 rounded bg-[#FAF0DC] border border-[#321E14]/25 text-[#321E14]"
                    style={{ fontFamily: 'var(--font-present)' }}
                  >
                    ← / →
                  </span>
                  <span className="italic text-[#5F493C]">shift shape horizontally</span>
                </div>
                <div className="flex justify-between items-center">
                  <span
                    className="px-1.5 py-0.5 rounded bg-[#FAF0DC] border border-[#321E14]/25 text-[#321E14]"
                    style={{ fontFamily: 'var(--font-present)' }}
                  >
                    ↑ or Z / X
                  </span>
                  <span className="italic text-[#5F493C]">turn clockwise / counter-clockwise</span>
                </div>
                <div className="flex justify-between items-center">
                  <span
                    className="px-1.5 py-0.5 rounded bg-[#FAF0DC] border border-[#321E14]/25 text-[#321E14]"
                    style={{ fontFamily: 'var(--font-present)' }}
                  >
                    ↓ / space
                  </span>
                  <span className="italic text-[#5F493C]">soften (+1) / release (+2 per row)</span>
                </div>
                <div className="flex justify-between items-center">
                  <span
                    className="px-1.5 py-0.5 rounded bg-[#FAF0DC] border border-[#321E14]/25 text-[#321E14]"
                    style={{ fontFamily: 'var(--font-present)' }}
                  >
                    C or Shift
                  </span>
                  <span className="italic text-[#5F493C]">hold shape for later</span>
                </div>
                <div className="flex justify-between items-center">
                  <span
                    className="px-1.5 py-0.5 rounded bg-[#FAF0DC] border border-[#321E14]/25 text-[#321E14]"
                    style={{ fontFamily: 'var(--font-present)' }}
                  >
                    P or Esc
                  </span>
                  <span className="italic text-[#5F493C]">pause &amp; breathe</span>
                </div>
              </div>
            </div>

            <div>
              <div
                className="text-[9px] uppercase tracking-[0.15em] mb-1 text-[#5F493C]"
                style={{ fontFamily: 'var(--font-present)' }}
              >
                gentle mechanics
              </div>
              <p className="text-[#5F493C]">
                Shapes draw from a balanced <strong className="text-[#321E14] font-medium">7-shape bag</strong> and turn smoothly near walls. Once grounded, a shape gives you <strong className="text-[#321E14] font-medium">0.5 seconds</strong> to tuck it into place before resting.
              </p>
            </div>

            <div>
              <div
                className="text-[9px] uppercase tracking-[0.15em] mb-1 text-[#5F493C]"
                style={{ fontFamily: 'var(--font-present)' }}
              >
                scoring &amp; modes
              </div>
              <p className="text-[#5F493C]">
                Clear 1–4 rows together, build consecutive <strong className="text-[#321E14] font-medium">combos</strong>, and link back-to-back <strong className="text-[#321E14] font-medium">quatuor</strong> (4-line) clears for a 1.5× grace bonus. Play <strong className="text-[#321E14] font-medium">Marathon</strong> for rising speed, or <strong className="text-[#321E14] font-medium">Zen</strong> for an unhurried flow.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
