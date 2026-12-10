import type {
  BoardGrid,
  GameMode,
  Piece,
  RotationState,
  TetrominoDefinition,
  TetrominoType,
} from './types';

export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const SOFT_DROP_POINTS = 1;
export const HARD_DROP_POINTS = 2;

export const TETROMINOES: Record<TetrominoType, TetrominoDefinition> = {
  I: {
    shape: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    color: 'i',
    name: 'the long whisper',
    symbol: '—',
  },
  O: {
    shape: [
      [1, 1],
      [1, 1],
    ],
    color: 'o',
    name: 'the gentle square',
    symbol: '□',
  },
  T: {
    shape: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: 't',
    name: 'the crossroads',
    symbol: '✦',
  },
  S: {
    shape: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0],
    ],
    color: 's',
    name: 'the winding path',
    symbol: '∿',
  },
  Z: {
    shape: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0],
    ],
    color: 'z',
    name: 'the zigzag',
    symbol: '◇',
  },
  J: {
    shape: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: 'j',
    name: 'the hook',
    symbol: '⌒',
  },
  L: {
    shape: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0],
    ],
    color: 'l',
    name: 'the corner',
    symbol: '∟',
  },
};

export const TETROMINO_KEYS: TetrominoType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

export const SCORE_TABLE: Record<number, number> = {
  1: 100,
  2: 300,
  3: 500,
  4: 800,
};

export const PIECE_COLORS: Record<string, string> = {
  i: '#C3DCCA', // aurora mint
  o: '#FAD282', // daisy butter
  t: '#F5CAD9', // aurora pink
  s: '#E8EFCF', // aurora base
  z: '#FAB4B4', // soft blush
  j: '#F15F57', // brand coral
  l: '#321E14', // reading ink
};

export const PIECE_SYMBOLS_BY_COLOR: Record<string, string> = {
  i: '—',
  o: '□',
  t: '✦',
  s: '∿',
  z: '◇',
  j: '⌒',
  l: '∟',
};

// Standard Guideline SRS Wall Kick Tables (note: board y increases downward, so +y is down and -y is up)
type KickOffset = [number, number];

const JLSTZ_KICKS: Record<string, KickOffset[]> = {
  '0->1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '1->0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '1->2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '2->1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '2->3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '3->2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '3->0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '0->3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
};

const I_KICKS: Record<string, KickOffset[]> = {
  '0->1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '1->0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '1->2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '2->1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '2->3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '3->2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '3->0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '0->3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

export function createEmptyBoard(): BoardGrid {
  return Array.from({ length: BOARD_HEIGHT }, () => Array(BOARD_WIDTH).fill(0));
}

export function cloneBoard(board: BoardGrid): BoardGrid {
  return board.map((row) => [...row]);
}

export function clonePiece(piece: Piece): Piece {
  return {
    ...piece,
    shape: piece.shape.map((row) => [...row]),
  };
}

export function createBag(rng: () => number = Math.random): TetrominoType[] {
  const bag = [...TETROMINO_KEYS];
  for (let i = bag.length - 1; i > 0; i--) {
    const raw = rng();
    const clamped = Number.isFinite(raw) ? Math.min(0.999999999999, Math.max(0, raw)) : 0;
    const j = Math.floor(clamped * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

export function refillQueue(
  queue: TetrominoType[],
  bag: TetrominoType[],
  minLength = 5,
  rng: () => number = Math.random
): { queue: TetrominoType[]; bag: TetrominoType[] } {
  const nextQueue = [...queue];
  let nextBag = [...bag];
  while (nextQueue.length < minLength) {
    if (nextBag.length === 0) {
      nextBag = createBag(rng);
    }
    nextQueue.push(nextBag.pop()!);
  }
  return { queue: nextQueue, bag: nextBag };
}

export function createPiece(type: TetrominoType): Piece {
  const def = TETROMINOES[type];
  const shape = def.shape.map((row) => [...row]);
  return {
    type,
    color: def.color,
    name: def.name,
    symbol: def.symbol,
    shape,
    x: Math.floor((BOARD_WIDTH - shape[0].length) / 2),
    y: 0,
    rotation: 0,
  };
}

export function checkCollision(board: BoardGrid, piece: Piece): boolean {
  for (let y = 0; y < piece.shape.length; y++) {
    for (let x = 0; x < piece.shape[y].length; x++) {
      if (piece.shape[y][x]) {
        const bx = piece.x + x;
        const by = piece.y + y;
        if (bx < 0 || bx >= BOARD_WIDTH || by >= BOARD_HEIGHT) {
          return true;
        }
        if (by >= 0 && board[by][bx] !== 0) {
          return true;
        }
      }
    }
  }
  return false;
}

export function isPieceGrounded(board: BoardGrid, piece: Piece): boolean {
  return checkCollision(board, { ...piece, y: piece.y + 1 });
}

export function calculateGhostPiece(board: BoardGrid, piece: Piece): Piece {
  const ghost = clonePiece(piece);
  if (checkCollision(board, ghost)) {
    return ghost;
  }
  while (!checkCollision(board, { ...ghost, y: ghost.y + 1 })) {
    ghost.y++;
  }
  return ghost;
}

export function rotateMatrixCW(shape: number[][]): number[][] {
  const n = shape.length;
  const rotated: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      rotated[x][n - 1 - y] = shape[y][x];
    }
  }
  return rotated;
}

export function rotateMatrixCCW(shape: number[][]): number[][] {
  const n = shape.length;
  const rotated: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      rotated[n - 1 - x][y] = shape[y][x];
    }
  }
  return rotated;
}

