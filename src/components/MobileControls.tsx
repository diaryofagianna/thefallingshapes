import { useEffect, useRef } from 'react';
import { TETROMINOES } from '../game/engine';
import type { GameStatus, TetrominoType } from '../game/types';

interface MobileHudProps {
  score: number;
  lines: number;
  level: number;
  heldType: TetrominoType | null;
  nextType: TetrominoType | null;
  canHold: boolean;
  status: GameStatus;
  onHold: () => void;
  onTogglePause: () => void;
  onOpenSettings: () => void;
}

export function MobileTopHud({
  score,
  lines,
  level,
  heldType,
  nextType,
  canHold,
  status,
  onHold,
  onTogglePause,
  onOpenSettings,
}: MobileHudProps) {
  return (
    <div className="hidden max-md:flex items-center justify-between gap-2 w-full mb-2">
      <button
        type="button"
        onClick={onHold}
        disabled={!canHold || status !== 'playing'}
        aria-label="Hold shape"
        className="px-2.5 py-1.5 rounded-[10px] bg-[#F2E5CB] border border-[#321E14]/35 text-[10px] text-[#321E14] disabled:opacity-50 cursor-pointer whitespace-nowrap"
        style={{ fontFamily: 'var(--font-present)' }}
      >
        hold {heldType ? `· ${TETROMINOES[heldType].symbol}` : ''}
      </button>

      <div
        className="flex items-center gap-2 text-[11px] text-[#321E14] tabular-nums"
        style={{ fontFamily: 'var(--font-present)' }}
      >
        <span className="font-medium">{score.toLocaleString()}</span>
        <span className="text-[#5F493C]">·</span>
        <span className="text-[#5F493C]">{lines}L</span>
        <span className="text-[#5F493C]">·</span>
        <span className="text-[#321E14]">
          next {nextType ? TETROMINOES[nextType].symbol : ''}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Settings"
          className="px-2 py-1.5 rounded-[10px] bg-[#F2E5CB] border border-[#321E14]/35 text-[10px] text-[#321E14] cursor-pointer"
          style={{ fontFamily: 'var(--font-present)' }}
        >
          ⚙
        </button>
        <button
          type="button"
          onClick={onTogglePause}
          aria-label={status === 'paused' ? 'Resume' : 'Pause'}
          className="px-2.5 py-1.5 rounded-[10px] bg-[#F2E5CB] border border-[#321E14]/35 text-[10px] text-[#321E14] cursor-pointer"
          style={{ fontFamily: 'var(--font-present)' }}
        >
          {status === 'paused' ? '▶' : `P${level}`}
        </button>
      </div>
    </div>
  );
}

interface MobileControlsProps {
  status: GameStatus;
  isLandscapeMobile: boolean;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onRotate: () => void;
  onSoftDrop: () => void;
  onHardDrop: () => void;
  onHold: () => void;
  onTogglePause: () => void;
  onWakeAudio: () => void;
}

