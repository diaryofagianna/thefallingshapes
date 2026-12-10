import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, TouchEvent } from 'react';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  PIECE_SYMBOLS_BY_COLOR,
} from '../game/engine';
import {
  buildShareScoreText,
  shareScoreText,
  type ShareOutcome,
} from '../utils/shareScore';
import type {
  BoardGrid,
  GameMode,
  GameStatus,
  ParticleItem,
  Piece,
  ScoreEntry,
  ScorePopupItem,
} from '../game/types';

interface GameBoardProps {
  board: BoardGrid;
  currentPiece: Piece | null;
  ghostPiece: Piece | null;
  ghostEnabled: boolean;
  isGrounded: boolean;
  patternOverlay: boolean;
  cellSize: number;
  clearingRows: number[];
  spawnCells: Set<string>;
  landCells: Set<string>;
  particles: ParticleItem[];
  scorePopups: ScorePopupItem[];
  status: GameStatus;
  mode: GameMode;
  score: number;
  lines: number;
  maxCombo: number;
  leaderboard: ScoreEntry[];
  newestScoreDate: number | null;
  onRestart: () => void;
  onResume: () => void;
  onOpenSettings: () => void;
  onGoHome: () => void;
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
  onSwipeDown: () => void;
  onSwipeUp: () => void;
  onWakeAudio?: () => void;
}

