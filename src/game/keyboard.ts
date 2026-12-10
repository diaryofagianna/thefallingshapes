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
  isFormControl?: boolean;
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

const INTERACTIVE_SELECTOR = [
  'button',
  'a[href]',
  'a',
  'input',
  'select',
  'textarea',
  '[contenteditable="true"]',
  '[contenteditable=""]',
  '[role="button"]',
  '[role="switch"]',
  '[role="slider"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="tab"]',
].join(', ');

const FORM_CONTROL_SELECTOR = [
  'input',
  'select',
  'textarea',
  '[contenteditable="true"]',
  '[contenteditable=""]',
  '[role="slider"]',
].join(', ');

export interface ElementLike {
  matches(selector: string): boolean;
  getAttribute(name: string): string | null;
  closest(selector: string): ElementLike | null;
}

function isDisabledOrHiddenControl(el: ElementLike): boolean {
  if (el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true') {
    return true;
  }
  return Boolean(el.closest('[aria-hidden="true"]'));
}

function matchesActiveControl(target: unknown, selector: string): boolean {
  if (
    !target ||
    typeof target !== 'object' ||
    typeof (target as ElementLike).closest !== 'function'
  ) {
    return false;
  }
  const control = (target as ElementLike).closest(selector);
  if (!control || isDisabledOrHiddenControl(control)) {
    return false;
  }
  return true;
}

export function isInteractiveTargetElement(target: EventTarget | null): boolean {
  return matchesActiveControl(target, INTERACTIVE_SELECTOR);
}

export function isFormControlElement(target: EventTarget | null): boolean {
  return matchesActiveControl(target, FORM_CONTROL_SELECTOR);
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
  const { status, isInteractiveTarget, isFormControl = false } = context;

  if (isFormControl) {
    return NO_ACTION;
  }

  if (isInteractiveTarget) {
    if (status === 'paused' && key === 'Escape' && !repeat) {
      return { type: 'togglePause', preventDefault: true };
    }
    return NO_ACTION;
  }

  if (status === 'title' || status === 'gameover') {
    if ((key === 'Enter' || key === ' ') && !repeat) {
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
  if (key === ' ' && !repeat) {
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
