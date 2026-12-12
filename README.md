# la chute des formes

> *An atmospheric falling-block puzzle — a little moment of play in a quiet day.*

<p align="center">
  <img src="docs/cover.png" alt="la chute des formes — the falling shapes editorial cover banner" width="100%" />
</p>

<p align="center">
  <a href="https://diaryofagianna.github.io/thefallingshapes/">
    <img src="https://img.shields.io/badge/✦_Official_Live_Demo-Play_Now-F15F57?style=for-the-badge&labelColor=321E14" alt="Open Official Live Demo" />
  </a>
  <a href="https://github.com/diaryofagianna/thefallingshapes/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/diaryofagianna/thefallingshapes/ci.yml?style=for-the-badge&label=CI&color=C3DCCA&labelColor=321E14" alt="CI status" />
  </a>
  <img src="https://img.shields.io/badge/PWA-Offline_Ready-FAD282?style=for-the-badge&labelColor=321E14" alt="Offline Ready PWA" />
</p>

<p align="center">
  <a href="https://diaryofagianna.github.io/thefallingshapes/"><strong>Official Demo</strong></a>
  &nbsp;·&nbsp;
  <a href="#preview">Gameplay GIF &amp; Previews</a>
  &nbsp;·&nbsp;
  <a href="#features">Features</a>
  &nbsp;·&nbsp;
  <a href="#getting-started">Getting Started</a>
</p>

