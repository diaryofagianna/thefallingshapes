import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldDeferPWAUpdate, shouldShowUpdatePrompt } from './pwaUpdatePolicy';

test('PWA updates are always deferred during active gameplay and only prompted when idle/paused/ended', () => {
  assert.equal(shouldDeferPWAUpdate('playing'), true);
  assert.equal(shouldDeferPWAUpdate('paused'), false);
  assert.equal(shouldDeferPWAUpdate('title'), false);
  assert.equal(shouldDeferPWAUpdate('gameover'), false);

  assert.equal(shouldShowUpdatePrompt('playing', true, false), false);
  assert.equal(shouldShowUpdatePrompt('title', true, false), true);
  assert.equal(shouldShowUpdatePrompt('paused', true, false), true);
  assert.equal(shouldShowUpdatePrompt('gameover', true, false), true);
  assert.equal(shouldShowUpdatePrompt('title', false, false), false);
  assert.equal(shouldShowUpdatePrompt('title', true, true), false);
});
