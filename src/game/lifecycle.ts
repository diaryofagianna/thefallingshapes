import {
  BOARD_HEIGHT,
  calculateClearMetrics,
  calculateGhostPiece,
  checkCollision,
  createEmptyBoard,
  createPiece,
  findFullRows,
  getDropInterval,
  HARD_DROP_POINTS,
  isPieceGrounded,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  mergePiece,
  performHold,
  refillQueue,
  removeClearedRows,
  SOFT_DROP_POINTS,
  tryRotateSRS,
  type ClearMetricsResult,
} from './engine';
import type {
  BoardGrid,
  GameMode,
  GameStatus,
  Piece,
  TetrominoType,
} from './types';

export interface GameSessionState {
  mode: GameMode;
  status: GameStatus;
  board: BoardGrid;
  bag: TetrominoType[];
  queue: TetrominoType[];
  currentPiece: Piece | null;
  heldType: TetrominoType | null;
  canHold: boolean;
  clearingRows: number[];
  clearTimerMs: number;
  score: number;
  lines: number;
  level: number;
  startLevel: number;
  combo: number;
  maxCombo: number;
  backToBack: boolean;
  dropInterval: number;
  dropCounterMs: number;
  lockTimerMs: number;
  lockResets: number;
}

export interface SessionEvents {
  moved?: boolean;
  rotated?: boolean;
  held?: boolean;
  softDropped?: boolean;
  hardDropped?: boolean;
  landedPiece?: Piece;
  spawnedPiece?: Piece;
  startedClearingRows?: number[];
  completedClear?: {
    rows: number[];
    metrics: ClearMetricsResult;
  };
  gameOver?: boolean;
}

export function createInitialSession(
  startLevel = 1,
  mode: GameMode = 'marathon',
  rng: () => number = Math.random
): GameSessionState {
  const { queue, bag } = refillQueue([], [], 5, rng);
  return {
    mode,
    status: 'title',
    board: createEmptyBoard(),
    bag,
    queue,
    currentPiece: null,
    heldType: null,
    canHold: true,
    clearingRows: [],
    clearTimerMs: 0,
    score: 0,
    lines: 0,
    level: startLevel,
    startLevel,
    combo: 0,
    maxCombo: 0,
    backToBack: false,
    dropInterval: getDropInterval(startLevel, mode),
    dropCounterMs: 0,
    lockTimerMs: 0,
    lockResets: 0,
  };
}

function popNextFromState(
  queue: TetrominoType[],
  bag: TetrominoType[],
  rng: () => number
): { nextType: TetrominoType; queue: TetrominoType[]; bag: TetrominoType[] } {
  const initial = refillQueue(queue, bag, 5, rng);
  const nextQueue = [...initial.queue];
  const nextType = nextQueue.shift()!;
  const after = refillQueue(nextQueue, initial.bag, 5, rng);
  return { nextType, queue: after.queue, bag: after.bag };
}

function spawnNextOnState(
  state: GameSessionState,
  rng: () => number
): { state: GameSessionState; events: SessionEvents } {
  const { nextType, queue, bag } = popNextFromState(state.queue, state.bag, rng);
  const spawned = createPiece(nextType);

  if (checkCollision(state.board, spawned)) {
    return {
      state: {
        ...state,
        queue,
        bag,
        currentPiece: null,
        status: 'gameover',
        lockTimerMs: 0,
        lockResets: 0,
        dropCounterMs: 0,
      },
      events: { gameOver: true },
    };
  }

  return {
    state: {
      ...state,
      queue,
      bag,
      currentPiece: spawned,
      lockTimerMs: 0,
      lockResets: 0,
      dropCounterMs: 0,
    },
    events: { spawnedPiece: spawned },
  };
}

