import type { GameStatus } from './types';

export interface KeyboardEventLike {
  key: string;
  repeat: boolean;
  defaultPrevented: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
}

export interface KeyboardContext {
  status: GameStatus;
  hasBlockingModal: boolean;
  hasLocalModalOpen: boolean;
  isInteractiveTarget: boolean;
}

export type KeyboardAction =
  | { type: 'none'; preventDefault: false }
  | { type: 'closeModals'; preventDefault: false }
  | { type: 'startGame'; preventDefault: true }
  | { type: 'move'; direction: -1 | 1; preventDefault: true }
  | { type: 'rotate'; direction: 1 | -1; preventDefault: true }
  | { type: 'softDrop'; preventDefault: true }
  | { type: 'hardDrop'; preventDefault: true }
  | { type: 'hold'; preventDefault: true }
  | { type: 'togglePause'; preventDefault: true }
  | { type: 'toggleSound'; preventDefault: true };

const NO_ACTION: KeyboardAction = { type: 'none', preventDefault: false };

export function isInteractiveTargetElement(target: EventTarget | null): boolean {
  if (!target || typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) {
    return false;
  }
  return Boolean(
    target.closest(
      'button, a, input, select, textarea, [role="button"], [role="switch"]'
    )
  );
}

export function resolveKeyboardAction(
  event: KeyboardEventLike,
  context: KeyboardContext
): KeyboardAction {
  if (event.defaultPrevented) {
    return NO_ACTION;
  }

  if (context.hasBlockingModal) {
    if (event.key === 'Escape' && context.hasLocalModalOpen) {
      return { type: 'closeModals', preventDefault: false };
    }
    return NO_ACTION;
  }

  if (event.ctrlKey || event.metaKey || event.altKey) {
    return NO_ACTION;
  }

  const { key, repeat } = event;
  const { status, isInteractiveTarget } = context;

  if (status === 'title' || status === 'gameover') {
    if ((key === 'Enter' || key === ' ') && !repeat && !isInteractiveTarget) {
      return { type: 'startGame', preventDefault: true };
    }
    return NO_ACTION;
  }

  if (status === 'paused') {
    if ((key === 'p' || key === 'P' || key === 'Escape') && !repeat) {
      return { type: 'togglePause', preventDefault: true };
    }
    if ((key === 'm' || key === 'M') && !repeat) {
      return { type: 'toggleSound', preventDefault: true };
    }
    return NO_ACTION;
  }

  if (key === 'ArrowLeft') {
    return { type: 'move', direction: -1, preventDefault: true };
  }
  if (key === 'ArrowRight') {
    return { type: 'move', direction: 1, preventDefault: true };
  }
  if ((key === 'ArrowUp' || key === 'x' || key === 'X') && !repeat) {
    return { type: 'rotate', direction: 1, preventDefault: true };
  }
  if ((key === 'z' || key === 'Z') && !repeat) {
    return { type: 'rotate', direction: -1, preventDefault: true };
  }
  if (key === 'ArrowDown') {
    return { type: 'softDrop', preventDefault: true };
  }
  if (key === ' ' && !repeat && !isInteractiveTarget) {
    return { type: 'hardDrop', preventDefault: true };
  }
  if ((key === 'c' || key === 'C' || key === 'Shift') && !repeat) {
    return { type: 'hold', preventDefault: true };
  }
  if ((key === 'p' || key === 'P' || key === 'Escape') && !repeat) {
    return { type: 'togglePause', preventDefault: true };
  }
  if ((key === 'm' || key === 'M') && !repeat) {
    return { type: 'toggleSound', preventDefault: true };
  }

  return NO_ACTION;
}
