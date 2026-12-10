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
import { UpdateBanner } from './components/UpdateBanner';
import { AudioEngine } from './game/audio';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  PIECE_COLORS,
  calculateGhostPiece,
  isPieceGrounded,
} from './game/engine';
import {
  createInitialSession,
  hardDropSession,
  holdSessionPiece,
  moveSessionPiece,
  rotateSessionPiece,
  setSessionPaused,
  softDropSession,
  startGameSession,
  tickGameSession,
  togglePauseSession,
  type GameSessionState,
  type SessionEvents,
} from './game/lifecycle';
import {
  accumulateActivePlayMs,
  consumeFinalPlaySeconds,
  consumeWholePlaySeconds,
  createActivePlayTracker,
} from './game/playTime';
import {
  getBestScore,
  getSavedScores,
  loadSettings,
  loadStats,
  recordActivePlayTime,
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
import { usePWAUpdate } from './hooks/usePWAUpdate';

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

  const { cellSize, isLandscapeMobile, isCompactHeight, isCompactWidth } =
    useAdaptiveCellSize();

  // Single source of truth for deterministic simulation state
  const sessionRef = useRef<GameSessionState>(
    createInitialSession(initialSettings.current.startLevel, 'marathon')
  );
  const modeRef = useRef<GameMode>('marathon');
  const playTrackerRef = useRef(createActivePlayTracker());
  const runRecordedRef = useRef<boolean>(false);
  const effectIdRef = useRef<number>(1);
  const activeTimeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  // React UI state
  const [settings, setSettings] = useState<GameSettings>(initialSettings.current);
  const settingsRef = useRef<GameSettings>(initialSettings.current);
  const [stats, setStats] = useState<GameStats>(() => loadStats());

  const [mode, setMode] = useState<GameMode>('marathon');
  const [status, setStatus] = useState<GameStatus>(
    shouldAutostart() ? 'playing' : 'title'
  );
  const [announcement, setAnnouncement] = useState<string>('');
  const { showPrompt: showUpdatePrompt, applyUpdate, dismissUpdate } = usePWAUpdate(status);
  const [board, setBoard] = useState<BoardGrid>(() => sessionRef.current.board);
  const [currentPiece, setCurrentPiece] = useState<Piece | null>(null);
  const [ghostPiece, setGhostPiece] = useState<Piece | null>(null);
  const [isGrounded, setIsGrounded] = useState<boolean>(false);
  const [heldType, setHeldType] = useState<TetrominoType | null>(null);
  const [canHold, setCanHold] = useState<boolean>(true);
  const [nextQueue, setNextQueue] = useState<TetrominoType[]>(
    () => sessionRef.current.queue
  );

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

  const syncUIFromSession = useCallback(
    (next: GameSessionState, events: SessionEvents = {}) => {
      sessionRef.current = next;
      setMode(next.mode);
      setStatus(next.status);
      setBoard(next.board);
      setCurrentPiece(next.currentPiece);
      if (next.currentPiece) {
        setGhostPiece(calculateGhostPiece(next.board, next.currentPiece));
        setIsGrounded(isPieceGrounded(next.board, next.currentPiece));
      } else {
        setGhostPiece(null);
        setIsGrounded(false);
      }
      setHeldType(next.heldType);
      setCanHold(next.canHold);
      setNextQueue(next.queue);
      setScore(next.score);
      setLevel(next.level);
      setLines(next.lines);
      setCombo(next.combo);
      setMaxCombo(next.maxCombo);
      setBackToBack(next.backToBack);
      setClearingRows(next.clearingRows);

      if (events.moved) audioRef.current?.play('move');
      if (events.rotated) audioRef.current?.play('rotate');
      if (events.held) audioRef.current?.play('hold');

      if (events.landedPiece) {
        audioRef.current?.play('land');
        if (!settingsRef.current.reduceMotion) {
          const landed = collectPieceKeys(events.landedPiece);
          setLandCells(landed);
          scheduleTimeout(() => setLandCells(new Set()), 250);
        }
      }

      if (events.startedClearingRows && events.startedClearingRows.length > 0) {
        if (!settingsRef.current.reduceMotion) {
          const newParticles: ParticleItem[] = [];
          events.startedClearingRows.forEach((rowIdx) => {
            const rowColors = Array.from(
              new Set(next.board[rowIdx].filter((c) => c !== 0))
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
      }

      if (events.completedClear) {
        const { rows, metrics } = events.completedClear;
        if (metrics.pointsEarned > 0 && !settingsRef.current.reduceMotion) {
          const popupId = effectIdRef.current++;
          const midRow = rows[Math.floor(rows.length / 2)];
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
          setAnnouncement(`Cleared ${rows.length} ${rows.length === 1 ? 'line' : 'lines'}, pace ${metrics.level}`);
        } else {
          setAnnouncement(`Cleared ${rows.length} ${rows.length === 1 ? 'line' : 'lines'}, ${metrics.score.toLocaleString()} points`);
        }
      }

      if (events.spawnedPiece && !settingsRef.current.reduceMotion) {
        const keys = collectPieceKeys(events.spawnedPiece);
        setSpawnCells(keys);
        scheduleTimeout(() => setSpawnCells(new Set()), 200);
      }

      if (events.gameOver) {
        audioRef.current?.play('gameover');
        runRecordedRef.current = true;
        const elapsedSec = consumeFinalPlaySeconds(playTrackerRef.current);
        const updatedStats = recordGameStats({
          mode: next.mode,
          score: next.score,
          lines: next.lines,
          maxCombo: next.maxCombo,
          durationSeconds: elapsedSec,
        });
        setStats(updatedStats);

        if (next.score > 0 || next.lines > 0) {
          const { scores, newestDate } = saveNewScore(
            next.score,
            next.lines,
            next.level,
            next.mode,
            next.maxCombo
          );
          setLeaderboard(scores);
          setNewestScoreDate(newestDate);
          setBestScore(scores.length > 0 ? scores[0].score : next.score);
        } else {
          setLeaderboard(getSavedScores(next.mode));
          setNewestScoreDate(null);
          setBestScore(getBestScore(next.mode));
        }
        setAnnouncement(`Game over, ${next.mode} mode, final score ${next.score.toLocaleString()}, ${next.lines} lines`);
      }
    },
    [scheduleTimeout]
  );

  const move = useCallback(
    (dir: -1 | 1) => {
      const { state, events } = moveSessionPiece(sessionRef.current, dir);
      if (state !== sessionRef.current) {
        syncUIFromSession(state, events);
      }
    },
    [syncUIFromSession]
  );

  const rotate = useCallback(
    (direction: 1 | -1 = 1) => {
      const { state, events } = rotateSessionPiece(sessionRef.current, direction);
      if (state !== sessionRef.current) {
        syncUIFromSession(state, events);
      }
    },
    [syncUIFromSession]
  );

  const holdCurrent = useCallback(() => {
    const { state, events } = holdSessionPiece(sessionRef.current);
    if (state !== sessionRef.current) {
      syncUIFromSession(state, events);
    }
  }, [syncUIFromSession]);

  const stepGravity = useCallback(
    (awardSoftDrop: boolean) => {
      const { state, events } = softDropSession(sessionRef.current, awardSoftDrop);
      if (state !== sessionRef.current) {
        syncUIFromSession(state, events);
      }
    },
    [syncUIFromSession]
  );

  const hardDrop = useCallback(() => {
    const { state, events } = hardDropSession(sessionRef.current);
    if (state !== sessionRef.current) {
      syncUIFromSession(state, events);
    }
  }, [syncUIFromSession]);

  const flushActivePlayDuration = useCallback((final = false) => {
    const seconds = final
      ? consumeFinalPlaySeconds(playTrackerRef.current)
      : consumeWholePlaySeconds(playTrackerRef.current);
    if (seconds > 0) {
      setStats(recordActivePlayTime(seconds));
    }
  }, []);

  const finalizeUnfinishedRun = useCallback(
    (prev: GameSessionState) => {
      const isActiveRun = prev.status === 'playing' || prev.status === 'paused';
      if (!isActiveRun || runRecordedRef.current || (prev.score <= 0 && prev.lines <= 0)) {
        flushActivePlayDuration(true);
        return;
      }
      runRecordedRef.current = true;
      const elapsedSec = consumeFinalPlaySeconds(playTrackerRef.current);
      const updatedStats = recordGameStats({
        mode: prev.mode,
        score: prev.score,
        lines: prev.lines,
        maxCombo: prev.maxCombo,
        durationSeconds: elapsedSec,
      });
      setStats(updatedStats);
      const { scores } = saveNewScore(
        prev.score,
        prev.lines,
        prev.level,
        prev.mode,
        prev.maxCombo
      );
      setLeaderboard(scores);
      setBestScore(scores.length > 0 ? scores[0].score : 0);
    },
    [flushActivePlayDuration]
  );

  const startNewGame = useCallback(
    (targetMode: GameMode = modeRef.current) => {
      finalizeUnfinishedRun(sessionRef.current);
      clearAllTimeouts();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      runRecordedRef.current = false;
      modeRef.current = targetMode;
      setSpawnCells(new Set());
      setLandCells(new Set());
      setParticles([]);
      setScorePopups([]);
      setNewestScoreDate(null);
      setLeaderboard(getSavedScores(targetMode));
      setBestScore(getBestScore(targetMode));

      const { state, events } = startGameSession(
        targetMode,
        settingsRef.current.startLevel
      );
      syncUIFromSession(state, events);
      setAnnouncement(`Started ${targetMode} game at pace ${settingsRef.current.startLevel}`);
    },
    [clearAllTimeouts, finalizeUnfinishedRun, syncUIFromSession]
  );

  const togglePause = useCallback(() => {
    const next = togglePauseSession(sessionRef.current);
    if (next !== sessionRef.current) {
      sessionRef.current = next;
      setStatus(next.status);
      if (next.status === 'paused') {
        flushActivePlayDuration(false);
        setAnnouncement('Game paused');
      } else if (next.status === 'playing') {
        setAnnouncement('Game resumed');
      }
    }
  }, [flushActivePlayDuration]);

  const goHome = useCallback(() => {
    finalizeUnfinishedRun(sessionRef.current);
    clearAllTimeouts();
    runRecordedRef.current = false;
    const idle = createInitialSession(
      settingsRef.current.startLevel,
      modeRef.current
    );
    syncUIFromSession(idle);
    setNewestScoreDate(null);
    setLeaderboard(getSavedScores(modeRef.current));
    setBestScore(getBestScore(modeRef.current));
    setStats(loadStats());
    setAnnouncement('Returned to home screen');
  }, [clearAllTimeouts, finalizeUnfinishedRun, syncUIFromSession]);

  const openSettings = useCallback(() => {
    const prev = sessionRef.current;
    if (prev.status === 'playing') {
      const paused = setSessionPaused(prev, true);
      if (paused !== prev) {
        sessionRef.current = paused;
        setStatus(paused.status);
        flushActivePlayDuration(false);
        setAnnouncement('Game paused');
      }
    }
    setSettingsOpen(true);
  }, [flushActivePlayDuration]);

  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const closeGuide = useCallback(() => setGuideOpen(false), []);
  const closeStats = useCallback(() => setStatsOpen(false), []);

  const toggleSound = useCallback(() => {
    const nextSound = !settingsRef.current.soundEnabled;
    updateSettings({
      ...settingsRef.current,
      soundEnabled: nextSound,
    });
    setAnnouncement(nextSound ? 'Sound chimes on' : 'Sound chimes off');
  }, [updateSettings]);

  // Sync body dataset.state
  useEffect(() => {
    document.body.dataset.state = status;
  }, [status]);

  // Autostart support
  useEffect(() => {
    if (shouldAutostart() && !sessionRef.current.currentPiece) {
      startNewGame(modeRef.current);
    }
    return () => {
      clearAllTimeouts();
    };
  }, [clearAllTimeouts, startNewGame]);

  // Page Visibility API auto-pause + play time flush on hide / unload
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        flushActivePlayDuration(false);
        if (settingsRef.current.autoPauseOnTabSwitch) {
          const paused = setSessionPaused(sessionRef.current, true);
          if (paused !== sessionRef.current) {
            sessionRef.current = paused;
            setStatus(paused.status);
          }
        }
      }
    };
    const handlePageHide = () => {
      flushActivePlayDuration(true);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [flushActivePlayDuration]);

  // Main rAF simulation loop (gravity, lock delay, active play timer & line-clear timing)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = now - lastTime;
      lastTime = now;
      const dt = Math.min(rawDt, 50);

      const prev = sessionRef.current;
      accumulateActivePlayMs(playTrackerRef.current, prev.status, dt, document.hidden);
      const clearDelayMs = settingsRef.current.reduceMotion ? 120 : 380;
      const { state: next, events } = tickGameSession(prev, dt, clearDelayMs);

      if (next !== prev) {
        const hasVisibleChange =
          next.board !== prev.board ||
          next.currentPiece !== prev.currentPiece ||
          next.status !== prev.status ||
          next.score !== prev.score ||
          next.clearingRows !== prev.clearingRows ||
          Object.keys(events).length > 0;

        if (hasVisibleChange) {
          syncUIFromSession(next, events);
        } else {
          sessionRef.current = next;
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [syncUIFromSession]);

  // Sync cross-tab storage changes
  useEffect(() => {
    const handleStorage = () => {
      const nextSettings = loadSettings();
      settingsRef.current = nextSettings;
      setSettings(nextSettings);
      if (audioRef.current) {
        audioRef.current.enabled = nextSettings.soundEnabled;
        audioRef.current.volume = nextSettings.volume;
      }
      setStats(loadStats());
      setLeaderboard(getSavedScores(modeRef.current));
      setBestScore(getBestScore(modeRef.current));
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) {
        return;
      }

      const hasBlockingModal =
        settingsOpen ||
        guideOpen ||
        statsOpen ||
        Boolean(document.querySelector('.fixed[role="dialog"][aria-modal="true"]'));

      if (hasBlockingModal) {
        if (e.key === 'Escape' && (settingsOpen || guideOpen || statsOpen)) {
          setSettingsOpen(false);
          setGuideOpen(false);
          setStatsOpen(false);
        }
        return;
      }

      const target = e.target;
      const isInteractiveTarget =
        target instanceof HTMLElement &&
        Boolean(
          target.closest(
            'button, a, input, select, textarea, [role="button"], [role="switch"]'
          )
        );

      const key = e.key;
      const currentStatus = sessionRef.current.status;
      if (currentStatus === 'title' || currentStatus === 'gameover') {
        if ((key === 'Enter' || key === ' ') && !e.repeat && !isInteractiveTarget) {
          e.preventDefault();
          startNewGame(modeRef.current);
        }
        return;
      }

      if (currentStatus === 'paused') {
        if ((key === 'p' || key === 'P' || key === 'Escape') && !e.repeat) {
          e.preventDefault();
          togglePause();
        } else if ((key === 'm' || key === 'M') && !e.repeat) {
          e.preventDefault();
          toggleSound();
        }
        return;
      }

      if (key === 'ArrowLeft') {
        e.preventDefault();
        move(-1);
      } else if (key === 'ArrowRight') {
        e.preventDefault();
        move(1);
      } else if ((key === 'ArrowUp' || key === 'x' || key === 'X') && !e.repeat) {
        e.preventDefault();
        rotate(1);
      } else if ((key === 'z' || key === 'Z') && !e.repeat) {
        e.preventDefault();
        rotate(-1);
      } else if (key === 'ArrowDown') {
        e.preventDefault();
        stepGravity(true);
      } else if (key === ' ' && !e.repeat && !isInteractiveTarget) {
        e.preventDefault();
        hardDrop();
      } else if ((key === 'c' || key === 'C' || key === 'Shift') && !e.repeat) {
        e.preventDefault();
        holdCurrent();
      } else if ((key === 'p' || key === 'P' || key === 'Escape') && !e.repeat) {
        e.preventDefault();
        togglePause();
      } else if ((key === 'm' || key === 'M') && !e.repeat) {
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
      className={`min-h-screen w-full flex flex-col items-center ${
        isLandscapeMobile
          ? 'py-1 px-2'
          : isCompactWidth || isCompactHeight
            ? 'py-2 px-2'
            : 'py-4 px-3 max-md:py-2'
      } relative ${settings.reduceMotion ? 'reduce-motion' : ''}`}
      style={{
        paddingTop:
          isLandscapeMobile || isCompactHeight
            ? 'max(8px, env(safe-area-inset-top))'
            : 'max(12px, env(safe-area-inset-top))',
        paddingBottom:
          isLandscapeMobile || isCompactHeight
            ? 'max(8px, env(safe-area-inset-bottom))'
            : 'max(12px, env(safe-area-inset-bottom))',
      }}
    >
      <Atmosphere levelFlashKey={levelFlashKey} />

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {status === 'title' ? (
        <main className="my-auto w-full flex items-center justify-center relative z-[2]">
          <TitleScreen
            mode={mode}
            stats={stats}
            onSelectMode={(m) => {
              modeRef.current = m;
              setMode(m);
              setLeaderboard(getSavedScores(m));
              setBestScore(getBestScore(m));
            }}
            onStart={() => startNewGame(mode)}
            onOpenGuide={() => setGuideOpen(true)}
            onOpenSettings={openSettings}
            onOpenStats={() => setStatsOpen(true)}
          />
        </main>
      ) : (
        <main
          className={`my-auto relative z-[2] flex items-start justify-center ${
            isLandscapeMobile
              ? `flex-row items-center ${isCompactWidth ? 'gap-2' : 'gap-3'}`
              : 'gap-4 max-md:flex-col max-md:items-center max-md:gap-2'
          }`}
        >
          {isLandscapeMobile && (
            <MobileControls
              status={status}
              isLandscapeMobile
              isCompactWidth={isCompactWidth}
              isCompactHeight={isCompactHeight}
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
          <section
            className={`game-card ${isLandscapeMobile ? 'landscape-compact' : ''}`}
            aria-label="la chute des formes game board"
          >
            <div className={`game-inner ${isLandscapeMobile ? 'landscape-compact' : ''}`}>
              {isLandscapeMobile ? (
                <h1 className="sr-only">the falling shapes</h1>
              ) : (
                <header
                  className={`text-center ${
                    isCompactHeight ? 'mb-1' : 'mb-2.5 max-md:mb-1.5'
                  }`}
                >
                  <div
                    className={`${
                      isCompactHeight ? 'text-[11px]' : 'text-[13px] max-md:text-[12px]'
                    } tracking-[0.05em]`}
                    style={{
                      fontFamily: 'var(--font-whisper)',
                      color: 'var(--reading-ink-muted)',
                    }}
                  >
                    la chute des formes
                  </div>
                  <h1
                    className={`${
                      isCompactHeight ? 'text-[17px]' : 'text-[24px] max-md:text-[20px]'
                    } font-light tracking-[-0.02em] leading-tight`}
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
                  isCompactWidth={isCompactWidth}
                  isCompactHeight={isCompactHeight}
                  onHold={holdCurrent}
                  onTogglePause={togglePause}
                  onOpenSettings={openSettings}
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
                onOpenSettings={openSettings}
                onGoHome={goHome}
                onSwipeLeft={() => move(-1)}
                onSwipeRight={() => move(1)}
                onSwipeDown={() => stepGravity(true)}
                onSwipeUp={() => rotate(1)}
                onWakeAudio={() => audioRef.current?.resume()}
              />

              {!isLandscapeMobile && (
                <MobileControls
                  status={status}
                  isLandscapeMobile={false}
                  isCompactWidth={isCompactWidth}
                  isCompactHeight={isCompactHeight}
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
              className={`flex flex-col gap-2 ${
                isCompactWidth ? 'w-[96px]' : 'w-[112px]'
              } shrink-0 text-center`}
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
                onClick={openSettings}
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
              onOpenSettings={openSettings}
              onGoHome={goHome}
            />
          )}
        </main>
      )}

      {(!isCompactHeight || status === 'title') && (
        <PoeticFooter showOnMobile={status === 'title'} />
      )}
      <OfflineBanner />
      <UpdateBanner
        visible={showUpdatePrompt}
        onApply={applyUpdate}
        onDismiss={dismissUpdate}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onUpdate={updateSettings}
        onClose={closeSettings}
      />
      <GuideModal open={guideOpen} onClose={closeGuide} />
      <StatsModal
        open={statsOpen}
        stats={stats}
        onClose={closeStats}
      />
    </div>
  );
}
