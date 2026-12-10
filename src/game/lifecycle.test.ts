import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  createPiece,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  SOFT_DROP_POINTS,
} from './engine';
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
} from './lifecycle';

const fixedRng = () => 0.35;

test('full game lifecycle runs from title through gravity, line clear, and top-out gameover', () => {
  const initial = createInitialSession(1, 'marathon', fixedRng);
  assert.equal(initial.status, 'title');
  assert.equal(initial.currentPiece, null);

  let { state } = startGameSession('marathon', 1, fixedRng);
  assert.equal(state.status, 'playing');
  assert.ok(state.currentPiece !== null);
  const startY = state.currentPiece.y;

  // Gravity tick moves piece down by 1 row once dropInterval elapses
  ({ state } = tickGameSession(state, state.dropInterval, 380, fixedRng));
  assert.equal(state.currentPiece?.y, startY + 1);

  // Set up an almost-full bottom row (missing 2 columns on right) and drop an O piece
  for (let x = 0; x < BOARD_WIDTH - 2; x++) {
    state.board[BOARD_HEIGHT - 1][x] = 'i';
  }
  state.currentPiece = { ...createPiece('O'), x: BOARD_WIDTH - 2, y: 15 };
  let dropResult = hardDropSession(state, fixedRng);
  state = dropResult.state;
  assert.equal(dropResult.events.hardDropped, true);
  assert.deepEqual(dropResult.events.startedClearingRows, [BOARD_HEIGHT - 1]);
  assert.deepEqual(state.clearingRows, [BOARD_HEIGHT - 1]);
  assert.equal(state.score, 3 * 2); // 3 rows hard-dropped * 2 pts

  // Tick before clearDelayMs keeps clearing active without spawning next piece
  ({ state } = tickGameSession(state, 200, 380, fixedRng));
  assert.equal(state.clearingRows.length, 1);
  assert.equal(state.currentPiece, null);

  // Completing clearDelayMs removes row, awards line points, increments combo, spawns next piece
  const clearDone = tickGameSession(state, 200, 380, fixedRng);
  state = clearDone.state;
  assert.equal(state.clearingRows.length, 0);
  assert.equal(state.lines, 1);
  assert.equal(state.combo, 1);
  assert.equal(state.score, 6 + 100);
  assert.ok(state.currentPiece !== null);

  // Block spawn zone (columns 3..6 in rows 0..1) without filling complete 10-cell rows,
  // then drop a piece clear of the spawn zone so the next spawn collides and ends the game.
  for (let x = 3; x <= 6; x++) {
    state.board[1][x] = 'z';
    state.board[2][x] = 'z';
  }
  state.currentPiece = { ...createPiece('O'), x: 0, y: 15 };
  const topOut = hardDropSession(state, fixedRng);
  assert.equal(topOut.state.status, 'gameover');
  assert.equal(topOut.events.gameOver, true);
  assert.equal(topOut.state.currentPiece, null);
});

test('lock delay waits 500ms, resets up to 15 grounded adjustments, and locks on 16th', () => {
  let { state } = startGameSession('marathon', 1, fixedRng);
  state.currentPiece = { ...createPiece('T'), x: 3, y: BOARD_HEIGHT - 2 };

  // Accumulate 450ms while grounded -> should NOT lock yet
  ({ state } = tickGameSession(state, 450, 380, fixedRng));
  assert.equal(state.lockTimerMs, 450);
  assert.ok(state.currentPiece !== null);

  // Move right 15 times (shifting back & forth) while grounded -> each resets lockTimerMs
  for (let i = 0; i < MAX_LOCK_RESETS; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    ({ state } = moveSessionPiece(state, dir));
    assert.equal(state.lockTimerMs, 0);
    assert.equal(state.lockResets, i + 1);
  }

  // Advance timer to 400ms, then make a 16th grounded adjustment -> lockTimerMs must NOT reset
  ({ state } = tickGameSession(state, 400, 380, fixedRng));
  assert.equal(state.lockTimerMs, 400);
  ({ state } = rotateSessionPiece(state, 1));
  assert.equal(state.lockResets, MAX_LOCK_RESETS);
  assert.equal(state.lockTimerMs, 400);

  // Remaining 100ms reaches LOCK_DELAY_MS (500ms) -> locks and spawns next piece
  const locked = tickGameSession(state, LOCK_DELAY_MS - 400, 380, fixedRng);
  state = locked.state;
  assert.ok(locked.events.landedPiece !== undefined);
  assert.ok(locked.events.spawnedPiece !== undefined);
  assert.equal(state.lockTimerMs, 0);
  assert.equal(state.lockResets, 0);
});

