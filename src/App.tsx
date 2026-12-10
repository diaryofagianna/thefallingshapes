import { useCallback, useEffect, useRef, useState } from 'react';
import { Atmosphere } from './components/Atmosphere';
import { GameBoard } from './components/GameBoard';
import { GuideModal } from './components/GuideModal';
import { MobileControls, MobileTopHud } from './components/MobileControls';
import { OfflineBanner } from './components/OfflineBanner';
import { PoeticFooter } from './components/PoeticFooter';
import { SettingsModal } from './components/SettingsModal';
import { SidePanel } from './components/SidePanel';
import { StatsModal } from './components/StatsModal';
import { TitleScreen } from './components/TitleScreen';
import { AudioEngine } from './game/audio';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  HARD_DROP_POINTS,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  PIECE_COLORS,
  SOFT_DROP_POINTS,
  calculateClearMetrics,
  calculateGhostPiece,
  checkCollision,
  createEmptyBoard,
  createPiece,
  findFullRows,
  getDropInterval,
  isPieceGrounded,
  mergePiece,
  performHold,
  refillQueue,
  removeClearedRows,
  tryRotateSRS,
} from './game/engine';
import {
  getBestScore,
  getSavedScores,
  loadSettings,
  loadStats,
  recordGameStats,
  saveNewScore,
  saveSettings,
} from './game/scoreStore';
import type {
  BoardGrid,
  GameMode,
  GameSettings,
  GameStats,
  GameStatus,
  ParticleItem,
  Piece,
  ScoreEntry,
  ScorePopupItem,
  TetrominoType,
} from './game/types';
import { useAdaptiveCellSize } from './hooks/useAdaptiveCellSize';

