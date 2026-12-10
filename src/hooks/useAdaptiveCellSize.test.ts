import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOARD_COLS,
  BOARD_ROWS,
  computeAdaptiveLayoutMetrics,
  getChromeAllowances,
  HARD_MIN_CELL_SIZE,
} from './useAdaptiveCellSize';

function assertFitsViewport(width: number, height: number) {
  const metrics = computeAdaptiveLayoutMetrics(width, height);
  const { verticalChrome, horizontalChrome } = getChromeAllowances(width, height);
  const totalHeight = metrics.cellSize * BOARD_ROWS + verticalChrome;
  const totalWidth = metrics.cellSize * BOARD_COLS + horizontalChrome;

  assert.ok(
    metrics.cellSize >= HARD_MIN_CELL_SIZE,
    `cellSize ${metrics.cellSize} below hard floor on ${width}x${height}`
  );
  assert.ok(
    totalHeight <= height,
    `totalHeight ${totalHeight} exceeds viewport height ${height} (cellSize=${metrics.cellSize}) on ${width}x${height}`
  );
  assert.ok(
    totalWidth <= width,
    `totalWidth ${totalWidth} exceeds viewport width ${width} (cellSize=${metrics.cellSize}) on ${width}x${height}`
  );
  return metrics;
}

test('standard desktop and mobile viewports maintain generous cell sizes and fit cleanly', () => {
  const desktop = assertFitsViewport(1440, 900);
  assert.equal(desktop.cellSize, 25);
  assert.equal(desktop.isMobile, false);

  const laptop = assertFitsViewport(1280, 720);
  assert.equal(laptop.cellSize, 22);
  assert.equal(laptop.isMobile, false);

  const portrait = assertFitsViewport(390, 844);
  assert.equal(portrait.cellSize, 22);
  assert.equal(portrait.isMobile, true);
  assert.equal(portrait.isLandscapeMobile, false);
});

test('small and short portrait mobile viewports scale below old 14px floor instead of overflowing', () => {
  const se1 = assertFitsViewport(320, 568);
  assert.equal(se1.isMobile, true);
  assert.equal(se1.isCompactHeight, true);
  assert.equal(se1.isCompactWidth, true);

  const shortPhone = assertFitsViewport(360, 540);
  assert.equal(shortPhone.cellSize, 13);

  const veryShortPhone = assertFitsViewport(320, 480);
  assert.equal(veryShortPhone.cellSize, 10);

  const ultraNarrowAndShort = assertFitsViewport(240, 410);
  assert.equal(ultraNarrowAndShort.cellSize, 6);

  const foldCover = assertFitsViewport(280, 653);
  assert.equal(foldCover.isCompactWidth, true);
  assert.ok(foldCover.cellSize >= 17);
});

test('low and narrow landscape viewports scale below old 12px floor and include large phones', () => {
  const proMaxLandscape = assertFitsViewport(932, 430);
  assert.equal(proMaxLandscape.isLandscapeMobile, true);
  assert.equal(proMaxLandscape.cellSize, 17);

  const phoneLandscape = assertFitsViewport(844, 390);
  assert.equal(phoneLandscape.isLandscapeMobile, true);
  assert.equal(phoneLandscape.cellSize, 15);

  const lowLandscape = assertFitsViewport(568, 300);
  assert.equal(lowLandscape.isLandscapeMobile, true);
  assert.equal(lowLandscape.cellSize, 10);

  const ultraLowLandscape = assertFitsViewport(568, 250);
  assert.equal(ultraLowLandscape.isLandscapeMobile, true);
  assert.equal(ultraLowLandscape.cellSize, 8);

  const narrowLandscape = assertFitsViewport(380, 300);
  assert.equal(narrowLandscape.isLandscapeMobile, true);
  assert.equal(narrowLandscape.cellSize, 10);
});

test('short desktop/tablet windows scale below old 18px floor without clipping', () => {
  const shortTablet = assertFitsViewport(768, 560);
  assert.equal(shortTablet.isMobile, false);
  assert.equal(shortTablet.isCompactHeight, true);
  assert.equal(shortTablet.cellSize, 19);

  const veryShortWideDesktop = assertFitsViewport(1024, 520);
  assert.equal(veryShortWideDesktop.isMobile, false);
  assert.equal(veryShortWideDesktop.cellSize, 17);

  const shortWideDesktop = assertFitsViewport(1280, 480);
  assert.equal(shortWideDesktop.isMobile, false);
  assert.equal(shortWideDesktop.cellSize, 15);
});
