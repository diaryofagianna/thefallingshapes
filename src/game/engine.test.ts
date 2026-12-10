import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  calculateClearMetrics,
  calculateGhostPiece,
  checkCollision,
  createBag,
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
} from './engine';

test('createEmptyBoard builds a 20x10 zeroed grid', () => {
  const board = createEmptyBoard();
  assert.equal(board.length, BOARD_HEIGHT);
  assert.equal(board[0].length, BOARD_WIDTH);
  assert.ok(board.every((row) => row.every((cell) => cell === 0)));
});

test('createBag and refillQueue yield complete 7-bag permutations', () => {
  const bag = createBag(() => 0.42);
  assert.equal(bag.length, 7);
  assert.equal(new Set(bag).size, 7);

  const filled = refillQueue([], [], 5, () => 0.25);
  assert.equal(filled.queue.length, 5);
  assert.equal(filled.bag.length, 2);
});

test('checkCollision and isPieceGrounded detect walls, floor, and resting cells', () => {
  const board = createEmptyBoard();
  const piece = createPiece('T');
  assert.equal(checkCollision(board, piece), false);
  assert.equal(isPieceGrounded(board, piece), false);

  assert.equal(checkCollision(board, { ...piece, x: -1 }), true);
  assert.equal(checkCollision(board, { ...piece, x: BOARD_WIDTH - 2 }), true);
  assert.equal(checkCollision(board, { ...piece, y: BOARD_HEIGHT - 1 }), true);

  const resting = { ...piece, y: BOARD_HEIGHT - 2 };
  assert.equal(isPieceGrounded(board, resting), true);

  board[1][4] = 'i';
  assert.equal(checkCollision(board, piece), true);
});

test('calculateGhostPiece drops piece to lowest valid row', () => {
  const board = createEmptyBoard();
  board[18][4] = 's';
  const piece = createPiece('O');
  const ghost = calculateGhostPiece(board, piece);
  assert.equal(ghost.y, 16);
});

test('tryRotateSRS performs Guideline wall kicks for I and T pieces in both directions', () => {
  const board = createEmptyBoard();
  // Vertical I piece at left edge (rotation 3 -> 0 CW)
  const verticalI = {
    ...createPiece('I'),
    x: -1,
    y: 5,
    rotation: 3 as const,
    shape: [
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
    ],
  };
  const kickedCW = tryRotateSRS(board, verticalI, 1);
  assert.ok(kickedCW !== null);
  assert.equal(kickedCW.rotation, 0);
  assert.equal(checkCollision(board, kickedCW), false);
  assert.ok(kickedCW.x >= 0);

  // T piece at right wall (rotation 3: column 2 is empty, so x=8 is flush against right wall)
  const tRight = {
    ...createPiece('T'),
    x: 8,
    y: 10,
    rotation: 3 as const,
    shape: [
      [0, 1, 0],
      [1, 1, 0],
      [0, 1, 0],
    ],
  };
  const kickedCCW = tryRotateSRS(board, tRight, -1); // 3 -> 2 kicks left
  assert.ok(kickedCCW !== null);
  assert.equal(kickedCCW.rotation, 2);
  assert.equal(kickedCCW.x, 7);
  assert.equal(checkCollision(board, kickedCCW), false);

  // T piece at left wall (rotation 1: column 0 is empty, so x=-1 is flush against left wall)
  const tLeft = {
    ...createPiece('T'),
    x: -1,
    y: 10,
    rotation: 1 as const,
    shape: [
      [0, 1, 0],
      [0, 1, 1],
      [0, 1, 0],
    ],
  };
  const kickedFromLeft = tryRotateSRS(board, tLeft, -1); // 1 -> 0 kicks right
  assert.ok(kickedFromLeft !== null);
  assert.equal(kickedFromLeft.rotation, 0);
  assert.equal(kickedFromLeft.x, 0);
  assert.equal(checkCollision(board, kickedFromLeft), false);
});

test('tryRotateSRS handles all 8 rotation state transitions for JLSTZ and I pieces', () => {
  const board = createEmptyBoard();
  const srsPieces = ['I', 'T', 'J', 'L', 'S', 'Z'] as const;

  for (const type of srsPieces) {
    let piece = { ...createPiece(type), x: 3, y: 8 };
    // 4 CW rotations: 0->1, 1->2, 2->3, 3->0
    for (let step = 1; step <= 4; step++) {
      const next = tryRotateSRS(board, piece, 1);
      assert.ok(next !== null, `${type} CW step ${step} failed`);
      assert.equal(next.rotation, step % 4);
      piece = next;
    }
    assert.equal(piece.rotation, 0);

    // 4 CCW rotations: 0->3, 3->2, 2->1, 1->0
    for (let step = 1; step <= 4; step++) {
      const next = tryRotateSRS(board, piece, -1);
      assert.ok(next !== null, `${type} CCW step ${step} failed`);
      assert.equal(next.rotation, (4 - step) % 4);
      piece = next;
    }
    assert.equal(piece.rotation, 0);
  }

  // O piece preserves rotation cleanly without mutating
  const oPiece = createPiece('O');
  const rotatedO = tryRotateSRS(board, oPiece, 1);
  assert.ok(rotatedO !== null);
  assert.equal(rotatedO.rotation, 0);

  // Verify T-piece CW/CCW wall-kick transitions around floor and obstacles (1->2, 2->3, 2->1, 0->3)
  let tFloor = { ...createPiece('T'), x: 4, y: BOARD_HEIGHT - 3 };
  tFloor = tryRotateSRS(board, tFloor, 1)!; // 0->1
  assert.equal(tFloor.rotation, 1);
  // Push flush to bottom and rotate 1->2 (requires kick upward)
  tFloor = { ...tFloor, y: BOARD_HEIGHT - 2 };
  const t1to2 = tryRotateSRS(board, tFloor, 1);
  assert.ok(t1to2 !== null);
  assert.equal(t1to2.rotation, 2);
  assert.ok(t1to2.y <= BOARD_HEIGHT - 2);
  assert.equal(checkCollision(board, t1to2), false);

  // Rotate 2->3 at right wall
  const t2Right = { ...t1to2, x: BOARD_WIDTH - 2, y: 10 };
  const t2to3 = tryRotateSRS(board, t2Right, 1);
  assert.ok(t2to3 !== null);
  assert.equal(t2to3.rotation, 3);
  assert.equal(checkCollision(board, t2to3), false);

  // Rotate 0->3 CCW at left wall
  const t0Left = { ...createPiece('T'), x: 0, y: 10, rotation: 0 as const };
  const t0to3 = tryRotateSRS(board, t0Left, -1);
  assert.ok(t0to3 !== null);
  assert.equal(t0to3.rotation, 3);
  assert.equal(checkCollision(board, t0to3), false);
});

