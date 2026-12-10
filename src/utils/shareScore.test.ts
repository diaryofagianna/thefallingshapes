import test from 'node:test';
import assert from 'node:assert/strict';
import { buildShareScoreText, shareScoreText } from './shareScore';

test('buildShareScoreText formats summary cleanly with optional combo', () => {
  const withoutCombo = buildShareScoreText({
    mode: 'zen',
    score: 1200,
    lines: 8,
    maxCombo: 1,
  });
  assert.match(withoutCombo, /^la chute des formes\nmode: zen · points: 1,200 · lines: 8$/);
  assert.doesNotMatch(withoutCombo, /best combo|little gianna|pour les moments/);

  const withCombo = buildShareScoreText({
    mode: 'marathon',
    score: 5400,
    lines: 24,
    maxCombo: 4,
  });
  assert.match(withCombo, /best combo: 4×/);
});

test('shareScoreText prefers Web Share API when supported and handles user cancellation', async () => {
  let sharedPayload: { title?: string; text?: string } | undefined;
  const outcome = await shareScoreText('hello score', {
    navigatorObj: {
      canShare: () => true,
      share: async (data) => {
        sharedPayload = data;
      },
      clipboard: {
        writeText: async () => {
          throw new Error('should not call clipboard when share succeeds');
        },
      },
    },
    copyViaExecCommand: () => false,
  });
  assert.equal(outcome, 'shared');
  assert.equal(sharedPayload?.text, 'hello score');

  const cancelled = await shareScoreText('hello score', {
    navigatorObj: {
      share: async () => {
        const err = new Error('User cancelled');
        err.name = 'AbortError';
        throw err;
      },
    },
    copyViaExecCommand: () => true,
  });
  assert.equal(cancelled, 'cancelled');
});

test('shareScoreText falls back to Clipboard API, then execCommand, then manual', async () => {
  let copiedValue = '';
  const viaClipboard = await shareScoreText('score text', {
    navigatorObj: {
      clipboard: {
        writeText: async (text) => {
          copiedValue = text;
        },
      },
    },
    copyViaExecCommand: () => false,
  });
  assert.equal(viaClipboard, 'copied');
  assert.equal(copiedValue, 'score text');

  const viaExec = await shareScoreText('score text', {
    navigatorObj: {
      share: async () => {
        throw new Error('Share blocked');
      },
      clipboard: {
        writeText: async () => {
          throw new Error('Clipboard denied');
        },
      },
    },
    copyViaExecCommand: () => true,
  });
  assert.equal(viaExec, 'copied');

  const manual = await shareScoreText('score text', {
    navigatorObj: {},
    copyViaExecCommand: () => false,
  });
  assert.equal(manual, 'manual');
});
