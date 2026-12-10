import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function startDistTestServer() {
  let swVersion = 1;

  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || '/', 'http://localhost');
    const relPath = reqUrl.pathname === '/' ? '/index.html' : reqUrl.pathname;
    const safePath = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, '');
    let filePath = path.join(DIST_DIR, safePath);

    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    let body = fs.readFileSync(filePath);

    if (reqUrl.pathname === '/sw.js') {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      body = Buffer.concat([
        body,
        Buffer.from(`\n/* e2e-sw-version-${swVersion} */\n`),
      ]);
    }

    res.writeHead(200, { 'Content-Type': contentType });
    res.end(body);
  });

  return {
    start: () =>
      new Promise<number>((resolve) => {
        server.listen(0, '127.0.0.1', () => {
          const address = server.address();
          resolve(typeof address === 'object' && address ? address.port : 0);
        });
      }),
    bumpSwVersion: () => {
      swVersion += 1;
    },
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

test.describe('PWA offline cache and deferred service worker update', () => {
  test('caches app for offline reload, defers SW update while playing, and preserves state on refresh', async ({
    browser,
    browserName,
  }) => {
    test.skip(
      browserName === 'webkit',
      'WebKit requires HTTPS for Service Worker registration in headless test contexts'
    );

    const testServer = startDistTestServer();
    const port = await testServer.start();
    const baseUrl = `http://localhost:${port}`;
    const context = await browser.newContext({ serviceWorkers: 'allow' });
    const page = await context.newPage();

    try {
      // 1. First load: register & activate Workbox service worker, save user preference
      await page.goto(baseUrl);
      await expect(page.locator('body')).toHaveAttribute('data-state', 'title');

      await page.evaluate(async () => {
        const reg = await navigator.serviceWorker.ready;
        const worker = reg.active || reg.waiting || reg.installing;
        if (worker && worker.state !== 'activated') {
          await new Promise<void>((resolve) => {
            worker.addEventListener('statechange', () => {
              if (worker.state === 'activated') resolve();
            });
          });
        }
      });

      // Persist a setting and reload so the SW controls the page
      await page.getByRole('button', { name: 'settings' }).click();
      await page.getByRole('switch', { name: 'shape symbols' }).click();
      await page.getByRole('button', { name: 'Close settings' }).click();

      await page.reload();
      await expect
        .poll(
          () => page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
          { message: 'expected Service Worker controller after reload' }
        )
        .toBe(true);

      // 2. Go offline and reload: app must boot from SW precache and display OfflineBanner
      await context.setOffline(true);
      await page.reload();
      await expect(page.locator('body')).toHaveAttribute('data-state', 'title');
      await expect(page.getByRole('heading', { name: 'the falling shapes' })).toBeVisible();

      // Playwright Firefox blocks network under setOffline(true) without always flipping navigator.onLine on reload
      const stillReportsOnline = await page.evaluate(() => navigator.onLine);
      if (stillReportsOnline) {
        await page.evaluate(() => window.dispatchEvent(new Event('offline')));
      }
      await expect(page.getByText('offline · saved locally')).toBeVisible();

      // Offline gameplay works and preserves persisted shape symbols
      await page.locator('button[data-start="true"]').click();
      await expect(page.locator('body')).toHaveAttribute('data-state', 'playing');
      await page.keyboard.press('Space');
      const filledTexts = await page
        .locator('#game-board .cell.filled')
        .allInnerTexts();
      expect(filledTexts.length).toBeGreaterThanOrEqual(4);
      expect(filledTexts.every((t) => t.trim().length > 0)).toBe(true);

      // 3. Come back online and publish a new SW version while actively playing
      await context.setOffline(false);
      await page.evaluate(() => {
        if (navigator.onLine) {
          window.dispatchEvent(new Event('online'));
        }
      });
      await expect(page.getByText('offline · saved locally')).toBeHidden();

      testServer.bumpSwVersion();
      await page.evaluate(async () => {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg?.update();
      });

      // Wait for waiting SW to install
      await expect
        .poll(
          () =>
            page.evaluate(async () => {
              const reg = await navigator.serviceWorker.getRegistration();
              return Boolean(reg?.waiting);
            }),
          { message: 'expected waiting Service Worker after update()' }
        )
        .toBe(true);

      // Update prompt must be deferred while actively playing
      await expect(page.getByText('new version ready')).toBeHidden();

      // Pause game: deferred UpdateBanner appears immediately
      await page.keyboard.press('p');
      await expect(page.locator('body')).toHaveAttribute('data-state', 'paused');
      await expect(page.getByText('new version ready')).toBeVisible();

      // Apply update -> reloads page cleanly with new SW active and saved settings intact
      await Promise.all([
        page.waitForEvent('load'),
        page.getByRole('button', { name: 'refresh' }).click(),
      ]);

      await expect(page.locator('body')).toHaveAttribute('data-state', 'title');
      await expect
        .poll(
          () =>
            page.evaluate(async () => {
              const reg = await navigator.serviceWorker.getRegistration();
              return Boolean(reg?.active) && !reg?.waiting;
            }),
          { message: 'expected updated Service Worker active with no waiting worker' }
        )
        .toBe(true);

      await page.getByRole('button', { name: 'settings' }).click();
      await expect(page.getByRole('switch', { name: 'shape symbols' })).toHaveAttribute(
        'aria-checked',
        'true'
      );
    } finally {
      await context.close();
      await testServer.close();
    }
  });

  test('exposes valid PWA manifest, offline indicator, and iOS install guide across browsers including WebKit', async ({
    page,
    request,
    isMobile,
    browserName,
  }) => {
    await page.goto('/');
    await expect(page.locator('body')).toHaveAttribute('data-state', 'title');

    // Verify generated Web App Manifest and relative subpath-safe fields
    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(manifestHref).toBeTruthy();
    const manifestRes = await request.get(new URL(manifestHref!, page.url()).toString());
    expect(manifestRes.ok()).toBe(true);
    const manifest = (await manifestRes.json()) as {
      name: string;
      start_url: string;
      scope: string;
      display: string;
      icons: Array<{ src: string }>;
    };
    expect(manifest.name).toBe('la chute des formes');
    expect(manifest.start_url).toBe('./');
    expect(manifest.scope).toBe('./');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);

    // Offline indicator toggles cleanly across all engines
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await expect(page.getByText('offline · saved locally')).toBeVisible();
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(page.getByText('offline · saved locally')).toBeHidden();

    // iOS Safari (mobile-webkit iPhone 13 UA) surfaces accessible "add to home" modal
    if (isMobile && browserName === 'webkit') {
      const addToHomeBtn = page.getByRole('button', { name: 'add to home' });
      await expect(addToHomeBtn).toBeVisible();
      await addToHomeBtn.focus();
      await addToHomeBtn.click();
      const iosDialog = page.getByRole('dialog', { name: 'add to home screen' });
      await expect(iosDialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(iosDialog).toBeHidden();
      await expect(addToHomeBtn).toBeFocused();
    }
  });
});