> **Official Live Demo:** **[https://diaryofagianna.github.io/thefallingshapes/](https://diaryofagianna.github.io/thefallingshapes/)** — playable directly in desktop and mobile browsers, or installable as an offline PWA.

**la chute des formes** is a quiet, tactile falling-shapes puzzle built for browser and mobile play with warm editorial typography, synthesized Web Audio chimes, and offline PWA support. Designed as a contemplative break rather than an arcade rush, it pairs Guideline puzzle mechanics with two distinct paces—Marathon and Zen—and keeps all scores and preferences private in your browser.

---

## Preview

### Gameplay in motion

<p align="center">
  <img src="docs/gameplay-demo.gif" alt="la chute des formes — short gameplay loop showing title screen, piece rotation, hold queue, ghost shadow, and drops" width="760" />
  <br />
  <em>Live capture: starting Marathon mode, rotating &amp; holding shapes, aligning with the landing shadow, and dropping pieces onto the warm cream grid.</em>
</p>

### Screenshots & social preview

<p align="center">
  <img src="public/og-preview.png" alt="la chute des formes — social share preview card featuring title typography and live gameplay board" width="760" />
  <br />
  <em>OpenGraph &amp; link-sharing preview (<code>public/og-preview.png</code>) paired with the active desktop ledger, hold slot, and next queue.</em>
</p>

<p align="center">
  <img src="docs/title-preview.png" alt="la chute des formes — title screen with Marathon and Zen mode selector" width="520" />
  <br />
  <em>Title screen with Marathon and Zen pace selection, personal best indicator, guide, preferences, and journal access.</em>
</p>

---

## Overview

### The idea

Classic falling-block games often feel neon, loud, and relentless. **la chute des formes** reimagines the ritual on warm cream paper (`#FAF0DC`) with botanical blush, butter, mint, and coral tones, soft ambient motes, and gentle procedural chimes so clearing lines feels calm and unhurried.

### Who is it for?

Anyone looking for a focused, distraction-free puzzle on desktop or mobile—whether chasing higher speeds in Marathon or settling into a steady, meditative rhythm in Zen.

### What makes it different?

- **Editorial paper aesthetic:** Framed paper card geometry, serif and monospace typography, and subtle grain and light-wash layers instead of harsh neon grids.
- **Full Guideline mechanics underneath:** A deterministic 7-bag randomizer, Super Rotation System (SRS) wall kicks, 500 ms lock delay, hold queue, and combo/back-to-back *quatuor* scoring.
- **Private & offline-first:** Runs entirely in the browser with `localStorage` persistence, installable PWA caching, and zero accounts, trackers, or backend servers.

---

## Features

### 1. Precision Puzzle Engine & Dual Paces

Play with responsive, predictable piece handling whether you prefer rising intensity or a steady flow.

- **Marathon & Zen modes:** Marathon increases drop speed every 10 cleared lines from your chosen starting level (1–5); Zen holds gravity steady at your starting pace for unhurried sessions.
- **Guideline SRS & 7-bag randomizer:** Balanced piece distribution with clockwise (`↑` / `X`) and counter-clockwise (`Z`) rotation and full wall kicks across `I` and `JLSTZ` rotation states.
- **500 ms lock delay & drop scoring:** Supports up to 15 grounded adjustments before locking, plus soft drop (`+1`/row), hard drop (`+2`/row), combo streaks, and back-to-back 4-line (*quatuor*) bonuses.
- **Hold & Next queues:** Store a shape for later (`C` / `Shift`) and preview either 1 or 3 upcoming shapes.

### 2. Responsive Desktop, Touch & Audio Experience

Designed to adapt cleanly across desktop monitors, portrait phones, and low-height landscape screens.

- **Viewport-adaptive grid:** Uses `ResizeObserver` (`useAdaptiveCellSize`) so the 10×20 board fits cleanly without vertical clipping across desktop and compact mobile screens.
- **Touch & swipe controls:** Dedicated portrait and landscape mobile control bars (`48 px` minimum targets with pointer-capture guarded repeat) alongside direct board swipe gestures.
- **Procedural Web Audio chimes:** Built-in `AudioEngine` synthesizes subtle tones for movement, rotation, holding, landings, line clears, level ups, and game over, with mute (`M`) and volume controls.

### 3. Local Journal, Preferences & Offline PWA

Keep track of your sessions without accounts or network dependency.

- **Journal & Hall of Grace:** Records games played, total lines, best combos, cumulative active play time, and a separate top-5 leaderboard per mode in `localStorage`.
- **Customizable accessibility & comfort:** Toggle landing shadow (ghost piece), distinct shape symbols (`—`, `□`, `✦`, `∿`, `◇`, `⌒`, `∟`), reduced motion, and automatic pause when switching tabs.
- **Installable PWA & score sharing:** Precaches app assets with `vite-plugin-pwa`, displays an offline indicator when disconnected, defers update prompts during active play, and shares end-of-run summaries via Web Share API, Clipboard, or a manual copy fallback.

---

## Design & Experience

### Visual direction

Rooted in a warm stationery palette—cream paper surfaces, fine dark-espresso ink outlines, floating ambient motes, and a soft watercolor light wash—with every piece named and paired to a subtle symbol (`the long whisper`, `the gentle square`, `the crossroads`, `the winding path`, `the zigzag`, `the hook`, `the corner`).

### Color & typography

| Role | Token / Font | Purpose |
| --- | --- | --- |
| Primary ink | `--reading-ink` (`#321E14`) | Borders, primary copy, and `L` piece fill |
| Accent | `--brand-coral` (`#F15F57`) | Primary CTAs, active settings switches, `J` piece, and level flash |
| Background | `--paper-cream` (`#FAF0DC`) / `--paper-well` (`#F2E5CB`) | Framed paper card and recessed board cells |
| Piece palette | `#C3DCCA`, `#FAD282`, `#F5CAD9`, `#E8EFCF`, `#FAB4B4` | Mint, butter, blush, and aurora fills for `I`, `O`, `T`, `S`, `Z` |
| Display type | `Cormorant Garamond`, `Pinyon Script`, `La Belle Aurore` | Editorial titles, script accents, and French subtitles |
| Body & HUD type | `EB Garamond` / `IBM Plex Mono` | Readable serif labels and tabular monospace scores/shortcuts |

### Responsive experience & accessibility

- **Accessible dialogs & focus management:** Modals use `useAccessibleDialog` for `aria-modal`, Escape handling, and focus restoration; pause and game-over overlays manage keyboard focus without hijacking active buttons or form controls.
- **Shape symbols & reduced motion:** Optional symbol overlays distinguish pieces beyond color, while `reduceMotion` (auto-initialized from `prefers-reduced-motion: reduce`) calms particles, flashes, and floating motes.
- **Cross-viewport ergonomics:** Automatically switches between desktop side panels, portrait mobile HUD + controls, and compact landscape layouts.

---

## Tech Stack

| Area | Technology | Role |
| --- | --- | --- |
| Frontend | React 19, TypeScript | Component UI and strictly typed game simulation |
| Build & PWA | Vite 8, `vite-plugin-pwa` (Workbox) | Bundling, subpath base support, manifest, and offline precaching |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`), CSS custom properties | Utility layout and custom paper/ink theme tokens |
| Icons & Audio | `lucide-react`, Web Audio API | Crisp UI icons and zero-asset synthesized sound chimes |
| Data / Storage | Browser `localStorage` | Private persistence for settings, stats, and per-mode top-5 scores |
| Testing | Node test runner (`tsx --test`), Playwright | Unit tests for engine/lifecycle/store and cross-browser E2E suites |
| Deployment | GitHub Actions, GitHub Pages | Automated CI verification and subpath static deployment |

---

## Architecture

```text
thefallingshapes/
├── .github/workflows/    # CI verification and GitHub Pages deployment workflows
├── docs/                 # Cover banner, gameplay demo GIF, and title screen preview
├── e2e/                  # Playwright gameplay and PWA offline E2E specs
├── public/               # App icons, OG social preview (1200x630), and PWA icons
├── src/
│   ├── components/       # TitleScreen, GameBoard, SidePanel, MobileControls, modals, banners
│   ├── game/             # Pure engine, SRS kicks, session lifecycle, keyboard resolver, audio, store
│   ├── hooks/            # Adaptive cell sizing, accessible dialogs, online/PWA install & update hooks
│   ├── utils/            # PWA update deferral policy and score sharing helpers
│   ├── App.tsx           # Top-level game loop, timers, state synchronization, and overlays
│   ├── index.css         # Theme variables, paper card geometry, board grid, and animations
│   └── main.tsx          # React entry point
├── index.html            # Meta tags, OpenGraph/Twitter social cards, JSON-LD, Google Fonts
├── playwright.config.ts  # Cross-browser Chromium, Firefox, and WebKit test config
└── vite.config.ts        # Vite, Tailwind CSS v4, and VitePWA configuration
```

The simulation in `src/game/` (`engine.ts`, `lifecycle.ts`, `keyboard.ts`, `playTime.ts`) is pure and deterministic, decoupled from React rendering in `src/App.tsx` and `src/components/`. `App.tsx` drives the gravity loop, locks/clears, and Web Audio cues from `GameSessionState` while persisting stats, preferences, and per-mode top-5 scores through `scoreStore.ts`.

---

## Getting Started

### Prerequisites

- **Node.js** 22 or compatible LTS
- **npm** (included with Node.js)

### Installation

```bash
# Clone the repository
git clone https://github.com/diaryofagianna/thefallingshapes.git
cd thefallingshapes

# Install dependencies
npm install
```

### Run locally

```bash
npm run dev
```

Open `http://localhost:3000` in your browser (append `?autostart=1` to skip the title screen and start playing immediately).

### Test & build

```bash
# Run unit tests (engine, keyboard, lifecycle, scoreStore, adaptive sizing, PWA policy, sharing)
npm test

# Run TypeScript type checks
npm run lint

# Run Playwright cross-browser E2E tests
npm run test:e2e

# Create a production build with PWA service worker and manifest
npm run build

# Preview the production build locally
npm run preview
```

---

## Usage

1. Choose **marathon** (speed rises every 10 lines) or **zen** (steady pace) on the title screen, and adjust preferences under **settings** if desired.
2. Click **begin marathon** / **begin zen** (or press `Enter` / `Space`) to start dropping shapes onto the 10×20 board.
3. Clear horizontal lines to build combos and back-to-back *quatuor* bonuses, and review your **journal & scores** or share your summary when a run concludes.

| Action | Keyboard | Touch / On-Screen |
| --- | --- | --- |
| Move left / right | `←` / `→` | `←` / `→` buttons or horizontal board swipe |
| Rotate CW / CCW | `↑` or `X` / `Z` | `↑` button or swipe up on board |
| Soft drop (`+1`/row) | `↓` | `↓` button or swipe down on board |
| Hard drop (`+2`/row) | `Space` | `release` button |
| Hold shape | `C` or `Shift` | `hold` button |
| Pause / Resume | `P` or `Esc` | `pause` / `P` button |
| Mute / Unmute | `M` | `♪ on/off` button |

---

## Configuration

Create a local environment file based on `.env.example` only if you need to override the Vite subpath base:

```bash
cp .env.example .env
```

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_BASE_PATH` | No | Base public path used by Vite during build (defaults to `/`; set to `/thefallingshapes/` for GitHub Pages subpath builds). |

---

## Deployment

Every push to `main` (or manual `workflow_dispatch`) triggers `.github/workflows/deploy.yml`, which first runs `.github/workflows/ci.yml` (typecheck, unit tests, Chromium/Firefox/WebKit E2E tests, root and subpath build checks) before building `dist/` with `VITE_BASE_PATH=/thefallingshapes/` and deploying to GitHub Pages.

- **Live site:** https://diaryofagianna.github.io/thefallingshapes/
- **Deployment workflow:** https://github.com/diaryofagianna/thefallingshapes/actions/workflows/deploy.yml
- **Build command:** `VITE_BASE_PATH=/thefallingshapes/ npm run build`
- **Base path / domain:** `/thefallingshapes/` on `diaryofagianna.github.io`

> **Note:** In GitHub repository **Settings → Pages → Build and deployment → Source**, ensure **GitHub Actions** is selected. Because `vite.config.ts` sets relative manifest `start_url: "./"` and `scope: "./"`, PWA installation and offline caching resolve cleanly inside the subpath.

---

## Project Status

**Stable & deployed.** Core gameplay, responsive layouts, accessibility hooks, unit tests, and Playwright E2E suites are implemented and verified in CI.

When preparing a release, run manual checks on real hardware for environment-specific flows:
- **iOS / macOS Safari over HTTPS:** Install via **Share → Add to Home Screen** (`standalone` mode), toggle Airplane Mode, and confirm offline relaunch and persisted scores.
- **Screen readers:** Verify title, modals, and pause/end overlays with VoiceOver or NVDA.

---

## Credits & Acknowledgements

- **diaryofagianna** — Concept, visual direction, and design
- **Google Fonts** — *Cormorant Garamond*, *EB Garamond*, *IBM Plex Mono*, *La Belle Aurore*, and *Pinyon Script*
- **Lucide** (`lucide-react`) — Interface iconography
- **Vite & `vite-plugin-pwa`** — Build tooling and Workbox offline precaching

---

## License

© 2026 diaryofagianna. All rights reserved.

---

<p align="center">
  <em>Made with care by <strong>diaryofagianna</strong>.</em>
</p>