function collectPieceKeys(piece: Piece): Set<string> {
  const keys = new Set<string>();
  for (let py = 0; py < piece.shape.length; py++) {
    for (let px = 0; px < piece.shape[py].length; px++) {
      if (piece.shape[py][px]) {
        const bx = piece.x + px;
        const by = piece.y + py;
        if (by >= 0 && by < BOARD_HEIGHT && bx >= 0 && bx < BOARD_WIDTH) {
          keys.add(`${by},${bx}`);
        }
      }
    }
  }
  return keys;
}

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const initialSettings = useRef<GameSettings>(loadSettings());
  const audioRef = useRef<AudioEngine | null>(null);
  if (!audioRef.current) {
    audioRef.current = new AudioEngine();
    audioRef.current.enabled = initialSettings.current.soundEnabled;
    audioRef.current.volume = initialSettings.current.volume;
  }

  const { cellSize, isLandscapeMobile } = useAdaptiveCellSize();

  // Simulation refs
  const bagRef = useRef<TetrominoType[]>([]);
  const queueRef = useRef<TetrominoType[]>([]);
  const ensureQueue = useCallback((): TetrominoType[] => {
    const refilled = refillQueue(queueRef.current, bagRef.current, 5);
    queueRef.current = refilled.queue;
    bagRef.current = refilled.bag;
    return queueRef.current;
  }, []);

  const popNextType = useCallback((): TetrominoType => {
    const q = ensureQueue();
    const next = q.shift()!;
    const refilled = refillQueue(q, bagRef.current, 5);
    queueRef.current = refilled.queue;
    bagRef.current = refilled.bag;
    return next;
  }, [ensureQueue]);

  const boardRef = useRef<BoardGrid>(createEmptyBoard());
  const currentPieceRef = useRef<Piece | null>(null);
  const heldTypeRef = useRef<TetrominoType | null>(null);
  const canHoldRef = useRef<boolean>(true);
  const modeRef = useRef<GameMode>('marathon');
  const statusRef = useRef<GameStatus>(shouldAutostart() ? 'playing' : 'title');
  const clearingRef = useRef<boolean>(false);

  const scoreRef = useRef<number>(0);
  const linesRef = useRef<number>(0);
  const levelRef = useRef<number>(initialSettings.current.startLevel);
  const comboRef = useRef<number>(0);
  const maxComboRef = useRef<number>(0);
  const backToBackRef = useRef<boolean>(false);
  const sessionStartMsRef = useRef<number>(Date.now());

  const dropIntervalRef = useRef<number>(
    getDropInterval(initialSettings.current.startLevel, 'marathon')
  );
  const dropCounterRef = useRef<number>(0);
  const lockTimerRef = useRef<number>(0);
  const lockResetsRef = useRef<number>(0);

  const effectIdRef = useRef<number>(1);
  const activeTimeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  // React UI state
  const [settings, setSettings] = useState<GameSettings>(initialSettings.current);
  const settingsRef = useRef<GameSettings>(initialSettings.current);
  const [stats, setStats] = useState<GameStats>(() => loadStats());

  const [mode, setMode] = useState<GameMode>('marathon');
  const [status, setStatus] = useState<GameStatus>(statusRef.current);
  const [board, setBoard] = useState<BoardGrid>(boardRef.current);
  const [currentPiece, setCurrentPiece] = useState<Piece | null>(null);
  const [ghostPiece, setGhostPiece] = useState<Piece | null>(null);
  const [isGrounded, setIsGrounded] = useState<boolean>(false);
  const [heldType, setHeldType] = useState<TetrominoType | null>(null);
  const [canHold, setCanHold] = useState<boolean>(true);
  const [nextQueue, setNextQueue] = useState<TetrominoType[]>(() => ensureQueue());

  const [score, setScore] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(() => getBestScore('marathon'));
  const [level, setLevel] = useState<number>(initialSettings.current.startLevel);
  const [lines, setLines] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);
  const [backToBack, setBackToBack] = useState<boolean>(false);

  const [clearingRows, setClearingRows] = useState<number[]>([]);
  const [spawnCells, setSpawnCells] = useState<Set<string>>(() => new Set());
  const [landCells, setLandCells] = useState<Set<string>>(() => new Set());
  const [particles, setParticles] = useState<ParticleItem[]>([]);
  const [scorePopups, setScorePopups] = useState<ScorePopupItem[]>([]);
  const [levelFlashKey, setLevelFlashKey] = useState<number>(0);
  const [leaderboard, setLeaderboard] = useState<ScoreEntry[]>(() =>
    getSavedScores('marathon')
  );
  const [newestScoreDate, setNewestScoreDate] = useState<number | null>(null);

  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [guideOpen, setGuideOpen] = useState<boolean>(false);
  const [statsOpen, setStatsOpen] = useState<boolean>(false);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      activeTimeoutsRef.current.delete(id);
      fn();
    }, ms);
    activeTimeoutsRef.current.add(id);
    return id;
  }, []);

  const clearAllTimeouts = useCallback(() => {
    activeTimeoutsRef.current.forEach((id) => clearTimeout(id));
    activeTimeoutsRef.current.clear();
  }, []);

  const updateSettings = useCallback((next: GameSettings) => {
    settingsRef.current = next;
    setSettings(next);
    saveSettings(next);
    if (audioRef.current) {
      audioRef.current.enabled = next.soundEnabled;
      audioRef.current.volume = next.volume;
    }
  }, []);

  const syncPieceState = useCallback(() => {
    const piece = currentPieceRef.current;
    setCurrentPiece(piece);
    if (piece) {
      setGhostPiece(calculateGhostPiece(boardRef.current, piece));
      setIsGrounded(isPieceGrounded(boardRef.current, piece));
    } else {
      setGhostPiece(null);
      setIsGrounded(false);
    }
  }, []);

  const endGame = useCallback(() => {
    statusRef.current = 'gameover';
    setStatus('gameover');
    audioRef.current?.play('gameover');

    const elapsedSec = (Date.now() - sessionStartMsRef.current) / 1000;
    const updatedStats = recordGameStats({
      mode: modeRef.current,
      score: scoreRef.current,
      lines: linesRef.current,
      maxCombo: maxComboRef.current,
      durationSeconds: elapsedSec,
    });
    setStats(updatedStats);

    const { scores, newestDate } = saveNewScore(
      scoreRef.current,
      linesRef.current,
      levelRef.current,
      modeRef.current,
      maxComboRef.current
    );
    setLeaderboard(scores);
    setNewestScoreDate(newestDate);
    setBestScore(scores.length > 0 ? scores[0].score : scoreRef.current);
  }, []);

  const spawnNextPiece = useCallback(() => {
    const type = popNextType();
    setNextQueue([...queueRef.current]);
    const spawned = createPiece(type);

    if (checkCollision(boardRef.current, spawned)) {
      currentPieceRef.current = null;
      syncPieceState();
      endGame();
      return;
    }

    currentPieceRef.current = spawned;
    lockTimerRef.current = 0;
    lockResetsRef.current = 0;
    dropCounterRef.current = 0;
    syncPieceState();

    if (!settingsRef.current.reduceMotion) {
      const keys = collectPieceKeys(spawned);
      setSpawnCells(keys);
      scheduleTimeout(() => setSpawnCells(new Set()), 200);
    }
  }, [endGame, popNextType, scheduleTimeout, syncPieceState]);

  const lockAndAdvance = useCallback(() => {
    const piece = currentPieceRef.current;
    if (!piece) return;

    const merged = mergePiece(boardRef.current, piece);
    boardRef.current = merged;
    setBoard(merged);
    currentPieceRef.current = null;
    canHoldRef.current = true;
    setCanHold(true);
    lockTimerRef.current = 0;
    lockResetsRef.current = 0;
    syncPieceState();

    if (!settingsRef.current.reduceMotion) {
      const landed = collectPieceKeys(piece);
      setLandCells(landed);
      scheduleTimeout(() => setLandCells(new Set()), 250);
    }
    audioRef.current?.play('land');

    const fullRows = findFullRows(merged);
    if (fullRows.length === 0) {
      comboRef.current = 0;
      setCombo(0);
      spawnNextPiece();
      return;
    }

    clearingRef.current = true;
    setClearingRows(fullRows);

    if (!settingsRef.current.reduceMotion) {
      const newParticles: ParticleItem[] = [];
      fullRows.forEach((rowIdx) => {
        const rowColors = Array.from(
          new Set(merged[rowIdx].filter((c) => c !== 0))
        ).map((c) => PIECE_COLORS[c] || '#FAD282');
        for (let i = 0; i < 12; i++) {
          const id = effectIdRef.current++;
          newParticles.push({
            id,
            leftPct: 6 + Math.random() * 88,
            topPct: ((rowIdx + 0.5) / BOARD_HEIGHT) * 100,
            color: rowColors[i % rowColors.length] || '#F15F57',
            tx: (Math.random() - 0.5) * 120,
            ty: (Math.random() - 1.2) * 80,
            durationSec: 0.5 + Math.random() * 0.45,
          });
        }
      });
      setParticles((prev) => [...prev, ...newParticles]);
      const particleIds = new Set(newParticles.map((p) => p.id));
      scheduleTimeout(() => {
        setParticles((prev) => prev.filter((p) => !particleIds.has(p.id)));
      }, 950);
    }

    const clearDelay = settingsRef.current.reduceMotion ? 120 : 380;
    scheduleTimeout(() => {
      const nextBoard = removeClearedRows(boardRef.current, fullRows);
      boardRef.current = nextBoard;
      setBoard(nextBoard);
      setClearingRows([]);

      const metrics = calculateClearMetrics({
        linesCleared: fullRows.length,
        currentScore: scoreRef.current,
        currentLines: linesRef.current,
        currentLevel: levelRef.current,
        combo: comboRef.current,
        backToBack: backToBackRef.current,
        mode: modeRef.current,
        startLevel: settingsRef.current.startLevel,
      });

      scoreRef.current = metrics.score;
      linesRef.current = metrics.lines;
      levelRef.current = metrics.level;
      comboRef.current = metrics.combo;
      maxComboRef.current = Math.max(maxComboRef.current, metrics.combo);
      backToBackRef.current = metrics.backToBack;
      dropIntervalRef.current = metrics.dropInterval;

      setScore(metrics.score);
      setLines(metrics.lines);
      setLevel(metrics.level);
      setCombo(metrics.combo);
      setMaxCombo(maxComboRef.current);
      setBackToBack(metrics.backToBack);

      if (metrics.pointsEarned > 0 && !settingsRef.current.reduceMotion) {
        const popupId = effectIdRef.current++;
        const midRow = fullRows[Math.floor(fullRows.length / 2)];
        const popup: ScorePopupItem = {
          id: popupId,
          points: metrics.pointsEarned,
          label: metrics.label,
          isSpecial: metrics.isFourfold || metrics.isBackToBackAwarded,
          leftPct: 14 + Math.random() * 44,
          topPct: Math.max(12, Math.min(82, ((midRow + 0.5) / BOARD_HEIGHT) * 100)),
        };
        setScorePopups((prev) => [...prev, popup]);
        scheduleTimeout(() => {
          setScorePopups((prev) => prev.filter((p) => p.id !== popupId));
        }, 1100);
      }

      if (metrics.isFourfold) {
        audioRef.current?.play('tetris');
      } else {
        audioRef.current?.play('clear');
      }

      if (metrics.leveledUp) {
        audioRef.current?.play('levelup');
        if (!settingsRef.current.reduceMotion) {
          setLevelFlashKey((k) => k + 1);
        }
      }

      clearingRef.current = false;
      spawnNextPiece();
    }, clearDelay);
  }, [scheduleTimeout, spawnNextPiece, syncPieceState]);

  const resetLockIfGrounded = useCallback(() => {
    const piece = currentPieceRef.current;
    if (!piece) return;
    if (isPieceGrounded(boardRef.current, piece) && lockResetsRef.current < MAX_LOCK_RESETS) {
      lockTimerRef.current = 0;
      lockResetsRef.current += 1;
    }
  }, []);

  const move = useCallback(
    (dir: -1 | 1) => {
      if (
        statusRef.current !== 'playing' ||
        clearingRef.current ||
        !currentPieceRef.current
      ) {
        return;
      }
      const candidate: Piece = {
        ...currentPieceRef.current,
        x: currentPieceRef.current.x + dir,
      };
      if (checkCollision(boardRef.current, candidate)) return;
      currentPieceRef.current = candidate;
      resetLockIfGrounded();
      audioRef.current?.play('move');
      syncPieceState();
    },
    [resetLockIfGrounded, syncPieceState]
  );

  const rotate = useCallback(
    (direction: 1 | -1 = 1) => {
      if (
        statusRef.current !== 'playing' ||
        clearingRef.current ||
        !currentPieceRef.current
      ) {
        return;
      }
      const rotated = tryRotateSRS(
        boardRef.current,
        currentPieceRef.current,
        direction
      );
      if (!rotated) return;
      currentPieceRef.current = rotated;
      resetLockIfGrounded();
      audioRef.current?.play('rotate');
      syncPieceState();
    },
    [resetLockIfGrounded, syncPieceState]
  );

  const holdCurrent = useCallback(() => {
    if (
      statusRef.current !== 'playing' ||
      clearingRef.current ||
      !currentPieceRef.current
    ) {
      return;
    }
    const result = performHold(
      boardRef.current,
      currentPieceRef.current,
      heldTypeRef.current,
      canHoldRef.current,
      popNextType
    );

    setNextQueue([...queueRef.current]);
    if (result.blocked) {
      currentPieceRef.current = null;
      syncPieceState();
      endGame();
      return;
    }

    if (result.nextCurrent !== currentPieceRef.current) {
      currentPieceRef.current = result.nextCurrent;
      heldTypeRef.current = result.nextHeld;
      canHoldRef.current = result.nextCanHold;
      setHeldType(result.nextHeld);
      setCanHold(result.nextCanHold);
      lockTimerRef.current = 0;
      lockResetsRef.current = 0;
      dropCounterRef.current = 0;
      audioRef.current?.play('hold');
      syncPieceState();
    }
  }, [endGame, popNextType, syncPieceState]);

  const stepGravity = useCallback(
    (awardSoftDrop: boolean) => {
      if (
        statusRef.current !== 'playing' ||
        clearingRef.current ||
        !currentPieceRef.current
      ) {
        return;
      }
      const candidate: Piece = {
        ...currentPieceRef.current,
        y: currentPieceRef.current.y + 1,
      };
      if (checkCollision(boardRef.current, candidate)) {
        // Piece is grounded; Lock Delay in rAF loop will handle locking
        syncPieceState();
        return;
      }

      currentPieceRef.current = candidate;
      dropCounterRef.current = 0;
      if (awardSoftDrop) {
        scoreRef.current += SOFT_DROP_POINTS;
        setScore(scoreRef.current);
      }
      syncPieceState();
    },
    [syncPieceState]
  );

  const hardDrop = useCallback(() => {
    if (
      statusRef.current !== 'playing' ||
      clearingRef.current ||
      !currentPieceRef.current
    ) {
      return;
    }
    const ghost = calculateGhostPiece(boardRef.current, currentPieceRef.current);
    const distance = Math.max(0, ghost.y - currentPieceRef.current.y);
    if (distance > 0) {
      scoreRef.current += distance * HARD_DROP_POINTS;
      setScore(scoreRef.current);
    }
    currentPieceRef.current = ghost;
    dropCounterRef.current = 0;
    lockAndAdvance();
  }, [lockAndAdvance]);

  const startNewGame = useCallback(
    (targetMode: GameMode = modeRef.current) => {
      clearAllTimeouts();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      modeRef.current = targetMode;
      setMode(targetMode);

      bagRef.current = [];
      queueRef.current = [];
      ensureQueue();
      boardRef.current = createEmptyBoard();
      currentPieceRef.current = null;
      heldTypeRef.current = null;
      canHoldRef.current = true;

      const startLvl = settingsRef.current.startLevel;
      statusRef.current = 'playing';
      clearingRef.current = false;
      scoreRef.current = 0;
      linesRef.current = 0;
      levelRef.current = startLvl;
      comboRef.current = 0;
      maxComboRef.current = 0;
      backToBackRef.current = false;
      sessionStartMsRef.current = Date.now();
      dropIntervalRef.current = getDropInterval(startLvl, targetMode);
      dropCounterRef.current = 0;
      lockTimerRef.current = 0;
      lockResetsRef.current = 0;

      setBoard(boardRef.current);
      setHeldType(null);
      setCanHold(true);
      setStatus('playing');
      setScore(0);
      setLines(0);
      setLevel(startLvl);
      setCombo(0);
      setMaxCombo(0);
      setBackToBack(false);
      setClearingRows([]);
      setSpawnCells(new Set());
      setLandCells(new Set());
      setParticles([]);
      setScorePopups([]);
      setNewestScoreDate(null);
      setLeaderboard(getSavedScores(targetMode));
      setBestScore(getBestScore(targetMode));

      spawnNextPiece();
    },
    [clearAllTimeouts, ensureQueue, spawnNextPiece]
  );

  const togglePause = useCallback(() => {
    if (statusRef.current === 'gameover' || statusRef.current === 'title') return;
    const nextStatus: GameStatus =
      statusRef.current === 'paused' ? 'playing' : 'paused';
    statusRef.current = nextStatus;
    setStatus(nextStatus);
  }, []);

  const goHome = useCallback(() => {
    clearAllTimeouts();
    statusRef.current = 'title';
    setStatus('title');
    setStats(loadStats());
  }, [clearAllTimeouts]);

  const toggleSound = useCallback(() => {
    updateSettings({
      ...settingsRef.current,
      soundEnabled: !settingsRef.current.soundEnabled,
    });
  }, [updateSettings]);

  // Sync body dataset.state
  useEffect(() => {
    document.body.dataset.state = status;
  }, [status]);

  // Autostart support
  useEffect(() => {
    if (statusRef.current === 'playing' && !currentPieceRef.current) {
      startNewGame(modeRef.current);
    }
    return () => {
      clearAllTimeouts();
    };
  }, [clearAllTimeouts, startNewGame]);

  // Page Visibility API auto-pause when leaving tab
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (
        document.hidden &&
        settingsRef.current.autoPauseOnTabSwitch &&
        statusRef.current === 'playing'
      ) {
        statusRef.current = 'paused';
        setStatus('paused');
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Main rAF simulation loop (gravity + lock delay)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = now - lastTime;
      lastTime = now;
      const dt = Math.min(rawDt, 50);

      if (
        statusRef.current === 'playing' &&
        !clearingRef.current &&
        currentPieceRef.current
      ) {
        if (isPieceGrounded(boardRef.current, currentPieceRef.current)) {
          lockTimerRef.current += dt;
          if (lockTimerRef.current >= LOCK_DELAY_MS) {
            lockAndAdvance();
          }
        } else {
          lockTimerRef.current = 0;
          dropCounterRef.current += dt;
          if (dropCounterRef.current >= dropIntervalRef.current) {
            dropCounterRef.current = 0;
            stepGravity(false);
          }
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [lockAndAdvance, stepGravity]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen || guideOpen || statsOpen) {
        if (e.key === 'Escape') {
          setSettingsOpen(false);
          setGuideOpen(false);
          setStatsOpen(false);
        }
        return;
      }

      const key = e.key;
      if (statusRef.current === 'title') {
        if (key === 'Enter' || key === ' ') {
          e.preventDefault();
          startNewGame(modeRef.current);
        }
        return;
      }

      if (statusRef.current === 'gameover') {
        if (key === 'Enter' || key === ' ') {
          e.preventDefault();
          startNewGame(modeRef.current);
        }
        return;
      }

      if (key === 'ArrowLeft') {
        e.preventDefault();
        move(-1);
      } else if (key === 'ArrowRight') {
        e.preventDefault();
        move(1);
      } else if (key === 'ArrowUp' || key === 'x' || key === 'X') {
        e.preventDefault();
        rotate(1);
      } else if (key === 'z' || key === 'Z') {
        e.preventDefault();
        rotate(-1);
      } else if (key === 'ArrowDown') {
        e.preventDefault();
        stepGravity(true);
      } else if (key === ' ') {
        e.preventDefault();
        hardDrop();
      } else if (key === 'c' || key === 'C' || key === 'Shift') {
        e.preventDefault();
        holdCurrent();
      } else if (key === 'p' || key === 'P' || key === 'Escape') {
        e.preventDefault();
        togglePause();
      } else if (key === 'm' || key === 'M') {
        e.preventDefault();
        toggleSound();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    guideOpen,
    hardDrop,
    holdCurrent,
    move,
    rotate,
    settingsOpen,
    startNewGame,
    statsOpen,
    stepGravity,
    togglePause,
    toggleSound,
  ]);

  return (
    <div
      className={`min-h-screen w-full flex flex-col items-center justify-center py-4 px-3 max-md:py-2 relative ${
        settings.reduceMotion ? 'reduce-motion' : ''
      }`}
      style={{
        paddingTop: 'max(12px, env(safe-area-inset-top))',
        paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
      }}
    >
      <Atmosphere levelFlashKey={levelFlashKey} />

      {status === 'title' ? (
        <main className="w-full flex items-center justify-center relative z-[2]">
          <TitleScreen
            mode={mode}
            stats={stats}
            onSelectMode={(m) => {
              modeRef.current = m;
              setMode(m);
            }}
            onStart={() => startNewGame(mode)}
            onOpenGuide={() => setGuideOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenStats={() => setStatsOpen(true)}
          />
        </main>
      ) : (
        <main
          className={`relative z-[2] flex items-start justify-center gap-4 ${
            isLandscapeMobile ? 'flex-row items-center gap-3' : 'max-md:flex-col max-md:items-center max-md:gap-2'
          }`}
        >
          {isLandscapeMobile && (
            <MobileControls
              status={status}
              isLandscapeMobile
              onMoveLeft={() => move(-1)}
              onMoveRight={() => move(1)}
              onRotate={() => rotate(1)}
              onSoftDrop={() => stepGravity(true)}
              onHardDrop={hardDrop}
              onHold={holdCurrent}
              onTogglePause={togglePause}
              onWakeAudio={() => audioRef.current?.resume()}
            />
          )}

          {/* Game Card */}
          <section className="game-card" aria-label="la chute des formes game board">
            <div className="game-inner">
              {!isLandscapeMobile && (
                <header className="text-center mb-2.5 max-md:mb-1.5">
                  <div
                    className="text-[13px] max-md:text-[12px] tracking-[0.05em]"
                    style={{
                      fontFamily: 'var(--font-whisper)',
                      color: 'var(--reading-ink-muted)',
                    }}
                  >
                    la chute des formes
                  </div>
                  <h1
                    className="text-[24px] max-md:text-[20px] font-light tracking-[-0.02em] leading-tight"
                    style={{
                      fontFamily: 'var(--font-archive)',
                      color: 'var(--reading-ink)',
                    }}
                  >
                    the falling shapes
                  </h1>
                </header>
              )}

              {!isLandscapeMobile && (
                <MobileTopHud
                  score={score}
                  lines={lines}
                  level={level}
                  heldType={heldType}
                  nextType={nextQueue[0] ?? null}
                  canHold={canHold}
                  status={status}
                  onHold={holdCurrent}
                  onTogglePause={togglePause}
                  onOpenSettings={() => setSettingsOpen(true)}
                />
              )}

              <GameBoard
                board={board}
                currentPiece={currentPiece}
                ghostPiece={ghostPiece}
                ghostEnabled={settings.ghostEnabled}
                isGrounded={isGrounded}
                patternOverlay={settings.patternOverlay}
                cellSize={cellSize}
                clearingRows={clearingRows}
                spawnCells={spawnCells}
                landCells={landCells}
                particles={particles}
                scorePopups={scorePopups}
                status={status}
                mode={mode}
                score={score}
                lines={lines}
                maxCombo={maxCombo}
                leaderboard={leaderboard}
                newestScoreDate={newestScoreDate}
                onRestart={() => startNewGame(mode)}
                onResume={togglePause}
                onOpenSettings={() => setSettingsOpen(true)}
                onGoHome={goHome}
                onSwipeLeft={() => move(-1)}
                onSwipeRight={() => move(1)}
                onSwipeDown={() => stepGravity(true)}
                onSwipeUp={() => rotate(1)}
              />

              {!isLandscapeMobile && (
                <MobileControls
                  status={status}
                  isLandscapeMobile={false}
                  onMoveLeft={() => move(-1)}
                  onMoveRight={() => move(1)}
                  onRotate={() => rotate(1)}
                  onSoftDrop={() => stepGravity(true)}
                  onHardDrop={hardDrop}
                  onHold={holdCurrent}
                  onTogglePause={togglePause}
                  onWakeAudio={() => audioRef.current?.resume()}
                />
              )}
            </div>
          </section>

          {isLandscapeMobile && (
            <aside
              aria-label="Compact game status"
              className="flex flex-col gap-2 w-[112px] text-center"
            >
              <div className="panel-card">
                <div className="panel-inner !p-2">
                  <div
                    className="text-[8px] uppercase tracking-[0.15em]"
                    style={{ fontFamily: 'var(--font-present)', color: 'var(--reading-ink-muted)' }}
                  >
                    points
                  </div>
                  <div
                    className="text-[20px] font-light text-[#321E14] tabular-nums leading-tight"
                    style={{ fontFamily: 'var(--font-archive)' }}
                  >
                    {score.toLocaleString()}
                  </div>
                  <div
                    className="text-[9px] text-[#5F493C] tabular-nums mt-0.5"
                    style={{ fontFamily: 'var(--font-present)' }}
                  >
                    {lines}L · P{level}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="py-1.5 px-2 rounded-[10px] border border-[#321E14]/30 bg-[#F2E5CB] text-[10px] text-[#321E14] hover:bg-[#FAB4B4]/45 cursor-pointer transition-colors"
                style={{ fontFamily: 'var(--font-present)' }}
              >
                settings
              </button>
              <button
                type="button"
                onClick={goHome}
                className="py-1.5 px-2 rounded-[10px] border border-[#321E14]/30 bg-[#F2E5CB] text-[10px] text-[#321E14] hover:bg-[#FAB4B4]/45 cursor-pointer transition-colors"
                style={{ fontFamily: 'var(--font-present)' }}
              >
                home
              </button>
            </aside>
          )}

          {/* Side Panel (Desktop / Tablet) */}
          {!isLandscapeMobile && (
            <SidePanel
              mode={mode}
              score={score}
              bestScore={bestScore}
              level={level}
              lines={lines}
              combo={combo}
              backToBack={backToBack}
              heldType={heldType}
              canHold={canHold}
              nextQueue={nextQueue}
              nextCount={settings.nextCount}
              status={status}
              soundEnabled={settings.soundEnabled}
              onHold={holdCurrent}
              onRestart={() => startNewGame(mode)}
              onTogglePause={togglePause}
              onToggleSound={toggleSound}
              onOpenSettings={() => setSettingsOpen(true)}
              onGoHome={goHome}
            />
          )}
        </main>
      )}

      <PoeticFooter />
      <OfflineBanner />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onUpdate={updateSettings}
        onClose={() => setSettingsOpen(false)}
      />
      <GuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
      <StatsModal
        open={statsOpen}
        stats={stats}
        onClose={() => setStatsOpen(false)}
      />
    </div>
  );
}
