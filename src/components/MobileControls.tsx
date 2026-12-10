import { useCallback, useEffect, useRef } from 'react';
import type {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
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
  isCompactWidth?: boolean;
  isCompactHeight?: boolean;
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
  isCompactWidth = false,
  isCompactHeight = false,
  onHold,
  onTogglePause,
  onOpenSettings,
}: MobileHudProps) {
  return (
    <div
      className={`hidden max-md:flex items-center justify-between gap-1.5 w-full ${
        isCompactHeight ? 'mb-1.5' : 'mb-2'
      }`}
    >
      <button
        type="button"
        onClick={(e) => {
          e.currentTarget.blur();
          onHold();
        }}
        disabled={!canHold || status !== 'playing'}
        aria-label="Hold shape"
        className={`${
          isCompactWidth ? 'px-2 text-[9.5px]' : 'px-2.5 text-[10px]'
        } py-1.5 rounded-[10px] bg-[#F2E5CB] border border-[#321E14]/35 text-[#321E14] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0`}
        style={{ fontFamily: 'var(--font-present)' }}
      >
        hold {heldType ? `· ${TETROMINOES[heldType].symbol}` : ''}
      </button>

      <div
        className={`flex items-center ${
          isCompactWidth ? 'gap-1 text-[10px]' : 'gap-2 text-[11px]'
        } text-[#321E14] tabular-nums min-w-0 truncate`}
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

      <div className="flex items-center gap-1 shrink-0">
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
          className="px-2 py-1.5 rounded-[10px] bg-[#F2E5CB] border border-[#321E14]/35 text-[10px] text-[#321E14] cursor-pointer"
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
  isCompactWidth?: boolean;
  isCompactHeight?: boolean;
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
  isCompactWidth = false,
  isCompactHeight = false,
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
  const activePointerRef = useRef<{
    pointerId: number;
    target: HTMLButtonElement;
  } | null>(null);
  const lastPointerUpAtRef = useRef<WeakMap<HTMLButtonElement, number>>(new WeakMap());
  const windowCleanupRef = useRef<(() => void) | null>(null);

  const stopRepeat = useCallback((pointerId?: number) => {
    if (
      pointerId !== undefined &&
      activePointerRef.current !== null &&
      pointerId !== activePointerRef.current.pointerId
    ) {
      return;
    }

    if (timersRef.current.timeout) clearTimeout(timersRef.current.timeout);
    if (timersRef.current.interval) clearInterval(timersRef.current.interval);
    timersRef.current = {};

    if (activePointerRef.current) {
      const { pointerId: activeId, target } = activePointerRef.current;
      activePointerRef.current = null;
      lastPointerUpAtRef.current.set(target, performance.now());
      try {
        if (target.hasPointerCapture?.(activeId)) {
          target.releasePointerCapture(activeId);
        }
      } catch {
        // Ignore if pointer capture was already released by the browser
      }
    }

    if (windowCleanupRef.current) {
      windowCleanupRef.current();
      windowCleanupRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (status !== 'playing') {
      stopRepeat();
    }
  }, [status, stopRepeat]);

  useEffect(() => () => stopRepeat(), [stopRepeat]);

  const startRepeat = useCallback(
    (e: ReactPointerEvent<HTMLButtonElement>, fn: () => void) => {
      if (status !== 'playing') {
        return;
      }
      if (e.pointerType === 'mouse' && e.button !== 0) {
        return;
      }
      e.preventDefault();
      stopRepeat();

      const target = e.currentTarget;
      const pointerId = e.pointerId;
      activePointerRef.current = { pointerId, target };

      try {
        target.setPointerCapture?.(pointerId);
      } catch {
        // Fallback to window listeners below if pointer capture is unavailable
      }

      const handleGlobalPointerEnd = (ev: globalThis.PointerEvent) => {
        if (ev.pointerId === pointerId) {
          stopRepeat(pointerId);
        }
      };
      const handleGlobalBlurOrHide = () => {
        stopRepeat();
      };
      const handleVisibilityChange = () => {
        if (document.hidden) {
          stopRepeat();
        }
      };

      window.addEventListener('pointerup', handleGlobalPointerEnd, true);
      window.addEventListener('pointercancel', handleGlobalPointerEnd, true);
      window.addEventListener('blur', handleGlobalBlurOrHide);
      document.addEventListener('visibilitychange', handleVisibilityChange);

      windowCleanupRef.current = () => {
        window.removeEventListener('pointerup', handleGlobalPointerEnd, true);
        window.removeEventListener('pointercancel', handleGlobalPointerEnd, true);
        window.removeEventListener('blur', handleGlobalBlurOrHide);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      };

      onWakeAudio();
      fn();
      timersRef.current.timeout = setTimeout(() => {
        timersRef.current.interval = setInterval(fn, 80);
      }, 220);
    },
    [onWakeAudio, status, stopRepeat]
  );

  const repeatHandlers = (fn: () => void) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => startRepeat(e, fn),
    onPointerUp: (e: ReactPointerEvent<HTMLButtonElement>) => stopRepeat(e.pointerId),
    onPointerCancel: (e: ReactPointerEvent<HTMLButtonElement>) => stopRepeat(e.pointerId),
    onLostPointerCapture: (e: ReactPointerEvent<HTMLButtonElement>) => stopRepeat(e.pointerId),
    onPointerLeave: (e: ReactPointerEvent<HTMLButtonElement>) => {
      if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        stopRepeat(e.pointerId);
      }
    },
    onClick: (e: ReactMouseEvent<HTMLButtonElement>) => {
      if (status !== 'playing') {
        return;
      }
      const lastUpAt = lastPointerUpAtRef.current.get(e.currentTarget) ?? -Infinity;
      const fromRecentPointer = performance.now() - lastUpAt < 120;
      if (e.detail > 0 || fromRecentPointer) {
        if (e.detail > 0) {
          e.currentTarget.blur();
        }
        return;
      }
      onWakeAudio();
      fn();
    },
    onBlur: () => stopRepeat(),
    onContextMenu: (e: React.MouseEvent<HTMLButtonElement>) => e.preventDefault(),
  });

  const gameplayDisabled = status !== 'playing';
  const btn =
    'min-h-[48px] h-[48px] bg-[#F2E5CB] text-[#321E14] border border-[#321E14]/40 rounded-[12px] cursor-pointer disabled:opacity-45 disabled:cursor-default transition-transform duration-150 flex items-center justify-center select-none touch-none active:bg-[#FAD282] active:scale-95 focus-visible:outline-2 focus-visible:outline-[#321E14]';

  if (isLandscapeMobile) {
    return (
      <div
        role="group"
        className={`flex flex-col gap-1.5 ${isCompactWidth ? 'w-[96px]' : 'w-[112px]'} shrink-0`}
        aria-label="Landscape touch controls"
      >
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={gameplayDisabled}
            aria-label="Shift left"
            className={`${btn} w-full text-[15px]`}
            {...repeatHandlers(onMoveLeft)}
          >
            ←
          </button>
          <button
            type="button"
            disabled={gameplayDisabled}
            aria-label="Shift right"
            className={`${btn} w-full text-[15px]`}
            {...repeatHandlers(onMoveRight)}
          >
            →
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={gameplayDisabled}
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
            disabled={gameplayDisabled}
            aria-label="Soften drop"
            className={`${btn} w-full text-[15px]`}
            {...repeatHandlers(onSoftDrop)}
          >
            ↓
          </button>
        </div>
        <button
          type="button"
          disabled={gameplayDisabled}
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
            disabled={gameplayDisabled}
            aria-label="Hold shape"
            className={`${btn} w-full text-[11px] bg-[#F5CAD9]`}
            onClick={(e) => {
              e.currentTarget.blur();
              onWakeAudio();
              onHold();
            }}
          >
            hold
          </button>
          <button
            type="button"
            disabled={status === 'gameover'}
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
      role="group"
      className={`hidden max-md:flex flex-col ${
        isCompactHeight ? 'gap-1.5 mt-2' : 'gap-2 mt-2.5'
      } items-center w-full`}
      aria-label="Touch controls"
    >
      <div className="grid grid-cols-4 gap-2 w-full max-w-[270px]">
        <button
          type="button"
          disabled={gameplayDisabled}
          aria-label="Hold shape"
          className={`${btn} text-[11px] bg-[#F5CAD9]`}
          style={{ fontFamily: 'var(--font-present)' }}
          onClick={(e) => {
            e.currentTarget.blur();
            onWakeAudio();
            onHold();
          }}
        >
          hold
        </button>
        <button
          type="button"
          disabled={gameplayDisabled}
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
          disabled={gameplayDisabled}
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
          disabled={gameplayDisabled}
          aria-label="Shift left"
          className={`${btn} text-[16px]`}
          style={{ fontFamily: 'var(--font-present)' }}
          {...repeatHandlers(onMoveLeft)}
        >
          ←
        </button>
        <button
          type="button"
          disabled={gameplayDisabled}
          aria-label="Soften drop"
          className={`${btn} text-[16px]`}
          style={{ fontFamily: 'var(--font-present)' }}
          {...repeatHandlers(onSoftDrop)}
        >
          ↓
        </button>
        <button
          type="button"
          disabled={gameplayDisabled}
          aria-label="Shift right"
          className={`${btn} text-[16px]`}
          style={{ fontFamily: 'var(--font-present)' }}
          {...repeatHandlers(onMoveRight)}
        >
          →
        </button>
      </div>
    </div>
  );
}