export function tryRotateSRS(
  board: BoardGrid,
  piece: Piece,
  direction: 1 | -1 = 1
): Piece | null {
  if (piece.type === 'O') {
    return clonePiece(piece);
  }

  const nextRotation = (((piece.rotation + direction) % 4 + 4) % 4) as RotationState;
  const rotatedShape =
    direction === 1 ? rotateMatrixCW(piece.shape) : rotateMatrixCCW(piece.shape);

  const key = `${piece.rotation}->${nextRotation}`;
  const table = piece.type === 'I' ? I_KICKS : JLSTZ_KICKS;
  const kicks = table[key] || [[0, 0]];

  for (const [dx, dy] of kicks) {
    const candidate: Piece = {
      ...piece,
      shape: rotatedShape,
      x: piece.x + dx,
      y: piece.y + dy,
      rotation: nextRotation,
    };
    if (!checkCollision(board, candidate)) {
      return candidate;
    }
  }
  return null;
}

export function performHold(
  board: BoardGrid,
  currentPiece: Piece,
  heldType: TetrominoType | null,
  canHold: boolean,
  popNextType: () => TetrominoType
): {
  nextCurrent: Piece | null;
  nextHeld: TetrominoType;
  nextCanHold: boolean;
  blocked: boolean;
} {
  if (!canHold) {
    return {
      nextCurrent: currentPiece,
      nextHeld: heldType ?? currentPiece.type,
      nextCanHold: false,
      blocked: false,
    };
  }

  const swapType = heldType ?? popNextType();
  const spawned = createPiece(swapType);
  if (checkCollision(board, spawned)) {
    return {
      nextCurrent: null,
      nextHeld: currentPiece.type,
      nextCanHold: false,
      blocked: true,
    };
  }

  return {
    nextCurrent: spawned,
    nextHeld: currentPiece.type,
    nextCanHold: false,
    blocked: false,
  };
}

export function mergePiece(board: BoardGrid, piece: Piece): BoardGrid {
  const next = cloneBoard(board);
  for (let y = 0; y < piece.shape.length; y++) {
    for (let x = 0; x < piece.shape[y].length; x++) {
      if (piece.shape[y][x]) {
        const bx = piece.x + x;
        const by = piece.y + y;
        if (by >= 0 && by < BOARD_HEIGHT && bx >= 0 && bx < BOARD_WIDTH) {
          next[by][bx] = piece.color;
        }
      }
    }
  }
  return next;
}

export function findFullRows(board: BoardGrid): number[] {
  const fullRows: number[] = [];
  for (let y = BOARD_HEIGHT - 1; y >= 0; y--) {
    if (board[y].every((cell) => cell !== 0)) {
      fullRows.push(y);
    }
  }
  return fullRows;
}

export function removeClearedRows(board: BoardGrid, clearingRows: number[]): BoardGrid {
  if (clearingRows.length === 0) {
    return cloneBoard(board);
  }
  const rowSet = new Set(clearingRows);
  const remaining = board.filter((_, idx) => !rowSet.has(idx)).map((row) => [...row]);
  while (remaining.length < BOARD_HEIGHT) {
    remaining.unshift(Array(BOARD_WIDTH).fill(0));
  }
  return remaining;
}

export function getDropInterval(level: number, mode: GameMode = 'marathon'): number {
  if (mode === 'zen') {
    return Math.max(420, 1050 - (level - 1) * 70);
  }
  return Math.max(85, 1000 - (level - 1) * 85);
}

export interface ClearMetricsInput {
  linesCleared: number;
  currentScore: number;
  currentLines: number;
  currentLevel: number;
  combo: number;
  backToBack: boolean;
  mode?: GameMode;
  startLevel?: number;
}

export interface ClearMetricsResult {
  score: number;
  lines: number;
  level: number;
  dropInterval: number;
  pointsEarned: number;
  combo: number;
  backToBack: boolean;
  isFourfold: boolean;
  isBackToBackAwarded: boolean;
  leveledUp: boolean;
  label?: string;
}

export function calculateClearMetrics({
  linesCleared,
  currentScore,
  currentLines,
  currentLevel,
  combo,
  backToBack,
  mode = 'marathon',
  startLevel = 1,
}: ClearMetricsInput): ClearMetricsResult {
  if (linesCleared === 0) {
    return {
      score: currentScore,
      lines: currentLines,
      level: currentLevel,
      dropInterval: getDropInterval(currentLevel, mode),
      pointsEarned: 0,
      combo: 0,
      backToBack,
      isFourfold: false,
      isBackToBackAwarded: false,
      leveledUp: false,
    };
  }

  const base = (SCORE_TABLE[linesCleared] || 0) * currentLevel;
  const isFourfold = linesCleared === 4;
  const isBackToBackAwarded = isFourfold && backToBack;
  const linePoints = isBackToBackAwarded ? Math.round(base * 1.5) : base;

  const nextCombo = combo + 1;
  const comboBonus = nextCombo >= 2 ? 50 * (nextCombo - 1) * currentLevel : 0;
  const pointsEarned = linePoints + comboBonus;

  const score = currentScore + pointsEarned;
  const lines = currentLines + linesCleared;
  const level =
    mode === 'zen'
      ? startLevel
      : Math.max(1, startLevel + Math.floor(lines / 10));
  const dropInterval = getDropInterval(level, mode);
  const leveledUp = level > currentLevel;

  const labels: string[] = [];
  if (isFourfold) labels.push('quatuor');
  if (isBackToBackAwarded) labels.push('b2b');
  if (nextCombo >= 2) labels.push(`${nextCombo}×`);

  return {
    score,
    lines,
    level,
    dropInterval,
    pointsEarned,
    combo: nextCombo,
    backToBack: isFourfold,
    isFourfold,
    isBackToBackAwarded,
    leveledUp,
    label: labels.length > 0 ? labels.join(' · ') : undefined,
  };
}
