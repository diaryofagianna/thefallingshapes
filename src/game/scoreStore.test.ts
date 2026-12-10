import test from 'node:test';
import assert from 'node:assert/strict';
import {
  accumulateActivePlayMs,
  consumeFinalPlaySeconds,
  consumeWholePlaySeconds,
  createActivePlayTracker,
} from './playTime';
import {
  formatDuration,
  getBestScore,
  getSavedScores,
  loadStats,
  recordActivePlayTime,
  recordGameStats,
  saveNewScore,
  type StorageLike,
} from './scoreStore';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

test('Marathon and Zen top-5 leaderboards never evict each other', () => {
  const storage = createMemoryStorage();

  // Fill Marathon with 5 high scores (1000..5000)
  for (let i = 1; i <= 5; i++) {
    saveNewScore(i * 1000, i * 10, i, 'marathon', i, {
      storage,
      now: 1000 + i,
    });
  }

  // Save lower Zen scores (120..420) — previously truncated by cross-mode slice(0, 5)
  saveNewScore(120, 2, 1, 'zen', 1, { storage, now: 2001 });
  saveNewScore(420, 5, 2, 'zen', 2, { storage, now: 2002 });
  saveNewScore(250, 3, 1, 'zen', 1, { storage, now: 2003 });

  // Saving another Marathon score must preserve all Zen scores!
  saveNewScore(6000, 60, 6, 'marathon', 4, { storage, now: 3001 });

  const marathon = getSavedScores('marathon', storage);
  const zen = getSavedScores('zen', storage);

  assert.deepEqual(
    marathon.map((e) => e.score),
    [6000, 5000, 4000, 3000, 2000]
  );
  assert.deepEqual(
    zen.map((e) => e.score),
    [420, 250, 120]
  );
  assert.equal(getBestScore('marathon', storage), 6000);
  assert.equal(getBestScore('zen', storage), 420);

  // Fill Zen beyond 5 scores and confirm Marathon stays intact and Zen caps at top 5
  saveNewScore(900, 9, 2, 'zen', 3, { storage, now: 4001 });
  saveNewScore(750, 7, 2, 'zen', 2, { storage, now: 4002 });
  saveNewScore(50, 1, 1, 'zen', 0, { storage, now: 4003 });
  saveNewScore(1100, 12, 3, 'zen', 3, { storage, now: 4004 });

  // Add another low Marathon score and confirm Zen top 5 is untouched
  saveNewScore(500, 4, 1, 'marathon', 1, { storage, now: 5001 });

  assert.deepEqual(
    getSavedScores('marathon', storage).map((e) => e.score),
    [6000, 5000, 4000, 3000, 2000]
  );
  assert.deepEqual(
    getSavedScores('zen', storage).map((e) => e.score),
    [1100, 900, 750, 420, 250]
  );
  assert.equal(getSavedScores(undefined, storage).length, 10);
});

test('recordGameStats tracks Marathon and Zen personal bests independently', () => {
  const storage = createMemoryStorage();

  recordGameStats(
    { mode: 'marathon', score: 3400, lines: 18, maxCombo: 3, durationSeconds: 95 },
    storage
  );
  recordGameStats(
    { mode: 'zen', score: 850, lines: 9, maxCombo: 2, durationSeconds: 140 },
    storage
  );
  recordGameStats(
    { mode: 'marathon', score: 1200, lines: 8, maxCombo: 5, durationSeconds: 40 },
    storage
  );
  recordGameStats(
    { mode: 'zen', score: 1500, lines: 15, maxCombo: 4, durationSeconds: 210 },
    storage
  );

  const stats = loadStats(storage);
  assert.equal(stats.gamesPlayed, 4);
  assert.equal(stats.totalLines, 50);
  assert.equal(stats.totalPlaySeconds, 485);
  assert.equal(stats.bestMarathonScore, 3400);
  assert.equal(stats.bestZenScore, 1500);
  assert.equal(stats.bestCombo, 5);
});

test('scoreStore safely ignores corrupted JSON and non-finite numbers', () => {
  const storage = createMemoryStorage();
  storage.setItem('gianna_tetris_scores', '{broken json');
  storage.setItem('gianna_tetris_stats', '{"totalPlaySeconds": -10, "gamesPlayed": "bad"}');

  assert.deepEqual(getSavedScores('marathon', storage), []);
  assert.deepEqual(getSavedScores('zen', storage), []);

  const stats = loadStats(storage);
  assert.equal(stats.totalPlaySeconds, 0);
  assert.equal(stats.gamesPlayed, 0);

  saveNewScore(Number.NaN, -5, 0, 'zen', -2, { storage, now: 9000 });
  const saved = getSavedScores('zen', storage);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].score, 0);
  assert.equal(saved[0].lines, 0);
  assert.equal(saved[0].level, 1);
  assert.equal(saved[0].maxCombo, 0);
});

test('ActivePlayTracker excludes paused, hidden, title, and gameover time without double-counting', () => {
  const storage = createMemoryStorage();
  const tracker = createActivePlayTracker();

  // Idle / paused / hidden ticks must not accumulate
  accumulateActivePlayMs(tracker, 'title', 5000, false);
  accumulateActivePlayMs(tracker, 'paused', 60000, false);
  accumulateActivePlayMs(tracker, 'playing', 15000, true);
  accumulateActivePlayMs(tracker, 'gameover', 10000, false);
  assert.equal(tracker.accumulatedMs, 0);

  // Active playing ticks accumulate cleanly
  accumulateActivePlayMs(tracker, 'playing', 2400, false);
  accumulateActivePlayMs(tracker, 'playing', 1300, false);
  assert.equal(tracker.accumulatedMs, 3700);

  // Partial flush on tab switch commits 3 whole seconds and retains 700ms remainder
  const flushedWhole = consumeWholePlaySeconds(tracker);
  assert.equal(flushedWhole, 3);
  assert.equal(tracker.accumulatedMs, 700);
  recordActivePlayTime(flushedWhole, storage);

  // Resume and play another 1.9s -> total remaining 2.6s -> rounds to 3s on finish
  accumulateActivePlayMs(tracker, 'playing', 1900, false);
  const finalSec = consumeFinalPlaySeconds(tracker);
  assert.equal(finalSec, 3);
  assert.equal(tracker.accumulatedMs, 0);

  recordGameStats(
    { mode: 'zen', score: 300, lines: 3, maxCombo: 1, durationSeconds: finalSec },
    storage
  );

  const stats = loadStats(storage);
  assert.equal(stats.totalPlaySeconds, 6);
  assert.equal(stats.gamesPlayed, 1);
  assert.equal(formatDuration(59), '59s');
  assert.equal(formatDuration(125), '2m 5s');
  assert.equal(formatDuration(3665), '1h 1m 5s');
});

test('loadSettings rejects non-integer startLevel floats', async () => {
  const { loadSettings } = await import('./scoreStore');
  const storage = createMemoryStorage();
  storage.setItem(
    'gianna_tetris_settings',
    JSON.stringify({ startLevel: 2.5, volume: 0.5 })
  );
  const loaded = loadSettings(storage);
  assert.equal(loaded.startLevel, 1);
  assert.equal(loaded.volume, 0.5);
});
