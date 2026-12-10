import { expect, test, type Page } from '@playwright/test';

async function getFilledCellCoords(page: Page): Promise<Array<{ row: number; col: number }>> {
  return page.locator('#game-board .cell').evaluateAll((cells) => {
    const coords: Array<{ row: number; col: number }> = [];
    cells.forEach((cell, index) => {
      if (cell.classList.contains('filled')) {
        coords.push({
          row: Math.floor(index / 10),
          col: index % 10,
        });
      }
    });
    return coords;
  });
}

async function readScore(page: Page): Promise<number> {
  const text = await page.getByTestId('score-value').innerText();
  return Number(text.replace(/,/g, '').trim());
}

test.describe('la chute des formes E2E', () => {
  test('renders title screen, switches modes, and persists modal settings', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await expect(page.locator('body')).toHaveAttribute('data-state', 'title');
    await expect(page.getByRole('heading', { name: 'the falling shapes' })).toBeVisible();

    // Switch mode between Marathon and Zen
    const startBtn = page.locator('button[data-start="true"]');
    await expect(startBtn).toHaveText('begin marathon');
    await page.getByRole('button', { name: 'zen', exact: true }).click();
    await expect(startBtn).toHaveText('begin zen');

    // Open & close How To Play modal via Escape
    await page.getByRole('button', { name: 'how to play' }).click();
    await expect(page.getByRole('dialog', { name: 'how to play' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'how to play' })).toBeHidden();

    // Open Settings, toggle shape symbols, reload, and verify persistence
    await page.getByRole('button', { name: 'settings' }).click();
    const symbolsSwitch = page.getByRole('switch', { name: 'shape symbols' });
    await expect(symbolsSwitch).toHaveAttribute('aria-checked', 'false');
    await symbolsSwitch.click();
    await expect(symbolsSwitch).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('button', { name: 'Close settings' }).click();

    await page.reload();
    await page.getByRole('button', { name: 'settings' }).click();
    await expect(page.getByRole('switch', { name: 'shape symbols' })).toHaveAttribute(
      'aria-checked',
      'true'
    );

    expect(pageErrors).toEqual([]);
  });

  test('keyboard gameplay controls: start, move, rotate, soft/hard drop, hold, pause, mute, and modal guard', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Desktop SidePanel and keyboard workflow');

    await page.goto('/');
    await expect(page.locator('body')).toHaveAttribute('data-state', 'title');

    // Enter starts the game from title screen
    await page.keyboard.press('Enter');
    await expect(page.locator('body')).toHaveAttribute('data-state', 'playing');
    await expect(page.locator('#game-board .cell')).toHaveCount(200);

    const initialFilled = await getFilledCellCoords(page);
    expect(initialFilled.length).toBe(4);
    const initialMinCol = Math.min(...initialFilled.map((c) => c.col));

    // ArrowLeft shifts piece left
    await page.keyboard.press('ArrowLeft');
    const afterLeft = await getFilledCellCoords(page);
    expect(Math.min(...afterLeft.map((c) => c.col))).toBe(initialMinCol - 1);

    // ArrowRight shifts piece back right
    await page.keyboard.press('ArrowRight');
    const afterRight = await getFilledCellCoords(page);
    expect(Math.min(...afterRight.map((c) => c.col))).toBe(initialMinCol);

    // ArrowUp / X / Z rotate without dropping or losing the active piece
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('x');
    await page.keyboard.press('z');
    expect((await getFilledCellCoords(page)).length).toBe(4);

    // ArrowDown performs soft drop (+1 point per row)
    const beforeSoftDrop = await readScore(page);
    await page.keyboard.press('ArrowDown');
    const afterSoftDrop = await readScore(page);
    expect(afterSoftDrop).toBeGreaterThanOrEqual(beforeSoftDrop + 1);

    // C holds current shape into hold preview
    const holdPreview = page.getByTestId('hold-piece-preview');
    await expect(holdPreview).toContainText('empty');
    await page.keyboard.press('c');
    await expect(holdPreview).not.toContainText('empty');

    // Space hard-drops the active piece (+2 points per row) and spawns next piece
    await page.keyboard.press('Space');
    const afterHardDrop = await readScore(page);
    expect(afterHardDrop).toBeGreaterThan(afterSoftDrop);
    const postDropCells = await getFilledCellCoords(page);
    expect(postDropCells.length).toBe(8);
    expect(Math.max(...postDropCells.map((c) => c.row))).toBeGreaterThanOrEqual(17);

    // Shift also triggers hold once the previous piece has locked
    const holdTextBeforeShift = await holdPreview.innerHTML();
    await page.keyboard.press('Shift');
    await expect(holdPreview).not.toContainText('empty');
    expect(await holdPreview.innerHTML()).not.toBe(holdTextBeforeShift);

    // P pauses, Escape resumes
    await page.keyboard.press('p');
    await expect(page.locator('body')).toHaveAttribute('data-state', 'paused');
    await expect(page.getByTestId('pause-indicator')).toBeVisible();

    // Gameplay keys while paused must not change score or resume
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('c');
    await page.keyboard.press('x');
    await expect(page.locator('body')).toHaveAttribute('data-state', 'paused');
    expect(await readScore(page)).toBe(afterHardDrop);

    await page.keyboard.press('Escape');
    await expect(page.locator('body')).toHaveAttribute('data-state', 'playing');
    await expect(page.getByTestId('pause-indicator')).toBeHidden();

    // M toggles sound chimes
    const soundBtn = page.getByRole('button', { name: /♪/ });
    await expect(soundBtn).toHaveText('♪ on');
    await page.keyboard.press('m');
    await expect(soundBtn).toHaveText('♪ off');
    await page.keyboard.press('m');
    await expect(soundBtn).toHaveText('♪ on');

    // Opening Settings pauses the game and blocks gameplay keys until Escape closes it
    await page.getByRole('button', { name: 'settings' }).click();
    await expect(page.getByRole('dialog', { name: 'settings' })).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-state', 'paused');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'settings' })).toBeHidden();
  });

  test('autostart reaches gameover on top-out, records Hall of Grace, and restarts cleanly', async ({
    page,
  }) => {
    await page.goto('/?autostart=1');
    await expect(page.locator('body')).toHaveAttribute('data-state', 'playing');

    // Repeatedly hard drop until stack tops out
    for (let i = 0; i < 30; i++) {
      const state = await page.locator('body').getAttribute('data-state');
      if (state === 'gameover') break;
      await page.keyboard.press('Space');
      await page.waitForTimeout(20);
    }

    await expect(page.locator('body')).toHaveAttribute('data-state', 'gameover');
    await expect(page.getByTestId('gameover-overlay')).toBeVisible();
    await expect(page.getByTestId('final-score')).not.toHaveText('0');
    await expect(page.getByTestId('leaderboard-list').locator('.lb-row')).toHaveCount(1);

    // Begin again resets score and returns to playing
    await page.getByRole('button', { name: 'begin again' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-state', 'playing');
    await expect(page.getByTestId('gameover-overlay')).toBeHidden();
  });

  test('accessibility QA: landmarks, headings, focus trap & restoration, live announcements, symbols, and reduced motion', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('body')).toHaveAttribute('data-state', 'title');

    // Landmarks & heading structure on title screen
    await expect(page.locator('main')).toHaveCount(1);
    await expect(page.locator('footer')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveCount(1);

    // Every div[aria-label] must carry an explicit ARIA role
    const invalidAriaDivs = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('div[aria-label]'))
        .filter((el) => !el.getAttribute('role'))
        .map((el) => el.outerHTML.slice(0, 100));
    });
    expect(invalidAriaDivs).toEqual([]);

    // Modal focus trap, Tab wrapping, and Escape focus restoration
    const settingsBtn = page.getByRole('button', { name: 'settings' });
    await settingsBtn.click();
    const dialog = page.getByRole('dialog', { name: 'settings' });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('h2')).toHaveText('settings');

    // Enable shape symbols while in settings
    await page.getByRole('switch', { name: 'shape symbols' }).click();

    // Shift+Tab from first focusable wraps to last focusable inside dialog
    const firstFocusable = dialog.locator('button:not([disabled])').first();
    await firstFocusable.focus();
    await page.keyboard.press('Shift+Tab');
    const focusInsideDialog = await dialog.evaluate((el) =>
      el.contains(document.activeElement)
    );
    expect(focusInsideDialog).toBe(true);

    // Escape closes dialog and restores focus back to settings button
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(settingsBtn).toBeFocused();

    // Start game and verify live-region announcement, shape symbols, and reduced-motion CSS
    await page.locator('button[data-start="true"]').click();
    await expect(page.locator('body')).toHaveAttribute('data-state', 'playing');
    await expect(page.locator('[role="status"][aria-live="polite"]').first()).toContainText(
      /Started marathon game/
    );

    // Shape symbols render inside filled board cells
    const symbolTexts = await page
      .locator('#game-board .cell.filled')
      .allInnerTexts();
    expect(symbolTexts.length).toBe(4);
    expect(symbolTexts.every((t) => t.trim().length > 0)).toBe(true);

    // Every visible interactive button/switch must have an accessible name
    const unnamedButtons = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('button, [role="switch"]'))
        .filter((el) => {
          const rect = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return (
            rect.width > 0 &&
            rect.height > 0 &&
            style.visibility !== 'hidden' &&
            !el.closest('[aria-hidden="true"]')
          );
        })
        .filter((el) => {
          const ariaLabel = el.getAttribute('aria-label')?.trim() ?? '';
          const text = (el.textContent ?? '').trim();
          return ariaLabel.length === 0 && text.length === 0;
        })
        .map((el) => el.outerHTML.slice(0, 80));
    });
    expect(unnamedButtons).toEqual([]);

    // Reduced motion media query disables floating mote animation
    const moteAnimationName = await page
      .locator('.mote')
      .first()
      .evaluate((el) => getComputedStyle(el).animationName);
    expect(moteAnimationName).toBe('none');
  });

  test('presentation QA: responsive viewports fit cleanly without horizontal overflow or clipped overlays', async ({
    page,
  }) => {
    const viewports = [
      { name: 'desktop', width: 1280, height: 800 },
      { name: 'compact-laptop', width: 1024, height: 600 },
      { name: 'portrait-mobile', width: 375, height: 667 },
      { name: 'small-portrait', width: 320, height: 568 },
      { name: 'landscape-mobile', width: 667, height: 375 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/?autostart=1');
      await expect(page.locator('body')).toHaveAttribute('data-state', 'playing');

      const layoutMetrics = await page.evaluate(() => {
        const board = document.getElementById('game-board');
        const rect = board?.getBoundingClientRect();
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          boardWidth: rect?.width ?? 0,
          boardHeight: rect?.height ?? 0,
        };
      });

      expect(
        layoutMetrics.scrollWidth,
        `horizontal overflow on ${vp.name}`
      ).toBeLessThanOrEqual(layoutMetrics.innerWidth);
      expect(layoutMetrics.boardWidth, `board width on ${vp.name}`).toBeGreaterThan(100);
      expect(layoutMetrics.boardHeight, `board height on ${vp.name}`).toBeGreaterThan(150);

      // Pause overlay title and resume button remain visible & reachable
      await page.keyboard.press('p');
      await expect(page.getByTestId('pause-indicator')).toBeVisible();
      await expect(page.getByRole('button', { name: 'resume' }).first()).toBeVisible();
      await page.keyboard.press('Escape');
    }
  });

  test('focused slider and interactive controls ignore gameplay keyboard shortcuts', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Desktop SidePanel and range slider workflow');

    await page.goto('/?autostart=1');
    await expect(page.locator('body')).toHaveAttribute('data-state', 'playing');

    const beforeCells = await getFilledCellCoords(page);
    const beforeMinCol = Math.min(...beforeCells.map((c) => c.col));

    // Focus an interactive SidePanel button while playing: arrows/C/M/P must not hijack it
    const settingsBtn = page.getByRole('button', { name: 'settings' });
    await settingsBtn.focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('c');
    await page.keyboard.press('p');
    await page.keyboard.press('m');
    await expect(page.locator('body')).toHaveAttribute('data-state', 'playing');
    await expect(page.getByTestId('hold-piece-preview')).toContainText('empty');
    expect(Math.min(...(await getFilledCellCoords(page)).map((c) => c.col))).toBe(beforeMinCol);

    // Focus a range slider during gameplay: arrow keys adjust slider without moving piece
    await page.evaluate(() => {
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = '100';
      slider.value = '50';
      slider.id = 'e2e-test-slider';
      document.body.appendChild(slider);
      slider.focus();
    });
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('c');
    await page.keyboard.press(' ');
    await expect(page.locator('body')).toHaveAttribute('data-state', 'playing');
    await expect(page.getByTestId('hold-piece-preview')).toContainText('empty');
    expect(await readScore(page)).toBe(0);

    // Settings volume slider responds to keyboard arrows cleanly
    await settingsBtn.click();
    const volumeSlider = page.getByLabel('volume');
    await volumeSlider.focus();
    const initialVolume = Number(await volumeSlider.inputValue());
    await page.keyboard.press('ArrowLeft');
    expect(Number(await volumeSlider.inputValue())).toBeLessThan(initialVolume);
    await page.keyboard.press('Escape');
  });

  test('mobile viewport supports touch controls and keyboard navigation/activation', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('body')).toHaveAttribute('data-state', 'title');

    // External keyboard Enter starts game on mobile viewport
    await page.keyboard.press('Enter');
    await expect(page.locator('body')).toHaveAttribute('data-state', 'playing');

    const shiftLeftBtn = page.getByRole('button', { name: 'Shift left' });
    const shiftRightBtn = page.getByRole('button', { name: 'Shift right' });
    const rotateBtn = page.getByRole('button', { name: 'Rotate shape' });
    const softDropBtn = page.getByRole('button', { name: 'Soften drop' });
    const holdBtn = page.getByRole('button', { name: 'Hold shape' }).first();
    const releaseBtn = page.getByRole('button', { name: 'Release hard drop' });

    await expect(shiftLeftBtn).toBeVisible();
    await expect(shiftRightBtn).toBeVisible();
    await expect(rotateBtn).toBeVisible();
    await expect(softDropBtn).toBeVisible();
    await expect(releaseBtn).toBeVisible();

    const startCells = await getFilledCellCoords(page);
    const startMinCol = Math.min(...startCells.map((c) => c.col));

    // Activate pointer-repeat Shift left via keyboard Enter
    await shiftLeftBtn.focus();
    await page.keyboard.press('Enter');
    const afterKeyLeft = await getFilledCellCoords(page);
    expect(Math.min(...afterKeyLeft.map((c) => c.col))).toBe(startMinCol - 1);

    // Activate pointer-repeat Shift right via keyboard Space (must move right, NOT hard-drop)
    await shiftRightBtn.focus();
    await page.keyboard.press('Space');
    const afterKeyRight = await getFilledCellCoords(page);
    expect(Math.min(...afterKeyRight.map((c) => c.col))).toBe(startMinCol);
    expect(afterKeyRight.length).toBe(4);

    // Activate Soften drop via keyboard Enter
    const startMaxRow = Math.max(...afterKeyRight.map((c) => c.row));
    await softDropBtn.focus();
    await page.keyboard.press('Enter');
    const afterKeySoftDrop = await getFilledCellCoords(page);
    expect(Math.max(...afterKeySoftDrop.map((c) => c.row))).toBeGreaterThanOrEqual(startMaxRow + 1);

    // Activate Rotate shape & Hold shape via keyboard
    await rotateBtn.focus();
    await page.keyboard.press('Space');
    await holdBtn.focus();
    await page.keyboard.press('Enter');
    await expect(holdBtn).toContainText(/·/);

    // External keyboard pause/resume works on mobile viewport
    await page.keyboard.press('p');
    await expect(page.locator('body')).toHaveAttribute('data-state', 'paused');
    await page.keyboard.press('Escape');
    await expect(page.locator('body')).toHaveAttribute('data-state', 'playing');

    // Touch/click release hard drops the active piece
    const beforeCells = await getFilledCellCoords(page);
    expect(beforeCells.length).toBe(4);
    await releaseBtn.click();
    const afterCells = await getFilledCellCoords(page);
    expect(afterCells.length).toBe(8);
    expect(Math.max(...afterCells.map((c) => c.row))).toBeGreaterThanOrEqual(17);
  });
});