export function MobileControls({
  status,
  isLandscapeMobile,
  onMoveLeft,
  onMoveRight,
  onRotate,
  onSoftDrop,
  onHardDrop,
  onHold,
  onTogglePause,
  onWakeAudio,
}: MobileControlsProps) {
  const timersRef = useRef<{
    timeout?: ReturnType<typeof setTimeout>;
    interval?: ReturnType<typeof setInterval>;
  }>({});

  const stopRepeat = () => {
    if (timersRef.current.timeout) clearTimeout(timersRef.current.timeout);
    if (timersRef.current.interval) clearInterval(timersRef.current.interval);
    timersRef.current = {};
  };

  useEffect(() => () => stopRepeat(), []);

  const startRepeat = (fn: () => void) => {
    stopRepeat();
    onWakeAudio();
    fn();
    timersRef.current.timeout = setTimeout(() => {
      timersRef.current.interval = setInterval(fn, 80);
    }, 220);
  };

  const btn =
    'h-[46px] bg-[#F2E5CB] text-[#321E14] border border-[#321E14]/40 rounded-[12px] cursor-pointer transition-transform duration-150 flex items-center justify-center select-none touch-none active:bg-[#FAD282] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#321E14]';

  if (isLandscapeMobile) {
    return (
      <div className="flex flex-col gap-2 w-[112px]" aria-label="Landscape touch controls">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            aria-label="Shift left"
            className={`${btn} w-full text-[15px]`}
            onPointerDown={(e) => {
              e.preventDefault();
              startRepeat(onMoveLeft);
            }}
            onPointerUp={stopRepeat}
            onPointerLeave={stopRepeat}
            onPointerCancel={stopRepeat}
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Shift right"
            className={`${btn} w-full text-[15px]`}
            onPointerDown={(e) => {
              e.preventDefault();
              startRepeat(onMoveRight);
            }}
            onPointerUp={stopRepeat}
            onPointerLeave={stopRepeat}
            onPointerCancel={stopRepeat}
          >
            →
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            aria-label="Rotate shape"
            className={`${btn} w-full text-[15px]`}
            onClick={() => {
              onWakeAudio();
              onRotate();
            }}
          >
            ↑
          </button>
          <button
            type="button"
            aria-label="Soften drop"
            className={`${btn} w-full text-[15px]`}
            onPointerDown={(e) => {
              e.preventDefault();
              startRepeat(onSoftDrop);
            }}
            onPointerUp={stopRepeat}
            onPointerLeave={stopRepeat}
            onPointerCancel={stopRepeat}
          >
            ↓
          </button>
        </div>
        <button
          type="button"
          aria-label="Release hard drop"
          className={`${btn} w-full text-[11px] italic bg-[#F15F57] text-[#321E14] border-[#321E14] font-medium`}
          style={{ fontFamily: 'var(--font-voice)' }}
          onClick={() => {
            onWakeAudio();
            onHardDrop();
          }}
        >
          release
        </button>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            aria-label="Hold shape"
            className={`${btn} w-full text-[11px] bg-[#F5CAD9]`}
            onClick={() => {
              onWakeAudio();
              onHold();
            }}
          >
            hold
          </button>
          <button
            type="button"
            aria-label="Pause"
            className={`${btn} w-full text-[11px]`}
            onClick={() => {
              onWakeAudio();
              onTogglePause();
            }}
          >
            {status === 'paused' ? 'play' : 'pause'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="hidden max-md:flex flex-col gap-2 items-center mt-2.5 w-full"
      aria-label="Touch controls"
    >
      <div className="grid grid-cols-4 gap-2 w-full max-w-[270px]">
        <button
          type="button"
          aria-label="Hold shape"
          className={`${btn} text-[11px] bg-[#F5CAD9]`}
          style={{ fontFamily: 'var(--font-present)' }}
          onClick={() => {
            onWakeAudio();
            onHold();
          }}
        >
          hold
        </button>
        <button
          type="button"
          aria-label="Rotate shape"
          className={`${btn} text-[15px]`}
          style={{ fontFamily: 'var(--font-present)' }}
          onClick={() => {
            onWakeAudio();
            onRotate();
          }}
        >
          ↑
        </button>
        <button
          type="button"
          aria-label="Release hard drop"
          className={`${btn} col-span-2 text-[11px] italic bg-[#F15F57] text-[#321E14] border-[#321E14] font-medium`}
          style={{ fontFamily: 'var(--font-voice)' }}
          onClick={() => {
            onWakeAudio();
            onHardDrop();
          }}
        >
          — release —
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 w-full max-w-[210px]">
        <button
          type="button"
          aria-label="Shift left"
          className={`${btn} text-[16px]`}
          style={{ fontFamily: 'var(--font-present)' }}
          onPointerDown={(e) => {
            e.preventDefault();
            startRepeat(onMoveLeft);
          }}
          onPointerUp={stopRepeat}
          onPointerLeave={stopRepeat}
          onPointerCancel={stopRepeat}
        >
          ←
        </button>
        <button
          type="button"
          aria-label="Soften drop"
          className={`${btn} text-[16px]`}
          style={{ fontFamily: 'var(--font-present)' }}
          onPointerDown={(e) => {
            e.preventDefault();
            startRepeat(onSoftDrop);
          }}
          onPointerUp={stopRepeat}
          onPointerLeave={stopRepeat}
          onPointerCancel={stopRepeat}
        >
          ↓
        </button>
        <button
          type="button"
          aria-label="Shift right"
          className={`${btn} text-[16px]`}
          style={{ fontFamily: 'var(--font-present)' }}
          onPointerDown={(e) => {
            e.preventDefault();
            startRepeat(onMoveRight);
          }}
          onPointerUp={stopRepeat}
          onPointerLeave={stopRepeat}
          onPointerCancel={stopRepeat}
        >
          →
        </button>
      </div>
    </div>
  );
}
