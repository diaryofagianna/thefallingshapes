import type { GameStatus } from './types';

export interface ActivePlayTracker {
  accumulatedMs: number;
}

export function createActivePlayTracker(): ActivePlayTracker {
  return { accumulatedMs: 0 };
}

export function accumulateActivePlayMs(
  tracker: ActivePlayTracker,
  status: GameStatus,
  dtMs: number,
  isDocumentHidden = false
): number {
  if (status !== 'playing' || isDocumentHidden || !Number.isFinite(dtMs) || dtMs <= 0) {
    return tracker.accumulatedMs;
  }
  tracker.accumulatedMs += dtMs;
  return tracker.accumulatedMs;
}

export function consumeWholePlaySeconds(tracker: ActivePlayTracker): number {
  const wholeSeconds = Math.floor(tracker.accumulatedMs / 1000);
  if (wholeSeconds <= 0) {
    return 0;
  }
  tracker.accumulatedMs -= wholeSeconds * 1000;
  return wholeSeconds;
}

export function consumeFinalPlaySeconds(tracker: ActivePlayTracker): number {
  const roundedSeconds = Math.max(0, Math.round(tracker.accumulatedMs / 1000));
  tracker.accumulatedMs = 0;
  return roundedSeconds;
}