export function startGameSession(
  mode: GameMode,
  startLevel = 1,
  rng: () => number = Math.random
): { state: GameSessionState; events: SessionEvents } {
  const { queue, bag } = refillQueue([], [], 5, rng);
  const fresh: GameSessionState = {
    mode,
    status: 'playing',
    board: createEmptyBoard(),
    bag,
    queue,
    currentPiece: null,
    heldType: null,
    canHold: true,
    clearingRows: [],
    clearTimerMs: 0,
    score: 0,
    lines: 0,
    level: startLevel,
    startLevel,
    combo: 0,
    maxCombo: 0,
    backToBack: false,
    dropInterval: getDropInterval(startLevel, mode),
    dropCounterMs: 0,
    lockTimerMs: 0,
    lockResets: 0,
  };
  return spawnNextOnState(fresh, rng);
}

export function togglePauseSession(state: GameSessionState): GameSessionState {
  if (state.status === 'title' || state.status === 'gameover') {
    return state;
  }
  return {
    ...state,
    status: state.status === 'paused' ? 'playing' : 'paused',
  };
}

export function setSessionPaused(
  state: GameSessionState,
  paused: boolean
): GameSessionState {
  if (state.status === 'title' || state.status === 'gameover') {
    return state;
  }
  return {
    ...state,
    status: paused ? 'paused' : 'playing',
  };
}

function withGroundedLockReset(state: GameSessionState, nextPiece: Piece): GameSessionState {
  const wasGrounded = state.currentPiece
    ? isPieceGrounded(state.board, state.currentPiece)
    : false;
  const nowGrounded = isPieceGrounded(state.board, nextPiece);

  if (!nowGrounded) {
    return {
      ...state,
      currentPiece: nextPiece,
      lockTimerMs: 0,
    };
  }

  if (wasGrounded && state.lockResets < MAX_LOCK_RESETS) {
    return {
      ...state,
      currentPiece: nextPiece,
      lockTimerMs: 0,
      lockResets: state.lockResets + 1,
    };
  }

  return {
    ...state,
    currentPiece: nextPiece,
  };
}

function isInputBlocked(state: GameSessionState): boolean {
  return (
    state.status !== 'playing' ||
    state.clearingRows.length > 0 ||
    state.currentPiece === null
  );
}

export function moveSessionPiece(
  state: GameSessionState,
  dir: -1 | 1
): { state: GameSessionState; events: SessionEvents } {
  if (isInputBlocked(state) || !state.currentPiece) {
    return { state, events: {} };
  }
  const candidate: Piece = {
    ...state.currentPiece,
    x: state.currentPiece.x + dir,
  };
  if (checkCollision(state.board, candidate)) {
    return { state, events: {} };
  }
  return {
    state: withGroundedLockReset(state, candidate),
    events: { moved: true },
  };
}

export function rotateSessionPiece(
  state: GameSessionState,
  direction: 1 | -1 = 1
): { state: GameSessionState; events: SessionEvents } {
  if (isInputBlocked(state) || !state.currentPiece) {
    return { state, events: {} };
  }
  const rotated = tryRotateSRS(state.board, state.currentPiece, direction);
  if (
    !rotated ||
    (rotated.x === state.currentPiece.x &&
      rotated.y === state.currentPiece.y &&
      rotated.rotation === state.currentPiece.rotation)
  ) {
    return { state, events: {} };
  }
  return {
    state: withGroundedLockReset(state, rotated),
    events: { rotated: true },
  };
}

