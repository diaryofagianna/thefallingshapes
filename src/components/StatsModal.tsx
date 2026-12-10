import { useRef, useState } from 'react';
import { formatDuration, getSavedScores } from '../game/scoreStore';
import type { GameMode, GameStats } from '../game/types';
import { useAccessibleDialog } from '../hooks/useAccessibleDialog';

interface StatsModalProps {
  open: boolean;
  stats: GameStats;
  onClose: () => void;
}

export function StatsModal({ open, stats, onClose }: StatsModalProps) {
  const [tab, setTab] = useState<GameMode>('marathon');
  const dialogRef = useRef<HTMLDivElement>(null);
  useAccessibleDialog(open, onClose, dialogRef);

  if (!open) return null;

  const scores = getSavedScores(tab);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#321E14]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-modal-title"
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
                mémoires
              </div>
              <h2
                id="stats-modal-title"
                className="text-[24px] font-light text-[#321E14] leading-none"
                style={{ fontFamily: 'var(--font-archive)' }}
              >
                journal &amp; scores
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close journal"
              className="px-3 py-1 rounded-[8px] border border-[#321E14]/30 text-[12px] text-[#321E14] bg-[#F2E5CB] hover:bg-[#FAB4B4]/45 cursor-pointer transition-colors"
              style={{ fontFamily: 'var(--font-voice)' }}
            >
              close
            </button>
          </div>

          {/* Summary Grid */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="rounded-[12px] bg-[#F2E5CB] border border-[#321E14]/20 p-2.5 text-center">
              <div
                className="text-[8px] uppercase tracking-[0.12em] text-[#5F493C]"
                style={{ fontFamily: 'var(--font-present)' }}
              >
                sessions
              </div>
              <div
                className="text-[20px] font-light text-[#321E14] tabular-nums mt-0.5"
                style={{ fontFamily: 'var(--font-archive)' }}
              >
                {stats.gamesPlayed}
              </div>
            </div>
            <div className="rounded-[12px] bg-[#F2E5CB] border border-[#321E14]/20 p-2.5 text-center">
              <div
                className="text-[8px] uppercase tracking-[0.12em] text-[#5F493C]"
                style={{ fontFamily: 'var(--font-present)' }}
              >
                total lines
              </div>
              <div
                className="text-[20px] font-light text-[#321E14] tabular-nums mt-0.5"
                style={{ fontFamily: 'var(--font-archive)' }}
              >
                {stats.totalLines}
              </div>
            </div>
            <div className="rounded-[12px] bg-[#F2E5CB] border border-[#321E14]/20 p-2.5 text-center">
              <div
                className="text-[8px] uppercase tracking-[0.12em] text-[#5F493C]"
                style={{ fontFamily: 'var(--font-present)' }}
              >
                time
              </div>
              <div
                className="text-[20px] font-light text-[#321E14] tabular-nums mt-0.5"
                style={{ fontFamily: 'var(--font-archive)' }}
              >
                {formatDuration(stats.totalPlaySeconds)}
              </div>
            </div>
          </div>

          {/* Hall of Grace Mode Switcher */}
          <div className="flex items-center justify-between mb-2">
            <div
              className="text-[9px] uppercase tracking-[0.15em] text-[#5F493C]"
              style={{ fontFamily: 'var(--font-present)' }}
            >
              hall of grace · saved locally
            </div>
            <div
              role="group"
              aria-label="Hall of grace mode"
              className="flex gap-1 bg-[#F2E5CB] border border-[#321E14]/20 p-0.5 rounded-[8px]"
            >
              <button
                type="button"
                aria-pressed={tab === 'marathon'}
                onClick={() => setTab('marathon')}
                className={`px-2.5 py-1 rounded-[6px] text-[11px] cursor-pointer transition-colors ${
                  tab === 'marathon'
                    ? 'bg-[#FAD282] text-[#321E14] border border-[#321E14]/35 font-medium'
                    : 'text-[#5F493C] hover:text-[#321E14]'
                }`}
                style={{ fontFamily: 'var(--font-voice)' }}
              >
                marathon
              </button>
              <button
                type="button"
                aria-pressed={tab === 'zen'}
                onClick={() => setTab('zen')}
                className={`px-2.5 py-1 rounded-[6px] text-[11px] cursor-pointer transition-colors ${
                  tab === 'zen'
                    ? 'bg-[#C3DCCA] text-[#321E14] border border-[#321E14]/35 font-medium'
                    : 'text-[#5F493C] hover:text-[#321E14]'
                }`}
                style={{ fontFamily: 'var(--font-voice)' }}
              >
                zen
              </button>
            </div>
          </div>

          <div className="rounded-[12px] bg-[#F2E5CB] border border-[#321E14]/20 p-3 min-h-[120px]">
            {scores.length === 0 ? (
              <p className="text-[13px] italic text-[#5F493C] text-center py-6">
                no completed {tab} sessions recorded yet
              </p>
            ) : (
              <div className="space-y-1">
                {scores.map((entry, idx) => (
                  <div
                    key={`${entry.date}-${idx}`}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-[8px] text-[14px] ${
                      idx === 0
                        ? 'bg-[#FAD282]/45 text-[#321E14] border border-[#321E14]/20'
                        : 'text-[#5F493C]'
                    }`}
                    style={{ fontFamily: 'var(--font-archive)' }}
                  >
                    <span
                      className="text-[10px] w-5 tabular-nums"
                      style={{ fontFamily: 'var(--font-present)' }}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-[16px] tabular-nums text-[#321E14]">
                      {entry.score.toLocaleString()}
                    </span>
                    <span
                      className="text-[10px] tabular-nums"
                      style={{ fontFamily: 'var(--font-present)' }}
                    >
                      {entry.lines}L · P{entry.level}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#321E14]/15 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-[#5F493C]">
            <span className="italic">stored privately in your browser</span>
            <span style={{ fontFamily: 'var(--font-present)' }} className="text-[10px]">
              © 2026 diaryofagianna. All rights reserved.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
