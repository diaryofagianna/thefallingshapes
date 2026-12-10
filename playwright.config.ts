import fs from 'node:fs';
import { chromium, defineConfig, devices, firefox, webkit } from '@playwright/test';

const SYSTEM_HEADLESS_SHELL =
  '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell';

const chromiumExecutable =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  (fs.existsSync(SYSTEM_HEADLESS_SHELL) ? SYSTEM_HEADLESS_SHELL : undefined);

const hasFirefox =
  process.env.PLAYWRIGHT_ALL_BROWSERS === '1' ||
  fs.existsSync(firefox.executablePath());
const hasWebkit =
  process.env.PLAYWRIGHT_ALL_BROWSERS === '1' ||
  fs.existsSync(webkit.executablePath());
const hasDefaultChromium =
  Boolean(chromiumExecutable) || fs.existsSync(chromium.executablePath());

const projects = [
  ...(hasDefaultChromium
    ? [
        {
          name: 'chromium',
          use: {
            ...devices['Desktop Chrome'],
            launchOptions: chromiumExecutable
              ? { executablePath: chromiumExecutable }
              : undefined,
          },
        },
        {
          name: 'mobile-chromium',
          use: {
            ...devices['Pixel 7'],
            launchOptions: chromiumExecutable
              ? { executablePath: chromiumExecutable }
              : undefined,
          },
        },
      ]
    : []),
  ...(hasFirefox
    ? [
        {
          name: 'firefox',
          use: { ...devices['Desktop Firefox'] },
        },
      ]
    : []),
  ...(hasWebkit
    ? [
        {
          name: 'webkit',
          use: { ...devices['Desktop Safari'] },
        },
        {
          name: 'mobile-webkit',
          use: { ...devices['iPhone 13'] },
        },
      ]
    : []),
];

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects,
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --host 127.0.0.1',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