export function holdSessionPiece(
  state: GameSessionState,
  rng: () => number = Math.random
): { state: GameSessionState; events: SessionEvents } {
  if (isInputBlocked(state) || !state.currentPiece || !state.canHold) {
    return { state, events: {} };
  }
  let queue = [...state.queue];
  let bag = [...state.bag];
  const result = performHold(
    state.board,
    state.currentPiece,
    state.heldType,
    state.canHold,
    () => {
      const popped = popNextFromState(queue, bag, rng);
      queue = popped.queue;
      bag = popped.bag;
      return popped.nextType;
    }
  );

  if (result.blocked) {
    return {
      state: {
        ...state,
        queue,
        bag,
        currentPiece: null,
        heldType: result.nextHeld,
        canHold: false,
        status: 'gameover',
        lockTimerMs: 0,
        lockResets: 0,
        dropCounterMs: 0,
      },
      events: { gameOver: true },
    };
  }

  return {
    state: {
      ...state,
      queue,
      bag,
      currentPiece: result.nextCurrent,
      heldType: result.nextHeld,
      canHold: result.nextCanHold,
      lockTimerMs: 0,
      lockResets: 0,
      dropCounterMs: 0,
    },
    events: { held: true, spawnedPiece: result.nextCurrent ?? undefined },
  };
}

export function lockCurrentSessionPiece(
  state: GameSessionState,
  rng: () => number = Math.random
): { state: GameSessionState; events: SessionEvents } {
  const piece = state.currentPiece;
  if (!piece) {
    return { state, events: {} };
  }

  let hasVisibleCell = false;
  for (let py = 0; py < piece.shape.length; py++) {
    for (let px = 0; px < piece.shape[py].length; px++) {
      if (piece.shape[py][px] && piece.y + py >= 0) {
        hasVisibleCell = true;
        break;
      }
    }
    if (hasVisibleCell) break;
  }

  if (!hasVisibleCell) {
    return {
      state: {
        ...state,
        currentPiece: null,
        canHold: false,
        status: 'gameover',
        lockTimerMs: 0,
        lockResets: 0,
        dropCounterMs: 0,
      },
      events: { landedPiece: piece, gameOver: true },
    };
  }

  const merged = mergePiece(state.board, piece);
  const fullRows = findFullRows(merged);

  const afterLock: GameSessionState = {
    ...state,
    board: merged,
    currentPiece: null,
    canHold: true,
    lockTimerMs: 0,
    lockResets: 0,
    dropCounterMs: 0,
  };

  if (fullRows.length === 0) {
    const spawned = spawnNextOnState(
      {
        ...afterLock,
        combo: 0,
      },
      rng
    );
    return {
      state: spawned.state,
      events: {
        landedPiece: piece,
        ...spawned.events,
      },
    };
  }

  return {
    state: {
      ...afterLock,
      clearingRows: fullRows,
      clearTimerMs: 0,
    },
    events: {
      landedPiece: piece,
      startedClearingRows: fullRows,
    },
  };
}

export function finishSessionLineClear(
  state: GameSessionState,
  rng: () => number = Math.random
): { state: GameSessionState; events: SessionEvents } {
  if (state.clearingRows.length === 0) {
    return { state, events: {} };
  }

  const clearingRows = state.clearingRows;
  const nextBoard = removeClearedRows(state.board, clearingRows);
  const metrics = calculateClearMetrics({
    linesCleared: clearingRows.length,
    currentScore: state.score,
    currentLines: state.lines,
    currentLevel: state.level,
    combo: state.combo,
    backToBack: state.backToBack,
    mode: state.mode,
    startLevel: state.startLevel,
  });

  const nextMaxCombo = Math.max(state.maxCombo, metrics.combo);
  const updated: GameSessionState = {
    ...state,
    board: nextBoard,
    clearingRows: [],
    clearTimerMs: 0,
    score: metrics.score,
    lines: metrics.lines,
    level: metrics.level,
    combo: metrics.combo,
    maxCombo: nextMaxCombo,
    backToBack: metrics.backToBack,
    dropInterval: metrics.dropInterval,
  };

  const spawned = spawnNextOnState(updated, rng);
  return {
    state: spawned.state,
    events: {
      completedClear: {
        rows: clearingRows,
        metrics,
      },
      ...spawned.events,
    },
  };
}

