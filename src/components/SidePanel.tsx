import { TETROMINOES } from '../game/engine';
import type { GameMode, GameStatus, TetrominoType } from '../game/types';

interface SidePanelProps {
  mode: GameMode;
  score: number;
  bestScore: number;
  level: number;
  lines: number;
  combo: number;
  backToBack: boolean;
  heldType: TetrominoType | null;
  canHold: boolean;
  nextQueue: TetrominoType[];
  nextCount: 1 | 3;
  status: GameStatus;
  soundEnabled: boolean;
  onHold: () => void;
  onRestart: () => void;
  onTogglePause: () => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onGoHome: () => void;
}

function MiniShapeGrid({
  type,
  dimmed = false,
}: {
  type: TetrominoType;
  dimmed?: boolean;
}) {
  const def = TETROMINOES[type];
  return (
    <div
      className={`grid gap-[2px] transition-opacity ${dimmed ? 'opacity-45' : ''}`}
      style={{ gridTemplateColumns: `repeat(${def.shape[0].length}, 10px)` }}
      role="img"
      aria-label={def.name}
    >
      {def.shape.flatMap((row, rIdx) =>
        row.map((val, cIdx) => (
          <div
            key={`${rIdx}-${cIdx}`}
            className={`preview-cell ${val ? `filled ${def.color}` : ''}`}
          />
        ))
      )}
    </div>
  );
}