test('performHold swaps with queue or held piece and prevents double-hold before lock', () => {
  const board = createEmptyBoard();
  const current = createPiece('T');
  let popped = false;
  const firstHold = performHold(board, current, null, true, () => {
    popped = true;
    return 'I';
  });
  assert.equal(popped, true);
  assert.equal(firstHold.nextHeld, 'T');
  assert.equal(firstHold.nextCurrent?.type, 'I');
  assert.equal(firstHold.nextCanHold, false);

  // Second hold in same turn is ignored
  const blockedHold = performHold(
    board,
    firstHold.nextCurrent!,
    firstHold.nextHeld,
    firstHold.nextCanHold,
    () => 'L'
  );
  assert.equal(blockedHold.nextCurrent?.type, 'I');
  assert.equal(blockedHold.nextHeld, 'T');
});

test('findFullRows and removeClearedRows handle non-adjacent multi-line clears accurately', () => {
  const board = createEmptyBoard();
  for (let x = 0; x < BOARD_WIDTH; x++) {
    board[17][x] = 't';
    board[19][x] = 'l';
  }
  board[18][3] = 'i';
  board[16][5] = 'z';

  const fullRows = findFullRows(board);
  assert.deepEqual(fullRows, [19, 17]);

  const cleared = removeClearedRows(board, fullRows);
  assert.equal(cleared.length, BOARD_HEIGHT);
  assert.equal(cleared[19][3], 'i');
  assert.equal(cleared[18][5], 'z');
  assert.ok(cleared[0].every((c) => c === 0));
  assert.ok(cleared[1].every((c) => c === 0));

  const merged = mergePiece(cleared, { ...createPiece('O'), y: 0 });
  assert.equal(cleared[0][4], 0);
  assert.equal(merged[0][4], 'o');
});

test('calculateClearMetrics awards combo, back-to-back fourfold bonuses, and keeps Zen pace steady', () => {
  // First fourfold clear
  const first = calculateClearMetrics({
    linesCleared: 4,
    currentScore: 0,
    currentLines: 0,
    currentLevel: 1,
    combo: 0,
    backToBack: false,
    mode: 'marathon',
  });
  assert.equal(first.pointsEarned, 800);
  assert.equal(first.combo, 1);
  assert.equal(first.backToBack, true);

  // Back-to-back fourfold + 2x combo (800*1.5 + 50*1 = 1250)
  const b2b = calculateClearMetrics({
    linesCleared: 4,
    currentScore: first.score,
    currentLines: first.lines,
    currentLevel: first.level,
    combo: first.combo,
    backToBack: first.backToBack,
    mode: 'marathon',
  });
  assert.equal(b2b.pointsEarned, 1250);
  assert.equal(b2b.isBackToBackAwarded, true);
  assert.equal(b2b.combo, 2);

  // Zen mode keeps level steady at startLevel even after 12 lines
  const zen = calculateClearMetrics({
    linesCleared: 4,
    currentScore: 0,
    currentLines: 10,
    currentLevel: 2,
    combo: 0,
    backToBack: false,
    mode: 'zen',
    startLevel: 2,
  });
  assert.equal(zen.level, 2);
  assert.equal(zen.leveledUp, false);
  assert.equal(zen.dropInterval, getDropInterval(2, 'zen'));

  // Marathon starting at pace 5 advances to pace 6 upon reaching 10 lines
  const marathonPace5 = calculateClearMetrics({
    linesCleared: 2,
    currentScore: 0,
    currentLines: 8,
    currentLevel: 5,
    combo: 0,
    backToBack: false,
    mode: 'marathon',
    startLevel: 5,
  });
  assert.equal(marathonPace5.lines, 10);
  assert.equal(marathonPace5.level, 6);
  assert.equal(marathonPace5.leveledUp, true);
});

test('calculateGhostPiece never moves upward when piece is already colliding and createBag clamps out-of-range RNG', () => {
  const board = createEmptyBoard();
  board[5][4] = 't';
  const overlapping = { ...createPiece('O'), x: 4, y: 4 };
  assert.equal(checkCollision(board, overlapping), true);
  const ghost = calculateGhostPiece(board, overlapping);
  assert.equal(ghost.y, 4);

  const highBag = createBag(() => 1);
  assert.equal(highBag.length, 7);
  assert.equal(new Set(highBag).size, 7);
  assert.ok(highBag.every((t) => Boolean(t)));
});
