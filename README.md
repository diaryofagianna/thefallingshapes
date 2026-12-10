# la chute des formes

An atmospheric falling-shapes puzzle built for **diaryofagianna**.

**[Play Live Demo](https://diaryofagianna.github.io/thefallingshapes/)**

![la chute des formes gameplay preview](./public/og-preview.png)

<details>
<summary>Title screen preview</summary>

![la chute des formes title screen](./docs/title-preview.png)

</details>

## Gameplay & Design

- **Modern Puzzle Mechanics**:
  - **7-bag randomizer** for balanced shape distribution.
  - **Guideline SRS rotation & wall kicks** across all `I` and `JLSTZ` rotation states (`0 ↔ 1 ↔ 2 ↔ 3`).
  - **500 ms Lock Delay** (up to 15 grounded adjustments) before resting.
  - **Hold Queue** (`C` / `Shift`) and configurable **Next Queue** (1 or 3 upcoming shapes).
  - **Combo & Back-to-Back *quatuor*** (4-line) bonus scoring, plus soft-drop (`+1`) and hard-drop (`+2`/row) points.
- **Two Intentional Modes**:
  - **Marathon**: Speed advances every 10 cleared lines from your chosen starting pace.
  - **Zen**: Keeps gravity steady at your chosen starting level for calm, unhurried play.
- **Responsive Desktop & Mobile UX**:
  - Viewport-adaptive grid sizing (`ResizeObserver`) for desktop, small portrait phones, and low-height landscape screens.
  - Dedicated portrait and landscape touch controls (`48 px` minimum targets, pointer-capture guarded repeat) plus swipe gestures on the board.
  - Built-in Web Audio chime synthesizer, optional shape accessibility symbols, and `prefers-reduced-motion` support.
- **Local Persistence (Browser-Only)**:
  - Settings, play statistics, and the top-5 **Hall of Grace** per mode are stored privately in your browser's `localStorage` (`gianna_tetris_*` keys). There is no cloud save or global leaderboard sync.
- **Offline PWA & Score Sharing**:
  - Installable Progressive Web App powered by `vite-plugin-pwa` with precached assets and offline indicator.
  - Share Score uses the Web Share API on supported mobile browsers, falling back to Clipboard / legacy copy or an inline manual-copy summary box when clipboard access is unavailable.

## Controls

| Action | Keyboard | Touch / Board |
| --- | --- | --- |
| Move left / right | `←` / `→` | `←` / `→` buttons or horizontal swipe |
| Rotate CW / CCW | `↑` or `X` / `Z` | `↑` button or swipe up |
| Soft drop (`+1`) | `↓` | `↓` button or swipe down |
| Hard drop (`+2`/row) | `Space` | `release` button |
| Hold shape | `C` or `Shift` | `hold` button |
| Pause / Resume | `P` or `Esc` | `pause` / `P` button |
| Mute / Unmute | `M` | `♪ on/off` button |

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:3000` (append `?autostart=1` to jump directly into gameplay).

## Scripts & Verification

```bash
npm run lint     # TypeScript type-check (tsc --noEmit)
npm test         # Node unit tests (engine, keyboard, lifecycle, responsive sizing, share fallback)
npm run test:e2e # Playwright browser E2E tests
npm run build    # Production bundle + PWA service worker & manifest
npm run preview  # Preview production build locally
```

## Subpath Deployment (GitHub Pages & PWA)

The Vite config reads `VITE_BASE_PATH` (default `/`), while the Web App Manifest uses relative `start_url: "./"`, `scope: "./"`, and relative icon URLs so PWA installation and service-worker caching work both at domain root (`/`) and under repository subpaths:

```bash
VITE_BASE_PATH=/thefallingshapes/ npm run build
```

When testing a subpath locally, serve `dist/` under that mount path (or use `npm run preview` with `--base`) and verify both `manifest.webmanifest` and `sw.js` resolve inside the subpath.

To deploy automatically with `.github/workflows/deploy.yml`, open your repository on GitHub and go to **Settings → Pages → Build and deployment → Source**, then select **GitHub Actions**. Every push to `main` (or manual `workflow_dispatch`) builds with `VITE_BASE_PATH=/thefallingshapes/`, uploads `dist/` as a Pages artifact, and deploys it.

## Manual Device & Browser QA

Automated Playwright checks cover Chromium, Firefox, and WebKit for gameplay, responsive layout, focus traps, ARIA roles, `prefers-reduced-motion`, and Chromium/Firefox Service Worker offline caching. When preparing a release, verify the remaining environment-specific flows on real hardware:

- **Real Safari (iOS / macOS over HTTPS)**: Install via **Share → Add to Home Screen** (`standalone` mode), toggle Airplane Mode, confirm relaunch from precache, and verify saved settings/scores persist.
- **Screen Readers & Visual Check**: Walk through title, modals, and gameplay pause/end overlays using VoiceOver or NVDA, and review contrast/legibility on physical mobile displays.

## Copyright

© 2026 diaryofagianna. All rights reserved.
