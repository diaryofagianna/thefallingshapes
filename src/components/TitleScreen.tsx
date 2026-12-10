import type { GameMode, GameStats } from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  mode: GameMode;
  stats: GameStats;
  onSelectMode: (mode: GameMode) => void;
  onStart: () => void;
  onOpenGuide: () => void;
  onOpenSettings: () => void;
  onOpenStats: () => void;
}

export function TitleScreen({
  mode,
  stats,
  onSelectMode,
  onStart,
  onOpenGuide,
  onOpenSettings,
  onOpenStats,
}: TitleScreenProps) {
  const bestForMode =
    mode === 'marathon' ? stats.bestMarathonScore : stats.bestZenScore;

  return (
    <section
      aria-label="Game home"
      className="relative z-[2] w-full max-w-[460px] mx-auto px-4"
    >
      <div className="game-card">
        <div className="game-inner !px-8 !py-7 max-sm:!px-5 max-sm:!py-6 flex flex-col items-center text-center">
          {/* Botanical Falling-Shapes Emblem in Palette Card colours */}
          <svg
            viewBox="0 0 120 72"
            className="w-[88px] h-[52px] mb-3"
            aria-hidden="true"
          >
            <rect
              x="48"
              y="6"
              width="16"
              height="16"
              rx="3"
              fill="#F15F57"
              stroke="#321E14"
              strokeWidth="1.2"
            />
            <rect
              x="30"
              y="24"
              width="16"
              height="16"
              rx="3"
              fill="#F15F57"
              stroke="#321E14"
              strokeWidth="1.2"
            />
            <rect
              x="48"
              y="24"
              width="16"
              height="16"
              rx="3"
              fill="#FAB4B4"
              stroke="#321E14"
              strokeWidth="1.2"
            />
            <rect
              x="66"
              y="24"
              width="16"
              height="16"
              rx="3"
              fill="#F15F57"
              stroke="#321E14"
              strokeWidth="1.2"
            />
            <rect
              x="30"
              y="50"
              width="16"
              height="12"
              rx="3"
              fill="#C3DCCA"
              stroke="#321E14"
              strokeWidth="1.2"
            />
            <rect
              x="48"
              y="50"
              width="16"
              height="12"
              rx="3"
              fill="#FAD282"
              stroke="#321E14"
              strokeWidth="1.2"
            />
            <rect
              x="66"
              y="50"
              width="16"
              height="12"
              rx="3"
              fill="#F5CAD9"
              stroke="#321E14"
              strokeWidth="1.2"
            />
          </svg>

          <div
            className="text-[16px] tracking-[0.04em]"
            style={{
              fontFamily: 'var(--font-whisper)',
              color: 'var(--reading-ink-muted)',
            }}
          >
            la chute des formes
          </div>

          <h1
            className="text-[36px] max-sm:text-[30px] font-normal mt-0.5 tracking-[-0.02em] leading-tight text-balance"
            style={{
              fontFamily: 'var(--font-archive)',
              color: 'var(--reading-ink)',
            }}
          >
            the falling shapes
          </h1>

          <p
            className="text-[14px] italic mt-2 max-w-[32ch] leading-relaxed"
            style={{
              fontFamily: 'var(--font-voice)',
              color: 'var(--reading-ink-muted)',
            }}
          >
            an atmospheric falling-block puzzle — a little moment of play in a quiet day
          </p>

          <div className="w-20 h-px bg-[#321E14]/20 my-5" />

          {/* Mode Selector */}
          <div className="w-full max-w-[300px]">
            <div
              className="text-[9px] uppercase tracking-[0.15em] mb-2"
              style={{
                fontFamily: 'var(--font-present)',
                color: 'var(--reading-ink-muted)',
              }}
            >
              choose pace
            </div>
            <div
              role="group"
              aria-label="Game mode"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-[12px] bg-[#F2E5CB] border border-[#321E14]/25"
            >
              <button
                type="button"
                aria-pressed={mode === 'marathon'}
                onClick={() => onSelectMode('marathon')}
                className={`py-2 px-3 rounded-[9px] text-[13px] transition-all duration-200 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#321E14] ${
                  mode === 'marathon'
                    ? 'bg-[#FAD282] text-[#321E14] border border-[#321E14] font-medium shadow-xs'
                    : 'text-[#5F493C] hover:text-[#321E14]'
                }`}
                style={{ fontFamily: 'var(--font-voice)' }}
              >
                marathon
              </button>
              <button
                type="button"
                aria-pressed={mode === 'zen'}
                onClick={() => onSelectMode('zen')}
                className={`py-2 px-3 rounded-[9px] text-[13px] transition-all duration-200 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#321E14] ${
                  mode === 'zen'
                    ? 'bg-[#C3DCCA] text-[#321E14] border border-[#321E14] font-medium shadow-xs'
                    : 'text-[#5F493C] hover:text-[#321E14]'
                }`}
                style={{ fontFamily: 'var(--font-voice)' }}
              >
                zen
              </button>
            </div>
            <div
              className="text-[12px] italic mt-2 min-h-[18px]"
              style={{
                fontFamily: 'var(--font-voice)',
                color: 'var(--reading-ink-muted)',
              }}
            >
              {mode === 'marathon'
                ? 'rising pace every 10 lines · classic pursuit'
                : 'steady unhurried descent · quiet mindfulness'}
            </div>
          </div>

          {/* Primary Start CTA */}
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="mt-5 w-full max-w-[260px] py-3 px-6 rounded-[12px] text-[15px] font-medium tracking-[0.03em] bg-[#F15F57] text-[#321E14] border border-[#321E14] hover:bg-[#FAB4B4] hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(241,95,87,0.24)] transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#321E14] whitespace-nowrap"
            style={{ fontFamily: 'var(--font-voice)' }}
          >
            begin {mode}
          </button>

          {bestForMode > 0 && (
            <div
              className="mt-2.5 text-[11px] tabular-nums"
              style={{
                fontFamily: 'var(--font-present)',
                color: 'var(--reading-ink)',
              }}
            >
              personal best · {bestForMode.toLocaleString()}
            </div>
          )}

          {/* Secondary Utility Actions */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-5">
            <button
              type="button"
              onClick={onOpenGuide}
              className="px-3 py-1.5 rounded-[9px] text-[12px] border border-[#321E14]/35 text-[#321E14] hover:bg-[#F2E5CB] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#321E14]"
              style={{ fontFamily: 'var(--font-voice)' }}
            >
              how to play
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="px-3 py-1.5 rounded-[9px] text-[12px] border border-[#321E14]/35 text-[#321E14] hover:bg-[#F2E5CB] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#321E14]"
              style={{ fontFamily: 'var(--font-voice)' }}
            >
              settings
            </button>
            <button
              type="button"
              onClick={onOpenStats}
              className="px-3 py-1.5 rounded-[9px] text-[12px] border border-[#321E14]/35 text-[#321E14] hover:bg-[#F2E5CB] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#321E14]"
              style={{ fontFamily: 'var(--font-voice)' }}
            >
              journal &amp; scores
            </button>
            <PWAInstallButton compact />
          </div>

          {/* Flat control hint */}
          <p
            className="mt-5 text-[9.5px] tracking-[0.02em] leading-relaxed text-balance max-sm:hidden"
            style={{
              fontFamily: 'var(--font-present)',
              color: 'var(--reading-ink-muted)',
            }}
          >
            ← → shift · ↑ turn · ↓ soften · space release · C hold · P pause
          </p>
        </div>
      </div>
    </section>
  );
}
