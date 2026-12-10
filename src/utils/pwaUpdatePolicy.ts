import type { GameStatus } from '../game/types';

export function shouldDeferPWAUpdate(status: GameStatus): boolean {
  return status === 'playing';
}

export function shouldShowUpdatePrompt(
  status: GameStatus,
  needsRefresh: boolean,
  dismissed: boolean
): boolean {
  if (!needsRefresh || dismissed) {
    return false;
  }
  return !shouldDeferPWAUpdate(status);
}
