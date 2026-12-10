import type { GameMode, GameSettings, GameStats, ScoreEntry } from './types';

const SCORES_KEY = 'gianna_tetris_scores';
const SETTINGS_KEY = 'gianna_tetris_settings';
const STATS_KEY = 'gianna_tetris_stats';
const MAX_ENTRIES_PER_MODE = 5;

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

export function loadSettings(): GameSettings {
  const defaults = getDefaultSettings();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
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

export function saveSettings(settings: GameSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStats(): GameStats {
  const empty: GameStats = {
    gamesPlayed: 0,
    totalLines: 0,
    totalPlaySeconds: 0,
    bestMarathonScore: 0,
    bestZenScore: 0,
    bestCombo: 0,
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<GameStats>;
    return {
      gamesPlayed: typeof parsed.gamesPlayed === 'number' ? parsed.gamesPlayed : 0,
      totalLines: typeof parsed.totalLines === 'number' ? parsed.totalLines : 0,
      totalPlaySeconds:
        typeof parsed.totalPlaySeconds === 'number' ? parsed.totalPlaySeconds : 0,
      bestMarathonScore:
        typeof parsed.bestMarathonScore === 'number' ? parsed.bestMarathonScore : 0,
      bestZenScore: typeof parsed.bestZenScore === 'number' ? parsed.bestZenScore : 0,
      bestCombo: typeof parsed.bestCombo === 'number' ? parsed.bestCombo : 0,
    };
  } catch {
    return empty;
  }
}

export function recordGameStats(run: {
  mode: GameMode;
  score: number;
  lines: number;
  maxCombo: number;
  durationSeconds: number;
}): GameStats {
  const prev = loadStats();
  const next: GameStats = {
    gamesPlayed: prev.gamesPlayed + 1,
    totalLines: prev.totalLines + run.lines,
    totalPlaySeconds: prev.totalPlaySeconds + Math.max(0, Math.round(run.durationSeconds)),
    bestMarathonScore:
      run.mode === 'marathon'
        ? Math.max(prev.bestMarathonScore, run.score)
        : prev.bestMarathonScore,
    bestZenScore:
      run.mode === 'zen' ? Math.max(prev.bestZenScore, run.score) : prev.bestZenScore,
    bestCombo: Math.max(prev.bestCombo, run.maxCombo),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STATS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function getSavedScores(mode?: GameMode): ScoreEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SCORES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const normalized: ScoreEntry[] = parsed
      .filter(
        (entry): entry is Partial<ScoreEntry> & { score: number; lines: number; level: number; date: number } =>
          typeof entry === 'object' &&
          entry !== null &&
          typeof entry.score === 'number' &&
          typeof entry.lines === 'number' &&
          typeof entry.level === 'number' &&
          typeof entry.date === 'number'
      )
      .map((entry) => ({
        score: entry.score,
        lines: entry.lines,
        level: entry.level,
        mode: entry.mode === 'zen' ? 'zen' : 'marathon',
        maxCombo: typeof entry.maxCombo === 'number' ? entry.maxCombo : 0,
        date: entry.date,
      }));

    const filtered = mode ? normalized.filter((e) => e.mode === mode) : normalized;
    return filtered.sort((a, b) => b.score - a.score).slice(0, MAX_ENTRIES_PER_MODE);
  } catch {
    return [];
  }
}

export function getBestScore(mode: GameMode = 'marathon'): number {
  const scores = getSavedScores(mode);
  return scores.length > 0 ? scores[0].score : 0;
}

export function saveNewScore(
  score: number,
  lines: number,
  level: number,
  mode: GameMode,
  maxCombo: number
): { scores: ScoreEntry[]; newestDate: number } {
  const newestDate = Date.now();
  const all = getSavedScores();
  const entry: ScoreEntry = { score, lines, level, mode, maxCombo, date: newestDate };
  const marathonScores = [...all.filter((s) => s.mode === 'marathon'), ...(mode === 'marathon' ? [entry] : [])]
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_ENTRIES_PER_MODE);
  const zenScores = [...all.filter((s) => s.mode === 'zen'), ...(mode === 'zen' ? [entry] : [])]
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_ENTRIES_PER_MODE);

  const combined = [...marathonScores, ...zenScores];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SCORES_KEY, JSON.stringify(combined));
    } catch {
      // Ignore storage quota errors
    }
  }
  return {
    scores: mode === 'zen' ? zenScores : marathonScores,
    newestDate,
  };
}