test('pause and resume freeze timers and block inputs until resumed', () => {
  let { state } = startGameSession('marathon', 1, fixedRng);
  state.currentPiece = { ...createPiece('L'), x: 4, y: 5 };
  const snapshotPiece = { ...state.currentPiece };

  state = togglePauseSession(state);
  assert.equal(state.status, 'paused');

  // Ticks and inputs while paused have zero effect
  ({ state } = tickGameSession(state, 5000, 380, fixedRng));
  ({ state } = moveSessionPiece(state, -1));
  ({ state } = rotateSessionPiece(state, 1));
  ({ state } = softDropSession(state, true));
  ({ state } = holdSessionPiece(state, fixedRng));
  assert.equal(state.currentPiece?.x, snapshotPiece.x);
  assert.equal(state.currentPiece?.y, snapshotPiece.y);
  assert.equal(state.currentPiece?.rotation, snapshotPiece.rotation);
  assert.equal(state.score, 0);

  // Resume restores active play from exact saved position
  state = togglePauseSession(state);
  assert.equal(state.status, 'playing');
  ({ state } = softDropSession(state, true));
  assert.equal(state.currentPiece?.y, snapshotPiece.y + 1);
  assert.equal(state.score, SOFT_DROP_POINTS);

  // Title & gameover ignore pause toggles
  const titleState = createInitialSession(1, 'marathon', fixedRng);
  assert.equal(togglePauseSession(titleState).status, 'title');
  assert.equal(setSessionPaused(titleState, true).status, 'title');
});

test('hold is blocked twice in the same turn and re-enabled after piece locks', () => {
  let { state } = startGameSession('marathon', 1, fixedRng);
  const firstType = state.currentPiece!.type;

  // First hold succeeds and disables further hold until lock
  ({ state } = holdSessionPiece(state, fixedRng));
  assert.equal(state.heldType, firstType);
  assert.equal(state.canHold, false);
  const swappedType = state.currentPiece!.type;

  // Immediate second hold is ignored
  ({ state } = holdSessionPiece(state, fixedRng));
  assert.equal(state.currentPiece?.type, swappedType);
  assert.equal(state.heldType, firstType);

  // Lock current piece via hard drop -> canHold resets to true and spawns a third piece
  ({ state } = hardDropSession(state, fixedRng));
  assert.equal(state.canHold, true);
  const thirdType = state.currentPiece!.type;

  // Next piece can now hold and swap back with firstType, placing thirdType into hold
  ({ state } = holdSessionPiece(state, fixedRng));
  assert.equal(state.currentPiece?.type, firstType);
  assert.equal(state.heldType, thirdType);
  assert.equal(state.canHold, false);
});

test('restarting during an active line clear cancels pending clear and resets cleanly', () => {
  let { state } = startGameSession('marathon', 2, fixedRng);
  for (let x = 0; x < BOARD_WIDTH - 1; x++) {
    state.board[BOARD_HEIGHT - 1][x] = 'j';
  }
  state.currentPiece = {
    ...createPiece('I'),
    x: BOARD_WIDTH - 3,
    y: 10,
    rotation: 1,
    shape: [
      [0, 0, 1, 0],
      [0, 0, 1, 0],
      [0, 0, 1, 0],
      [0, 0, 1, 0],
    ],
  };

  // Trigger line clear (enters clearingRows state)
  ({ state } = hardDropSession(state, fixedRng));
  assert.equal(state.clearingRows.length, 1);
  assert.equal(state.currentPiece, null);
  assert.ok(state.score > 0);

  // Inputs during line clear must be ignored
  const heldDuringClear = holdSessionPiece(state, fixedRng);
  assert.equal(heldDuringClear.state.heldType, null);

  // Restart mid-clear!
  const restarted = startGameSession('zen', 3, fixedRng);
  state = restarted.state;
  assert.equal(state.status, 'playing');
  assert.equal(state.mode, 'zen');
  assert.equal(state.level, 3);
  assert.equal(state.score, 0);
  assert.equal(state.lines, 0);
  assert.equal(state.clearingRows.length, 0);
  assert.ok(state.currentPiece !== null);
  assert.ok(state.board.every((row) => row.every((cell) => cell === 0)));

  // Advancing past old clearDelayMs must NOT apply any stale clear from previous run
  ({ state } = tickGameSession(state, 500, 380, fixedRng));
  assert.equal(state.lines, 0);
  assert.equal(state.score, 0);
});

