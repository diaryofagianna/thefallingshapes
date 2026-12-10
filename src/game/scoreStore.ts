import type { GameMode, GameSettings, GameStats, ScoreEntry } from './types';

const SCORES_KEY = 'gianna_tetris_scores';
const SETTINGS_KEY = 'gianna_tetris_settings';
const STATS_KEY = 'gianna_tetris_stats';
const MAX_ENTRIES_PER_MODE = 5;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function sanitizeNonNegativeInt(value: unknown, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.round(value));
}

export function formatDuration(seconds: number): string {
  const safeSeconds = sanitizeNonNegativeInt(seconds, 0);
  const hours = Math.floor(safeSeconds / 3600);
  const mins = Math.floor((safeSeconds % 3600) / 60);
  const secs = safeSeconds % 60;
  if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

export function getDefaultSettings(): GameSettings {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return {
    soundEnabled: true,
    volume: 0.75,
    startLevel: 1,
    ghostEnabled: true,
    nextCount: 3,
    patternOverlay: false,
    reduceMotion: Boolean(prefersReduced),
    autoPauseOnTabSwitch: true,
  };
}

export function loadSettings(storage?: StorageLike): GameSettings {
  const defaults = getDefaultSettings();
  const store = resolveStorage(storage);
  if (!store) return defaults;
  try {
    const raw = store.getItem(SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean'
          ? parsed.soundEnabled
          : defaults.soundEnabled,
      volume:
        typeof parsed.volume === 'number' && parsed.volume >= 0 && parsed.volume <= 1
          ? parsed.volume
          : defaults.volume,
      startLevel:
        typeof parsed.startLevel === 'number' &&
        Number.isInteger(parsed.startLevel) &&
        parsed.startLevel >= 1 &&
        parsed.startLevel <= 5
          ? parsed.startLevel
          : defaults.startLevel,
      ghostEnabled:
        typeof parsed.ghostEnabled === 'boolean'
          ? parsed.ghostEnabled
          : defaults.ghostEnabled,
      nextCount: parsed.nextCount === 1 || parsed.nextCount === 3 ? parsed.nextCount : 3,
      patternOverlay:
        typeof parsed.patternOverlay === 'boolean'
          ? parsed.patternOverlay
          : defaults.patternOverlay,
      reduceMotion:
        typeof parsed.reduceMotion === 'boolean'
          ? parsed.reduceMotion
          : defaults.reduceMotion,
      autoPauseOnTabSwitch:
        typeof parsed.autoPauseOnTabSwitch === 'boolean'
          ? parsed.autoPauseOnTabSwitch
          : defaults.autoPauseOnTabSwitch,
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: GameSettings, storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStats(storage?: StorageLike): GameStats {
  const empty: GameStats = {
    gamesPlayed: 0,
    totalLines: 0,
    totalPlaySeconds: 0,
    bestMarathonScore: 0,
    bestZenScore: 0,
    bestCombo: 0,
  };
  const store = resolveStorage(storage);
  if (!store) return empty;
  try {
    const raw = store.getItem(STATS_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<GameStats>;
    return {
      gamesPlayed: sanitizeNonNegativeInt(parsed.gamesPlayed, 0),
      totalLines: sanitizeNonNegativeInt(parsed.totalLines, 0),
      totalPlaySeconds: sanitizeNonNegativeInt(parsed.totalPlaySeconds, 0),
      bestMarathonScore: sanitizeNonNegativeInt(parsed.bestMarathonScore, 0),
      bestZenScore: sanitizeNonNegativeInt(parsed.bestZenScore, 0),
      bestCombo: sanitizeNonNegativeInt(parsed.bestCombo, 0),
    };
  } catch {
    return empty;
  }
}

function saveStats(stats: GameStats, storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordActivePlayTime(
  durationSeconds: number,
  storage?: StorageLike
): GameStats {
  const safeSeconds = sanitizeNonNegativeInt(durationSeconds, 0);
  const prev = loadStats(storage);
  if (safeSeconds <= 0) {
    return prev;
  }
  const next: GameStats = {
    ...prev,
    totalPlaySeconds: prev.totalPlaySeconds + safeSeconds,
  };
  saveStats(next, storage);
  return next;
}

export function recordGameStats(
  run: {
    mode: GameMode;
    score: number;
    lines: number;
    maxCombo: number;
    durationSeconds: number;
  },
  storage?: StorageLike
): GameStats {
  const prev = loadStats(storage);
  const safeScore = sanitizeNonNegativeInt(run.score, 0);
  const safeLines = sanitizeNonNegativeInt(run.lines, 0);
  const safeCombo = sanitizeNonNegativeInt(run.maxCombo, 0);
  const safeDuration = sanitizeNonNegativeInt(run.durationSeconds, 0);

  const next: GameStats = {
    gamesPlayed: prev.gamesPlayed + 1,
    totalLines: prev.totalLines + safeLines,
    totalPlaySeconds: prev.totalPlaySeconds + safeDuration,
    bestMarathonScore:
      run.mode === 'marathon'
        ? Math.max(prev.bestMarathonScore, safeScore)
        : prev.bestMarathonScore,
    bestZenScore:
      run.mode === 'zen' ? Math.max(prev.bestZenScore, safeScore) : prev.bestZenScore,
    bestCombo: Math.max(prev.bestCombo, safeCombo),
  };
  saveStats(next, storage);
  return next;
}

function readNormalizedScores(storage?: StorageLike): ScoreEntry[] {
  const store = resolveStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(SCORES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (
          entry
        ): entry is Partial<ScoreEntry> & {
          score: number;
          lines: number;
          level: number;
          date: number;
        } =>
          typeof entry === 'object' &&
          entry !== null &&
          typeof entry.score === 'number' &&
          Number.isFinite(entry.score) &&
          typeof entry.lines === 'number' &&
          Number.isFinite(entry.lines) &&
          typeof entry.level === 'number' &&
          Number.isFinite(entry.level) &&
          typeof entry.date === 'number' &&
          Number.isFinite(entry.date)
      )
      .map((entry) => ({
        score: sanitizeNonNegativeInt(entry.score, 0),
        lines: sanitizeNonNegativeInt(entry.lines, 0),
        level: Math.max(1, sanitizeNonNegativeInt(entry.level, 1)),
        mode: entry.mode === 'zen' ? 'zen' : 'marathon',
        maxCombo: sanitizeNonNegativeInt(entry.maxCombo, 0),
        date: entry.date,
      }));
  } catch {
    return [];
  }
}

function sortAndCapModeScores(entries: ScoreEntry[], targetMode: GameMode): ScoreEntry[] {
  return entries
    .filter((entry) => entry.mode === targetMode)
    .sort((a, b) => b.score - a.score || b.date - a.date)
    .slice(0, MAX_ENTRIES_PER_MODE);
}

export function getSavedScores(mode?: GameMode, storage?: StorageLike): ScoreEntry[] {
  const normalized = readNormalizedScores(storage);
  if (mode) {
    return sortAndCapModeScores(normalized, mode);
  }
  return [
    ...sortAndCapModeScores(normalized, 'marathon'),
    ...sortAndCapModeScores(normalized, 'zen'),
  ];
}

export function getBestScore(mode: GameMode = 'marathon', storage?: StorageLike): number {
  const scores = getSavedScores(mode, storage);
  return scores.length > 0 ? scores[0].score : 0;
}

export function saveNewScore(
  score: number,
  lines: number,
  level: number,
  mode: GameMode,
  maxCombo: number,
  options: { storage?: StorageLike; now?: number } = {}
): { scores: ScoreEntry[]; newestDate: number } {
  const newestDate = options.now ?? Date.now();
  const all = readNormalizedScores(options.storage);
  const entry: ScoreEntry = {
    score: sanitizeNonNegativeInt(score, 0),
    lines: sanitizeNonNegativeInt(lines, 0),
    level: Math.max(1, sanitizeNonNegativeInt(level, 1)),
    mode,
    maxCombo: sanitizeNonNegativeInt(maxCombo, 0),
    date: newestDate,
  };

  const marathonScores = sortAndCapModeScores(
    mode === 'marathon' ? [...all, entry] : all,
    'marathon'
  );
  const zenScores = sortAndCapModeScores(
    mode === 'zen' ? [...all, entry] : all,
    'zen'
  );

  const combined = [...marathonScores, ...zenScores];
  const store = resolveStorage(options.storage);
  if (store) {
    try {
      store.setItem(SCORES_KEY, JSON.stringify(combined));
    } catch {
      // Ignore storage quota errors
    }
  }
  return {
    scores: mode === 'zen' ? zenScores : marathonScores,
    newestDate,
  };
}