export function softDropSession(
  state: GameSessionState,
  awardSoftDrop = true
): { state: GameSessionState; events: SessionEvents } {
  if (isInputBlocked(state) || !state.currentPiece) {
    return { state, events: {} };
  }
  const candidate: Piece = {
    ...state.currentPiece,
    y: state.currentPiece.y + 1,
  };
  if (checkCollision(state.board, candidate)) {
    return { state, events: {} };
  }
  return {
    state: {
      ...state,
      currentPiece: candidate,
      dropCounterMs: 0,
      lockTimerMs: 0,
      score: awardSoftDrop ? state.score + SOFT_DROP_POINTS : state.score,
    },
    events: { softDropped: awardSoftDrop },
  };
}

export function hardDropSession(
  state: GameSessionState,
  rng: () => number = Math.random
): { state: GameSessionState; events: SessionEvents } {
  if (isInputBlocked(state) || !state.currentPiece) {
    return { state, events: {} };
  }
  const ghost = calculateGhostPiece(state.board, state.currentPiece);
  const distance = Math.max(0, ghost.y - state.currentPiece.y);
  const droppedState: GameSessionState = {
    ...state,
    currentPiece: ghost,
    dropCounterMs: 0,
    score: state.score + distance * HARD_DROP_POINTS,
  };
  const locked = lockCurrentSessionPiece(droppedState, rng);
  return {
    state: locked.state,
    events: {
      hardDropped: true,
      ...locked.events,
    },
  };
}

export function tickGameSession(
  state: GameSessionState,
  dtMs: number,
  clearDelayMs = 380,
  rng: () => number = Math.random
): { state: GameSessionState; events: SessionEvents } {
  if (state.status !== 'playing' || dtMs <= 0) {
    return { state, events: {} };
  }

  if (state.clearingRows.length > 0) {
    const nextClearTimer = state.clearTimerMs + dtMs;
    if (nextClearTimer >= clearDelayMs) {
      return finishSessionLineClear(state, rng);
    }
    return {
      state: {
        ...state,
        clearTimerMs: nextClearTimer,
      },
      events: {},
    };
  }

  if (!state.currentPiece) {
    return { state, events: {} };
  }

  if (isPieceGrounded(state.board, state.currentPiece)) {
    const nextLockTimer = state.lockTimerMs + dtMs;
    if (nextLockTimer >= LOCK_DELAY_MS) {
      return lockCurrentSessionPiece(state, rng);
    }
    return {
      state: {
        ...state,
        lockTimerMs: nextLockTimer,
      },
      events: {},
    };
  }

  let remainingCounter = state.dropCounterMs + dtMs;
  if (remainingCounter < state.dropInterval) {
    return {
      state: {
        ...state,
        lockTimerMs: 0,
        dropCounterMs: remainingCounter,
      },
      events: {},
    };
  }

  let nextState: GameSessionState = {
    ...state,
    lockTimerMs: 0,
    dropCounterMs: 0,
  };
  let lastEvents: SessionEvents = {};

  while (
    remainingCounter >= nextState.dropInterval &&
    nextState.currentPiece &&
    !isPieceGrounded(nextState.board, nextState.currentPiece)
  ) {
    remainingCounter -= nextState.dropInterval;
    const stepped = softDropSession(nextState, false);
    if (stepped.state === nextState) {
      break;
    }
    nextState = stepped.state;
    lastEvents = { ...lastEvents, ...stepped.events };
  }

  if (nextState.currentPiece && isPieceGrounded(nextState.board, nextState.currentPiece)) {
    const leftoverAfterLanding = Math.min(remainingCounter, LOCK_DELAY_MS);
    if (leftoverAfterLanding >= LOCK_DELAY_MS) {
      return lockCurrentSessionPiece(nextState, rng);
    }
    return {
      state: {
        ...nextState,
        lockTimerMs: leftoverAfterLanding,
        dropCounterMs: 0,
      },
      events: lastEvents,
    };
  }

  return {
    state: {
      ...nextState,
      dropCounterMs: remainingCounter,
    },
    events: lastEvents,
  };
}

export { BOARD_HEIGHT };