test('O-piece rotation does not stall lock delay and airborne-to-grounded transitions preserve lockResets', () => {
  let { state } = startGameSession('marathon', 1, fixedRng);
  state.currentPiece = { ...createPiece('O'), x: 4, y: BOARD_HEIGHT - 2 };
  ({ state } = tickGameSession(state, 300, 380, fixedRng));
  assert.equal(state.lockTimerMs, 300);

  // Rotating grounded O piece must not reset lockTimerMs or consume lockResets
  const rotO = rotateSessionPiece(state, 1);
  state = rotO.state;
  assert.equal(rotO.events.rotated, undefined);
  assert.equal(state.lockTimerMs, 300);
  assert.equal(state.lockResets, 0);

  // Moving from airborne onto a ledge must not burn a lock reset
  state.currentPiece = { ...createPiece('T'), x: 3, y: BOARD_HEIGHT - 3 };
  state.board[BOARD_HEIGHT - 1][4] = 'i';
  // Left of x=4 is open below, shifting right makes T grounded over [BOARD_HEIGHT-1][4]
  state.currentPiece = { ...createPiece('O'), x: 1, y: BOARD_HEIGHT - 3 };
  ({ state } = moveSessionPiece(state, 1)); // now x=2 (columns 2..3), still ungrounded
  assert.equal(state.lockResets, 0);
  ({ state } = moveSessionPiece(state, 1)); // now x=3 (columns 3..4), resting on [19][4]
  assert.equal(state.lockResets, 0);

  // Moving off the ledge clears stale lockTimerMs immediately
  state.lockTimerMs = 420;
  ({ state } = moveSessionPiece(state, -1)); // ungrounded again
  assert.equal(state.lockTimerMs, 0);
});

test('tickGameSession carries gravity overshoot and advances multiple rows when dtMs exceeds 2x dropInterval', () => {
  let { state } = startGameSession('marathon', 5, fixedRng); // dropInterval < 1000
  const startY = state.currentPiece!.y;
  const interval = state.dropInterval;

  ({ state } = tickGameSession(state, interval * 2 + 25, 380, fixedRng));
  assert.equal(state.currentPiece?.y, startY + 2);
  assert.equal(state.dropCounterMs, 25);
});

test('holdSessionPiece resets timers on blocked gameover and locking entirely above skyline ends the game', () => {
  let { state } = startGameSession('marathon', 1, fixedRng);
  // Block spawn zone so hold triggers gameover
  for (let x = 3; x <= 6; x++) {
    state.board[0][x] = 'j';
    state.board[1][x] = 'j';
  }
  state.lockTimerMs = 350;
  state.lockResets = 4;
  state.dropCounterMs = 90;
  const blocked = holdSessionPiece(state, fixedRng);
  assert.equal(blocked.state.status, 'gameover');
  assert.equal(blocked.events.gameOver, true);
  assert.equal(blocked.state.lockTimerMs, 0);
  assert.equal(blocked.state.lockResets, 0);
  assert.equal(blocked.state.dropCounterMs, 0);

  // Locking with every filled cell above row 0 triggers lock-out gameover
  let { state: lockOutState } = startGameSession('marathon', 1, fixedRng);
  lockOutState.board[0][4] = 'i';
  lockOutState.board[0][5] = 'i';
  lockOutState.board[0][6] = 'i';
  lockOutState.currentPiece = {
    ...createPiece('T'),
    x: 4,
    y: -2, // row 0 is at y=-2, row 1 is at y=-1 (all < 0), resting on row 0
  };
  lockOutState.lockTimerMs = 490;
  const lockedOut = tickGameSession(lockOutState, 20, 380, fixedRng);
  assert.equal(lockedOut.state.status, 'gameover');
  assert.equal(lockedOut.events.gameOver, true);
});