export function SidePanel({
  mode,
  score,
  bestScore,
  level,
  lines,
  combo,
  backToBack,
  heldType,
  canHold,
  nextQueue,
  nextCount,
  status,
  soundEnabled,
  onHold,
  onRestart,
  onTogglePause,
  onToggleSound,
  onOpenSettings,
  onGoHome,
}: SidePanelProps) {
  const displayBest = Math.max(bestScore, score);
  const visibleNext = nextQueue.slice(0, nextCount);

  return (
    <aside
      aria-label="Game status and controls"
      className="flex flex-col gap-2.5 w-[172px] max-md:hidden"
    >
      {/* Hold Slot */}
      <div className="panel-card">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onHold();
          }}
          disabled={!canHold || status !== 'playing'}
          aria-label={
            heldType ? `Hold slot: ${TETROMINOES[heldType].name}` : 'Hold shape (C)'
          }
          className="panel-inner w-full text-left !py-2 !px-3 cursor-pointer disabled:cursor-default hover:bg-[#F2E5CB]/70 transition-colors"
        >
          <div className="flex items-center justify-between mb-1">
            <span
              className="text-[9px] uppercase tracking-[0.15em]"
              style={{
                fontFamily: 'var(--font-present)',
                color: 'var(--reading-ink-muted)',
              }}
            >
              hold
            </span>
            <span
              className="text-[9px] px-1 rounded bg-[#F2E5CB] border border-[#321E14]/25"
              style={{
                fontFamily: 'var(--font-present)',
                color: 'var(--reading-ink)',
              }}
            >
              C
            </span>
          </div>
          <div
            data-testid="hold-piece-preview"
            className="flex items-center justify-center min-h-[30px]"
          >
            {heldType ? (
              <MiniShapeGrid type={heldType} dimmed={!canHold} />
            ) : (
              <span
                className="text-[11px] italic"
                style={{
                  fontFamily: 'var(--font-voice)',
                  color: 'var(--reading-ink-muted)',
                }}
              >
                empty
              </span>
            )}
          </div>
        </button>
      </div>

      {/* Score & Best */}
      <div className="panel-card">
        <div className="panel-inner !py-2.5">
          <div className="flex items-center justify-between mb-0.5">
            <span
              className="text-[9px] uppercase tracking-[0.15em]"
              style={{
                fontFamily: 'var(--font-present)',
                color: 'var(--reading-ink-muted)',
              }}
            >
              points
            </span>
            <span
              className="text-[10px] italic"
              style={{
                fontFamily: 'var(--font-voice)',
                color: 'var(--reading-ink-muted)',
              }}
            >
              {mode}
            </span>
          </div>
          <div
            data-testid="score-value"
            className="text-[26px] font-normal leading-none tabular-nums"
            style={{ fontFamily: 'var(--font-archive)', color: 'var(--reading-ink)' }}
          >
            {score.toLocaleString()}
          </div>
          <div
            data-testid="best-score-value"
            className="mt-1.5 text-[10px] tabular-nums"
            style={{
              fontFamily: 'var(--font-present)',
              color: 'var(--reading-ink-muted)',
            }}
          >
            best · {displayBest.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Pace + Lines */}
      <div className="flex gap-[6px]">
        <div className="panel-card flex-1">
          <div className="panel-inner !p-[9px]">
            <div
              className="text-[9px] uppercase tracking-[0.15em] mb-0.5"
              style={{
                fontFamily: 'var(--font-present)',
                color: 'var(--reading-ink-muted)',
              }}
            >
              pace
            </div>
            <div
              data-testid="level-value"
              className="text-[19px] font-normal leading-none tabular-nums"
              style={{ fontFamily: 'var(--font-archive)', color: 'var(--reading-ink)' }}
            >
              {level}
            </div>
          </div>
        </div>

        <div className="panel-card flex-1">
          <div className="panel-inner !p-[9px]">
            <div
              className="text-[9px] uppercase tracking-[0.15em] mb-0.5"
              style={{
                fontFamily: 'var(--font-present)',
                color: 'var(--reading-ink-muted)',
              }}
            >
              lines
            </div>
            <div
              data-testid="lines-value"
              className="text-[19px] font-normal leading-none tabular-nums"
              style={{ fontFamily: 'var(--font-archive)', color: 'var(--reading-ink)' }}
            >
              {lines}
            </div>
          </div>
        </div>
      </div>

      {/* Next Queue */}
      {visibleNext.length > 0 && (
        <div className="panel-card">
          <div className="panel-inner !py-2.5 !px-3">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span
                className="text-[9px] uppercase tracking-[0.15em]"
                style={{
                  fontFamily: 'var(--font-present)',
                  color: 'var(--reading-ink-muted)',
                }}
              >
                next
              </span>
              <span
                className="text-[11px] italic truncate"
                style={{
                  fontFamily: 'var(--font-voice)',
                  color: 'var(--reading-ink-muted)',
                }}
                title={TETROMINOES[visibleNext[0]].name}
              >
                {TETROMINOES[visibleNext[0]].name}
              </span>
            </div>
            <div
              data-testid="next-piece-preview"
              className="flex flex-col items-center gap-2.5 py-1"
            >
              {visibleNext.map((type, idx) => (
                <MiniShapeGrid key={`${type}-${idx}`} type={type} dimmed={idx > 0} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Quiet streak notice */}
      <div
        className="text-center text-[11px] tabular-nums font-medium min-h-[16px]"
        style={{ fontFamily: 'var(--font-present)', color: 'var(--reading-ink)' }}
        aria-live="polite"
      >
        {combo >= 2 || backToBack ? (
          <>
            {backToBack ? 'b2b quatuor' : ''}
            {backToBack && combo >= 2 ? ' · ' : ''}
            {combo >= 2 ? `${combo}× combo` : ''}
          </>
        ) : null}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col gap-[6px]">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onRestart();
          }}
          className="text-[13px] px-4 py-2 rounded-[10px] cursor-pointer transition-all duration-200 tracking-[0.02em] bg-[#F15F57] text-[#321E14] border border-[#321E14] font-medium hover:bg-[#FAB4B4] focus-visible:outline-2 focus-visible:outline-[#321E14] whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-voice)' }}
        >
          new beginning
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onTogglePause();
          }}
          disabled={status === 'gameover'}
          aria-pressed={status === 'paused'}
          className="text-[13px] px-4 py-2 rounded-[10px] cursor-pointer transition-all duration-200 tracking-[0.02em] bg-transparent text-[#321E14] border border-[#321E14]/45 hover:bg-[#F2E5CB] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#321E14] whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-voice)' }}
        >
          {status === 'paused' ? 'resume' : 'pause / resume'}
        </button>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            className="text-[11px] px-2 py-1.5 rounded-[9px] cursor-pointer transition-colors bg-[#F2E5CB]/70 text-[#321E14] border border-[#321E14]/25 hover:bg-[#F2E5CB] whitespace-nowrap"
            style={{ fontFamily: 'var(--font-present)' }}
          >
            settings
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSound();
            }}
            aria-pressed={soundEnabled}
            className="text-[11px] px-2 py-1.5 rounded-[9px] cursor-pointer transition-colors bg-[#F2E5CB]/70 text-[#321E14] border border-[#321E14]/25 hover:bg-[#F2E5CB] whitespace-nowrap"
            style={{ fontFamily: 'var(--font-present)' }}
          >
            {soundEnabled ? '♪ on' : '♪ off'}
          </button>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onGoHome();
          }}
          className="text-[11px] py-1 text-[#5F493C] hover:text-[#321E14] transition-colors cursor-pointer whitespace-nowrap"
          style={{ fontFamily: 'var(--font-voice)' }}
        >
          return home
        </button>
      </div>
    </aside>
  );
}
