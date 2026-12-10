import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveKeyboardAction,
  type KeyboardContext,
  type KeyboardEventLike,
} from './keyboard';

function makeEvent(overrides: Partial<KeyboardEventLike> = {}): KeyboardEventLike {
  return {
    key: '',
    repeat: false,
    defaultPrevented: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    ...overrides,
  };
}

function makeContext(overrides: Partial<KeyboardContext> = {}): KeyboardContext {
  return {
    status: 'playing',
    hasBlockingModal: false,
    hasLocalModalOpen: false,
    isInteractiveTarget: false,
    ...overrides,
  };
}

test('playing state maps all documented keyboard controls accurately', () => {
  const ctx = makeContext({ status: 'playing' });

  assert.deepEqual(resolveKeyboardAction(makeEvent({ key: 'ArrowLeft' }), ctx), {
    type: 'move',
    direction: -1,
    preventDefault: true,
  });
  assert.deepEqual(resolveKeyboardAction(makeEvent({ key: 'ArrowRight' }), ctx), {
    type: 'move',
    direction: 1,
    preventDefault: true,
  });
  assert.deepEqual(resolveKeyboardAction(makeEvent({ key: 'ArrowDown' }), ctx), {
    type: 'softDrop',
    preventDefault: true,
  });
  assert.deepEqual(resolveKeyboardAction(makeEvent({ key: ' ' }), ctx), {
    type: 'hardDrop',
    preventDefault: true,
  });

  for (const key of ['ArrowUp', 'x', 'X']) {
    assert.deepEqual(resolveKeyboardAction(makeEvent({ key }), ctx), {
      type: 'rotate',
      direction: 1,
      preventDefault: true,
    });
  }
  for (const key of ['z', 'Z']) {
    assert.deepEqual(resolveKeyboardAction(makeEvent({ key }), ctx), {
      type: 'rotate',
      direction: -1,
      preventDefault: true,
    });
  }
  for (const key of ['c', 'C', 'Shift']) {
    assert.deepEqual(resolveKeyboardAction(makeEvent({ key }), ctx), {
      type: 'hold',
      preventDefault: true,
    });
  }
  for (const key of ['p', 'P', 'Escape']) {
    assert.deepEqual(resolveKeyboardAction(makeEvent({ key }), ctx), {
      type: 'togglePause',
      preventDefault: true,
    });
  }
  for (const key of ['m', 'M']) {
    assert.deepEqual(resolveKeyboardAction(makeEvent({ key }), ctx), {
      type: 'toggleSound',
      preventDefault: true,
    });
  }
});

test('repeat policy allows continuous move/softDrop while blocking accidental repeat on rotate/hardDrop/hold/pause/mute', () => {
  const ctx = makeContext({ status: 'playing' });

  assert.equal(resolveKeyboardAction(makeEvent({ key: 'ArrowLeft', repeat: true }), ctx).type, 'move');
  assert.equal(resolveKeyboardAction(makeEvent({ key: 'ArrowRight', repeat: true }), ctx).type, 'move');
  assert.equal(resolveKeyboardAction(makeEvent({ key: 'ArrowDown', repeat: true }), ctx).type, 'softDrop');

  for (const key of ['ArrowUp', 'x', 'z', ' ', 'c', 'Shift', 'p', 'Escape', 'm']) {
    assert.equal(
      resolveKeyboardAction(makeEvent({ key, repeat: true }), ctx).type,
      'none',
      `expected repeat of ${key} to be ignored`
    );
  }
});

test('title and gameover states start only on non-repeat Enter/Space outside interactive targets', () => {
  for (const status of ['title', 'gameover'] as const) {
    const ctx = makeContext({ status });
    assert.deepEqual(resolveKeyboardAction(makeEvent({ key: 'Enter' }), ctx), {
      type: 'startGame',
      preventDefault: true,
    });
    assert.deepEqual(resolveKeyboardAction(makeEvent({ key: ' ' }), ctx), {
      type: 'startGame',
      preventDefault: true,
    });
    assert.equal(
      resolveKeyboardAction(makeEvent({ key: 'Enter', repeat: true }), ctx).type,
      'none'
    );
    assert.equal(
      resolveKeyboardAction(
        makeEvent({ key: ' ' }),
        makeContext({ status, isInteractiveTarget: true })
      ).type,
      'none'
    );
    for (const key of ['ArrowLeft', 'ArrowUp', 'c', 'p', 'm']) {
      assert.equal(resolveKeyboardAction(makeEvent({ key }), ctx).type, 'none');
    }
  }
});

test('paused state only accepts P, Escape, and M', () => {
  const ctx = makeContext({ status: 'paused' });

  for (const key of ['p', 'P', 'Escape']) {
    assert.equal(resolveKeyboardAction(makeEvent({ key }), ctx).type, 'togglePause');
  }
  for (const key of ['m', 'M']) {
    assert.equal(resolveKeyboardAction(makeEvent({ key }), ctx).type, 'toggleSound');
  }
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' ', 'c', 'Enter']) {
    assert.equal(resolveKeyboardAction(makeEvent({ key }), ctx).type, 'none');
  }
});

test('interactive targets, blocking modals, defaultPrevented, and modifier chords are respected', () => {
  // Space on focused button should activate the button, not hard-drop
  assert.equal(
    resolveKeyboardAction(
      makeEvent({ key: ' ' }),
      makeContext({ status: 'playing', isInteractiveTarget: true })
    ).type,
    'none'
  );

  // Blocking modal intercepts gameplay keys and closes only local modals on Escape
  assert.deepEqual(
    resolveKeyboardAction(
      makeEvent({ key: 'Escape' }),
      makeContext({ status: 'playing', hasBlockingModal: true, hasLocalModalOpen: true })
    ),
    { type: 'closeModals', preventDefault: false }
  );
  assert.equal(
    resolveKeyboardAction(
      makeEvent({ key: 'Escape' }),
      makeContext({ status: 'playing', hasBlockingModal: true, hasLocalModalOpen: false })
    ).type,
    'none'
  );
  assert.equal(
    resolveKeyboardAction(
      makeEvent({ key: 'ArrowLeft' }),
      makeContext({ status: 'playing', hasBlockingModal: true, hasLocalModalOpen: true })
    ).type,
    'none'
  );

  // Already-handled events are ignored
  assert.equal(
    resolveKeyboardAction(makeEvent({ key: 'ArrowLeft', defaultPrevented: true }), makeContext()).type,
    'none'
  );

  // Browser/OS modifier shortcuts (Ctrl+C, Cmd+M, Alt+ArrowLeft, etc.) never trigger game actions
  assert.equal(
    resolveKeyboardAction(makeEvent({ key: 'c', ctrlKey: true }), makeContext()).type,
    'none'
  );
  assert.equal(
    resolveKeyboardAction(makeEvent({ key: 'm', metaKey: true }), makeContext()).type,
    'none'
  );
  assert.equal(
    resolveKeyboardAction(makeEvent({ key: 'ArrowLeft', altKey: true }), makeContext()).type,
    'none'
  );
});