export function GameBoard({
  board,
  currentPiece,
  ghostPiece,
  ghostEnabled,
  isGrounded,
  patternOverlay,
  cellSize,
  clearingRows,
  spawnCells,
  landCells,
  particles,
  scorePopups,
  status,
  mode,
  score,
  lines,
  maxCombo,
  leaderboard,
  newestScoreDate,
  onRestart,
  onResume,
  onOpenSettings,
  onGoHome,
  onSwipeLeft,
  onSwipeRight,
  onSwipeDown,
  onSwipeUp,
  onWakeAudio,
}: GameBoardProps) {
  const touchStartRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const shareTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resumeBtnRef = useRef<HTMLButtonElement>(null);
  const playAgainBtnRef = useRef<HTMLButtonElement>(null);
  const prevStatusRef = useRef<GameStatus>(status);
  const [shareState, setShareState] = useState<'idle' | ShareOutcome>('idle');
  const [manualShareText, setManualShareText] = useState<string | null>(null);
  const clearingSet = new Set(clearingRows);

  useEffect(() => {
    const prevStatus = prevStatusRef.current;
    prevStatusRef.current = status;
    if (status !== 'gameover') {
      if (shareTimeoutRef.current) {
        clearTimeout(shareTimeoutRef.current);
        shareTimeoutRef.current = null;
      }
      setShareState('idle');
      setManualShareText(null);
    }
    if (status === 'paused' && prevStatus !== 'paused') {
      resumeBtnRef.current?.focus();
    } else if (status === 'gameover' && prevStatus !== 'gameover') {
      playAgainBtnRef.current?.focus();
    } else if (
      status === 'playing' &&
      (prevStatus === 'paused' || prevStatus === 'gameover')
    ) {
      resumeBtnRef.current?.blur();
      playAgainBtnRef.current?.blur();
      if (
        document.activeElement instanceof HTMLElement &&
        (document.activeElement.closest('[data-testid="pause-indicator"]') ||
          document.activeElement.closest('[data-testid="gameover-overlay"]'))
      ) {
        document.activeElement.blur();
      }
    }
  }, [status]);

  useEffect(
    () => () => {
      if (shareTimeoutRef.current) {
        clearTimeout(shareTimeoutRef.current);
      }
    },
    []
  );

  const activeMap = new Map<string, string>();
  if (currentPiece) {
    for (let py = 0; py < currentPiece.shape.length; py++) {
      for (let px = 0; px < currentPiece.shape[py].length; px++) {
        if (currentPiece.shape[py][px]) {
          const bx = currentPiece.x + px;
          const by = currentPiece.y + py;
          if (by >= 0 && by < BOARD_HEIGHT && bx >= 0 && bx < BOARD_WIDTH) {
            activeMap.set(`${by},${bx}`, currentPiece.color);
          }
        }
      }
    }
  }

  const ghostSet = new Set<string>();
  if (ghostEnabled && ghostPiece && currentPiece && ghostPiece.y > currentPiece.y) {
    for (let py = 0; py < ghostPiece.shape.length; py++) {
      for (let px = 0; px < ghostPiece.shape[py].length; px++) {
        if (ghostPiece.shape[py][px]) {
          const bx = ghostPiece.x + px;
          const by = ghostPiece.y + py;
          if (by >= 0 && by < BOARD_HEIGHT && bx >= 0 && bx < BOARD_WIDTH) {
            ghostSet.add(`${by},${bx}`);
          }
        }
      }
    }
  }

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (status !== 'playing' || e.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    onWakeAudio?.();
    const touch = e.touches[0];
    touchStartRef.current = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const tracked = touchStartRef.current;
    touchStartRef.current = null;
    if (!tracked || status !== 'playing') return;

    const touch = Array.from(e.changedTouches).find(
      (item) => item.identifier === tracked.id
    );
    if (!touch) return;

    const dx = touch.clientX - tracked.x;
    const dy = touch.clientY - tracked.y;

    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 25) onSwipeRight();
      else if (dx < -25) onSwipeLeft();
    } else {
      if (dy > 25) onSwipeDown();
      else if (dy < -25) onSwipeUp();
    }
  };

  const handleTouchCancel = () => {
    touchStartRef.current = null;
  };

  const handleShare = async () => {
    if (shareTimeoutRef.current) {
      clearTimeout(shareTimeoutRef.current);
      shareTimeoutRef.current = null;
    }
    const text = buildShareScoreText({ mode, score, lines, maxCombo });
    const outcome = await shareScoreText(text);
    setShareState(outcome);
    if (outcome === 'manual') {
      setManualShareText(text);
    } else {
      setManualShareText(null);
      if (outcome === 'shared' || outcome === 'copied') {
        shareTimeoutRef.current = setTimeout(() => {
          shareTimeoutRef.current = null;
          setShareState('idle');
        }, 2200);
      }
    }
  };

  return (
    <div
      className="relative rounded-[14px] p-[6px] border border-[#321E14]/35 bg-[#F2E5CB]"
      data-testid="board-container"
    >
      <div
        id="game-board"
        data-testid="game-board"
        className="board-grid touch-none select-none"
        style={{ '--cell-size': `${cellSize}px` } as CSSProperties}
        role="img"
        aria-hidden={status === 'paused' || status === 'gameover'}
        aria-label={`Falling shapes board, ${mode} mode, ${score.toLocaleString()} points, ${lines} lines`}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
      >
        {Array.from({ length: BOARD_HEIGHT * BOARD_WIDTH }, (_, index) => {
          const y = Math.floor(index / BOARD_WIDTH);
          const x = index % BOARD_WIDTH;
          const key = `${y},${x}`;
          const boardColor = board[y][x];
          const activeColor = activeMap.get(key);
          const isGhost = !boardColor && !activeColor && ghostSet.has(key);
          const isClearing = clearingSet.has(y);
          const isSpawn = spawnCells.has(key);
          const isLand = landCells.has(key);

          const classes = ['cell'];
          const renderedColor = activeColor || boardColor || null;
          if (renderedColor) {
            classes.push('filled', renderedColor);
            if (activeColor && isGrounded) {
              classes.push('grounded');
            }
          } else if (isGhost) {
            classes.push('ghost');
          }
          if (isSpawn) classes.push('spawn');
          if (isLand) classes.push('land');
          if (isClearing) classes.push('clearing');

          return (
            <div key={key} className={classes.join(' ')}>
              {patternOverlay && renderedColor
                ? PIECE_SYMBOLS_BY_COLOR[renderedColor]
                : null}
            </div>
          );
        })}
      </div>

      {/* Particles */}
      {particles.map((particle) => (
        <div
          key={particle.id}
          className="particle"
          style={
            {
              left: `${particle.leftPct}%`,
              top: `${particle.topPct}%`,
              backgroundColor: particle.color,
              '--tx': `${particle.tx}px`,
              '--ty': `${particle.ty}px`,
              '--dur': `${particle.durationSec}s`,
            } as CSSProperties
          }
        />
      ))}

      {/* Score popups */}
      {scorePopups.map((popup) => (
        <div
          key={popup.id}
          className={`score-popup ${popup.isSpecial ? 'tetris' : ''}`}
          style={{
            left: `${popup.leftPct}%`,
            top: `${popup.topPct}%`,
          }}
        >
          +{popup.points.toLocaleString()}
          {popup.label ? ` · ${popup.label}` : ''}
        </div>
      ))}

      {/* Pause Modal Overlay */}
      <div
        data-testid="pause-indicator"
        role="dialog"
        aria-modal={status === 'paused'}
        aria-hidden={status !== 'paused'}
        aria-labelledby="pause-overlay-title"
        className={`absolute inset-0 rounded-[14px] bg-[#FAF0DC]/95 flex flex-col items-center p-4 z-10 transition-opacity duration-200 overflow-y-auto ${
          status === 'paused'
            ? 'opacity-100 pointer-events-auto visible'
            : 'opacity-0 pointer-events-none invisible'
        }`}
      >
        <div className="my-auto flex flex-col items-center gap-3 w-full">
          <div
            id="pause-overlay-title"
            style={{
              fontFamily: 'var(--font-whisper)',
              fontSize: '34px',
              color: 'var(--reading-ink)',
            }}
          >
            en pause
          </div>
          <p
            className="text-[12px] italic text-[#5F493C]"
            style={{ fontFamily: 'var(--font-voice)' }}
          >
            take a quiet breath
          </p>
          <div className="flex flex-col gap-2 w-full max-w-[170px] mt-1">
            <button
              ref={resumeBtnRef}
              type="button"
              disabled={status !== 'paused'}
              onClick={onResume}
              className="px-4 py-2 rounded-[10px] text-[13px] bg-[#F15F57] text-[#321E14] border border-[#321E14] font-medium hover:bg-[#FAB4B4] transition-colors cursor-pointer whitespace-nowrap"
              style={{ fontFamily: 'var(--font-voice)' }}
            >
              resume
            </button>
            <button
              type="button"
              disabled={status !== 'paused'}
              onClick={onOpenSettings}
              className="px-4 py-2 rounded-[10px] text-[12px] border border-[#321E14]/35 text-[#321E14] hover:bg-[#F2E5CB] transition-colors cursor-pointer whitespace-nowrap"
              style={{ fontFamily: 'var(--font-voice)' }}
            >
              settings
            </button>
            <button
              type="button"
              disabled={status !== 'paused'}
              onClick={onGoHome}
              className="px-4 py-2 rounded-[10px] text-[12px] text-[#5F493C] hover:text-[#321E14] transition-colors cursor-pointer whitespace-nowrap"
              style={{ fontFamily: 'var(--font-voice)' }}
            >
              return home
            </button>
          </div>
        </div>
      </div>

      {/* Game Over Overlay */}
      <div
        data-testid="gameover-overlay"
        role="dialog"
        aria-modal={status === 'gameover'}
        aria-hidden={status !== 'gameover'}
        aria-labelledby="gameover-overlay-title"
        className={`absolute inset-0 rounded-[14px] bg-[#FAF0DC]/96 flex flex-col items-center p-4 z-10 transition-opacity duration-300 overflow-y-auto ${
          status === 'gameover'
            ? 'opacity-100 pointer-events-auto visible'
            : 'opacity-0 pointer-events-none invisible'
        }`}
      >
        <div className="my-auto flex flex-col items-center gap-2.5 w-full">
        <div
          id="gameover-overlay-title"
          className="leading-none"
          style={{
            fontFamily: 'var(--font-memory)',
            fontSize: '42px',
            color: 'var(--reading-ink)',
          }}
        >
          the end
        </div>
        <div
          className="italic text-center text-[12px]"
          style={{
            fontFamily: 'var(--font-voice)',
            color: 'var(--reading-ink-muted)',
          }}
        >
          even falling shapes find rest eventually
        </div>
        <div className="w-16 h-px bg-[#321E14]/20" />

        <div className="text-center">
          <div
            className="text-[9px] uppercase tracking-[0.15em]"
            style={{
              fontFamily: 'var(--font-present)',
              color: 'var(--reading-ink-muted)',
            }}
          >
            {mode} · final score
          </div>
          <div
            data-testid="final-score"
            className="text-[32px] font-normal leading-tight tabular-nums"
            style={{
              fontFamily: 'var(--font-archive)',
              color: 'var(--reading-ink)',
            }}
          >
            {score.toLocaleString()}
          </div>
          <div
            className="text-[10px] text-[#5F493C] tabular-nums"
            style={{ fontFamily: 'var(--font-present)' }}
          >
            {lines} lines{maxCombo >= 2 ? ` · ${maxCombo}× combo` : ''}
          </div>
        </div>

        <div className="w-full max-w-[210px]">
          <div
            className="text-[9px] uppercase tracking-[0.15em] text-center mb-1.5"
            style={{
              fontFamily: 'var(--font-present)',
              color: 'var(--reading-ink-muted)',
            }}
          >
            hall of grace · {mode}
          </div>
          <div
            data-testid="leaderboard-list"
            role="list"
            aria-label={`Hall of grace ${mode} leaderboard`}
            className="flex flex-col gap-0.5"
          >
            {leaderboard.map((entry, idx) => {
              const isNew = newestScoreDate !== null && entry.date === newestScoreDate;
              return (
                <div
                  key={`${entry.date}-${idx}`}
                  role="listitem"
                  className={`lb-row flex justify-between items-center px-[10px] py-[4px] rounded-[8px] text-[13px] ${
                    idx === 0
                      ? 'bg-[#FAD282]/45 text-[#321E14] border border-[#321E14]/25'
                      : 'text-[#5F493C]'
                  } ${isNew ? 'new-entry' : ''}`}
                  style={{ fontFamily: 'var(--font-archive)' }}
                >
                  <span
                    className="text-[9px] w-[18px] tabular-nums"
                    style={{
                      fontFamily: 'var(--font-present)',
                      color: 'var(--reading-ink)',
                    }}
                  >
                    {idx + 1}
                  </span>
                  <span className="text-[15px] tabular-nums font-medium">
                    {entry.score.toLocaleString()}
                  </span>
                  <span
                    className="text-[9px] tabular-nums"
                    style={{
                      fontFamily: 'var(--font-present)',
                      color: 'var(--reading-ink-muted)',
                    }}
                  >
                    {entry.lines}L
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
          <button
            ref={playAgainBtnRef}
            type="button"
            data-start="true"
            onClick={onRestart}
            disabled={status !== 'gameover'}
            className="px-4 py-2 rounded-[10px] text-[13px] cursor-pointer transition-all duration-200 bg-[#F15F57] text-[#321E14] border border-[#321E14] font-medium hover:bg-[#FAB4B4] focus-visible:outline-2 focus-visible:outline-[#321E14] whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-voice)' }}
          >
            begin again
          </button>
          <button
            type="button"
            onClick={() => void handleShare()}
            disabled={status !== 'gameover'}
            className="px-3 py-2 rounded-[10px] text-[11px] border border-[#321E14]/35 text-[#321E14] hover:bg-[#F2E5CB] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-present)' }}
          >
            {shareState === 'shared'
              ? 'shared'
              : shareState === 'copied'
                ? 'copied'
                : shareState === 'manual'
                  ? 'copy below'
                  : 'share score'}
          </button>
          <button
            type="button"
            onClick={onGoHome}
            disabled={status !== 'gameover'}
            className="px-3 py-2 rounded-[10px] text-[12px] text-[#5F493C] hover:text-[#321E14] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-voice)' }}
          >
            home
          </button>
        </div>

        {status === 'gameover' && manualShareText && (
          <div className="w-full max-w-[264px] mt-0.5">
            <label
              htmlFor="manual-share-summary"
              className="block text-[9px] text-center text-[#5F493C] mb-1"
              style={{ fontFamily: 'var(--font-present)' }}
            >
              clipboard unavailable — select &amp; copy:
            </label>
            <textarea
              id="manual-share-summary"
              readOnly
              rows={5}
              value={manualShareText}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded-[8px] border border-[#321E14]/30 bg-[#F2E5CB] p-2 text-[10px] leading-snug text-[#321E14] resize-none"
              style={{ fontFamily: 'var(--font-present)' }}
            />
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
