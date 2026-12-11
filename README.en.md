<div align="center">

<img src="./public/og-image.png" alt="Nghia's Room — Hero Banner" width="100%" />

# Nghia's Room
### Góc Nhỏ Của Nghĩa — Interactive 3D Isometric Portfolio

[Tiếng Việt](README.md) | **English**

*Step into Nghia's cozy 3D isometric room — listen to Lo-Fi vinyl beats, pet the cat, play 6 retro TV arcade games, explore Portfolio OS, and chat with a bilingual AI Companion at 60 FPS.*

[![Live Website](https://img.shields.io/badge/Live_Demo-www.nghiaroom.cv-FF6B35?style=for-the-badge&logo=vercel&logoColor=white)](https://www.nghiaroom.cv/)
[![Quick CV](https://img.shields.io/badge/Quick_CV-/?cv=1-0EA5E9?style=for-the-badge&logo=readthedocs&logoColor=white)](https://www.nghiaroom.cv/?cv=1)
[![Docs Spec](https://img.shields.io/badge/Docs-Architecture_Spec-6366F1?style=for-the-badge&logo=bookstack&logoColor=white)](docs/spec/README.md)
[![UML](https://img.shields.io/badge/Docs-UML_Diagrams-10B981?style=for-the-badge&logo=mermaid&logoColor=white)](docs/uml/README.md)

<br />

![React 18](https://img.shields.io/badge/React-18.3-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Three.js r170](https://img.shields.io/badge/Three.js-r170-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![React Three Fiber](https://img.shields.io/badge/R3F-v8-1E293B?style=for-the-badge&logo=react&logoColor=38BDF8)
![Vite 5](https://img.shields.io/badge/Vite-5.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Zustand 4](https://img.shields.io/badge/Zustand-v4-443E38?style=for-the-badge)
![Tailwind CSS 3](https://img.shields.io/badge/Tailwind_CSS-3.4-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)
![Supabase](https://img.shields.io/badge/Supabase-Cloud_%26_Realtime-18181B?style=for-the-badge&logo=supabase&logoColor=3ECF8E)
![Gemini AI](https://img.shields.io/badge/Gemini_AI-Edge_Function-1A73E8?style=for-the-badge&logo=googlegemini&logoColor=white)

<p>
  <a href="https://www.nghiaroom.cv/"><strong>🌐 Live Experience</strong></a> ·
  <a href="https://www.nghiaroom.cv/?cv=1"><strong>📄 Quick CV</strong></a> ·
  <a href="docs/spec/README.md"><strong>📐 System Spec</strong></a> ·
  <a href="docs/uml/README.md"><strong>🗺️ UML Diagrams</strong></a>
</p>

</div>

---

## 🖼️ 3D Visual Showcase

| ☀️ Morning (Day Mode) | 🌙 Night (Night Mode) |
| :---: | :---: |
| <img src="https://res.cloudinary.com/dackig67m/image/upload/v1773484649/room_cog0h6.png" alt="Nghia's Room — Day Mode" width="100%" /> | <img src="https://res.cloudinary.com/dackig67m/image/upload/v1773484649/dark_room_ietpe7.png" alt="Nghia's Room — Night Mode" width="100%" /> |

<details>
<summary>🎬 View full Diorama Thumbnail Preview</summary>
<br />
<p align="center">
  <img src="./public/thumbnail.png" alt="Nghia's Room — Diorama Overview" width="820" />
</p>
</details>

---

## 🧭 Interactive World Map

Every object inside the isometric room acts as an interactive portal via mouse click, touch controls, or `E` / `Enter` when walking close:

| Zone / 3D Object | Component | Interactive Experience |
| :--- | :--- | :--- |
| 🖥️ **Desk & PC Setup** | `DeskSetup` | Launches **Portfolio OS** (a draggable desktop window manager with 9 built-in apps: `Projects`, `Skills`, `About`, `Terminal`, `CodeLab`, `LoFiBeatMaker`, `BBSChat`, `Admin`, `Recycle`) & `WorkstationOverlay` |
| 📺 **Retro TV & Arcade Corner** | `TVSetup` / `TVScreen` | Play **6 Arcade mini-games** rendered right inside the 3D TV screen: 🐍 Snake, 🏓 Pong, 🦖 Dino Run, 🧩 Tetris, 🧱 Breakout, 👾 Space Invaders, plus `ArcadeTrophies`, `LeaderboardOverlay` & Mobile D-Pad |
| 💿 **Lo-Fi Record Player** | `RecordPlayer` | Opens the **Lo-Fi Music Player** (playlist, queue, track seeking, volume control & distance-aware `SpatialAudioBridge`) |
| 🪟 **Window & Atmosphere** | `Window` / `SeasonalEffects` | Toggles **Day / Night**, lighting presets, seasonal particle effects & `VolumetricSunbeams` |
| 🚪 **Balcony Threshold Mat** | `BalconyThresholdMat` / `BalconyDiorama` | Transitions smoothly between **Multi-Space** zones onto the 3D Balcony via `E` / `Enter` |
| 📋 **Polaroid Wall, Plan Board, Bookshelf & GitHub Wall** | `WallDecorations` / `PlanBoard` / `Shelf` / `GitHubWallBoard` / `GuestbookWall3D` | Opens `PolaroidLightbox`, `SkillsPanel`, `KanbanOverlay`, `BooksPanel`, live GitHub stats & 3D guestbook wall |
| 🐾 **Cat & Secret Collectibles** | `Cat` / `CatLaserToy` / `HiddenCollectibles` / `MemoryShards` / `SecretFloorRunes` | Pet the room cat, play with the laser toy, collect memory shards & track discoveries in `ExplorationJournal` |

---

## ✨ Feature Highlights

- **🚶 3D Exploration & Camera Director:** Walk freely around the room (`PixelPerson`) with `RoomMinimap`, switch across 3 camera modes (**Explore** / **Tour** / **Auto**), fine-tune framing in `CameraDirectorOverlay`, and snap room shots in `PhotoMode`.
- **🤖 AI Portfolio Companion (Gemini + Supabase Edge Function):** Bilingual VI/EN assistant (`AICompanionModal`) powered by the [`ai-companion` Edge Function](supabase/functions/ai-companion/README.md) using Gemini (`gemini-2.5-flash` by default), persistent memory via Supabase (`schema_v4_ai_memory.sql`), and automatic deterministic local fallback when offline or unconfigured.
- **🌐 Realtime Multiplayer & Social:** Live visitor presence (`GhostVisitors`) powered by Supabase Realtime, interactive `GuestbookOverlay`, and Arcade `LeaderboardOverlay`.
- **🎨 Room Studio Customizer, Command Palette & Quick CV:** Customize room themes and furniture (`CustomizerModal`), jump anywhere via `Ctrl/Cmd + K` (`CommandPalette`), open/print a clean 2D resume at `/?cv=1` (`QuickCVOverlay`), and install as a PWA (`manifest.webmanifest`, `sw.js`).
- **📱 Bilingual VI/EN & Mobile-first HUD:** Seamless Vietnamese/English switching powered by `i18next`, paired with an adaptive mobile HUD featuring an on-screen joystick and arcade touch D-pad.

---

## 🏗️ System Architecture & 60 FPS WebGL Optimization

```mermaid
flowchart TB
    Scene["3D Scene (R3F, Drei, Flyweight Pools, InstancedMesh, AdaptiveFpsGovernor)"]
    UI["UI & Portfolio OS (HUD, Panels, OSWindow, 9 Mini-Apps, AI Companion)"]
    State["State & Events (Zustand 6 Slices + Pub-Sub Event Bus)"]
    Data["Data & Cloud Layer (dataService, LocalStorage Fallback, Supabase Realtime/DB, Gemini Edge Function)"]

    Scene <-->|"Read/Dispatch State"| State
    UI <-->|"Read/Dispatch State"| State
    UI -->|"Emit Audio & Analytics"| State
    State <-->|"Sync & Cache"| Data
    UI <-->|"Live Chat & Auth"| Data
```

Key engineering optimizations implemented in the codebase:

- **Flyweight Pattern:** Shared geometries and materials cached in `src/components/Room/pools/GeometryPool.js` and `MaterialPool.js` to minimize GPU memory footprint.
- **InstancedMesh Batching:** Repeated meshes (floorboards in `Floor.jsx`, rug fringe, atmospheric particles, foliage details) batched with `InstancedMesh` to keep draw calls low.
- **Adaptive FPS Governor & Zero-Allocation `useFrame`:** `AdaptiveFpsGovernor.jsx` dynamically scales rendering load based on live FPS, avoiding `Vector3`/`Color`/`Matrix4` allocations inside `useFrame`.
- **Zustand Slices Architecture + Event Bus:** Modular state split across 6 slices (`ui`, `theme`, `character`, `exploration`, `loading`, `overlay`) with audio & analytics side-effects decoupled via `src/utils/eventBus.js`.
- **Vite Manual Chunks:** Splits bundles into `vendor-react`, `vendor-three`, `vendor-r3f`, `vendor-postprocessing`, `vendor-i18n`, `vendor-animation`, `vendor-state`, and `vendor-supabase` for faster initial loading.
- **Offline-first Repository:** `src/services/dataService.js` seamlessly falls back to `localStorage` when Supabase is unconfigured or unavailable.

---

## ⌨️ Keyboard Shortcuts

All global and contextual shortcuts are scoped cleanly to eliminate collisions across 3D exploration, TV Arcade, Lightbox, and the Lo-Fi Music Player:

| Key / Shortcut | Action |
| :--- | :--- |
| `W A S D` / `↑ ↓ ← →` | Move character in Explore mode / Control TV Arcade games |
| `Space` | Jump (Explore mode) / Arcade action (jump, hard drop, fire) |
| `E` / `Enter` | Interact with highlighted object & enter/exit the 3D Balcony |
| `M` | Toggle `RoomMinimap` |
| `Ctrl + K` / `⌘ + K` | Open `CommandPalette` |
| `Alt + P` | Play / Pause Lo-Fi Music Player |
| `Alt + M` | Mute / Unmute Lo-Fi audio |
| `Alt + ←` / `Alt + →` | Previous / Next track (hold `Shift` to seek `-5s` / `+5s`) |
| `Esc` | Pause / return to game menu in TV Arcade or close active overlay |

---

## 🧰 Tech Stack

| Category | Packages & Versions (`package.json`) |
| :--- | :--- |
| **3D & Graphics** | `three` (`^0.170.0`), `@react-three/fiber` (`^8.15.0`), `@react-three/drei` (`^9.88.0`), `@react-three/postprocessing` (`^2.15.0`) |
| **Frontend & UI** | `react` (`^18.3.1`), `react-dom` (`^18.3.1`), `tailwindcss` (`^3.4.1`), `framer-motion` (`^10.16.0`), `gsap` (`^3.14.2`), `lucide-react` (`^0.344.0`), `i18next` (`^25.8.18`), `react-i18next` (`^16.5.8`) |
| **State & Architecture** | `zustand` (`^4.4.0`), Zustand Slices Pattern, Custom Pub-Sub Event Bus (`src/utils/eventBus.js`) |
| **Backend, Realtime & AI** | `@supabase/supabase-js` (`^2.116.0`), Supabase Edge Functions (`Deno` + Gemini API), `@emailjs/browser` (`^4.4.1`), `@vercel/analytics` (`^1.6.1`) |
| **Build & Testing** | `vite` (`^5.4.2`), `terser` (`^5.46.0`), `eslint` (`^9.9.1`), `rollup-plugin-visualizer` (`^5.14.0`), Node.js Test Runner (`tests/*.test.js`) |

---

## 📁 Project Structure

```text
portfolio-1/
├── GEMINI.md                        # Architecture rules & Quality Gate guidelines
├── docs/
│   ├── spec/                        # Module-by-module technical specifications
│   └── uml/                         # UML Class & Use Case diagrams
├── public/
│   ├── assets/                      # Audio, images, PWA icons
│   ├── manifest.webmanifest         # PWA configuration & /?cv=1 shortcut
│   ├── og-image.png                 # Open Graph social card (1200x630)
│   ├── sw.js                        # Service Worker
│   └── thumbnail.png                # Diorama preview thumbnail
├── scripts/
│   ├── download-music.js            # Helper script to fetch local Lo-Fi tracks
│   └── generate-og-assets.ps1       # Script to generate OG & thumbnail assets
├── src/
│   ├── components/
│   │   ├── Admin/                   # Content management dashboard
│   │   ├── Panels/                  # Modular content tabs (About, Projects, Skills, Books, Playground, Contact)
│   │   ├── PortfolioOS/             # OSWindow & 9 desktop mini-apps
│   │   ├── Room/                    # 3D scene, pools/, games/ (6 games), PixelPerson/, Balcony/
│   │   └── UI/                      # HUD, AICompanionModal, MusicPlayer, PhotoMode, Guestbook, Minimap...
│   ├── data/                        # Portfolio, playlist, books, and image data
│   ├── i18n/                        # i18next config and vi / en locale bundles
│   ├── services/                    # dataService, supabaseClient, realtimeService, aiCompanionService, githubService
│   ├── store/slices/                # 6 Zustand slices (ui, theme, character, exploration, loading, overlay)
│   ├── utils/                       # eventBus, spatialAudio, uiLayoutState, playerState, useSounds, useMobile...
│   ├── App.jsx
│   └── main.jsx
├── supabase/
│   ├── functions/ai-companion/      # Gemini-powered Supabase Edge Function
│   └── schema_v3*.sql / v4*.sql     # Database schemas, RLS policies & AI memory tables
└── tests/                           # Unit/Integration tests (Node test runner) & e2e smoke test
```

---

## 🚀 Quick Start & Environment Variables

### Prerequisites
- **Node.js 18+** (latest LTS recommended)
- **npm 9+**

### Local Setup

```bash
git clone https://github.com/YouAreMyHome/portfolio.git
cd portfolio
npm install
cp .env.example .env.local
npm run dev
```

### Environment Variables (`.env.example`)

> **Note:** Every variable below is **optional** for local development. The app ships with an offline-first `localStorage` and mock-data fallback so everything boots smoothly without external credentials.

| Variable | Service | Purpose | Required |
| :--- | :--- | :--- | :---: |
| `VITE_EMAILJS_SERVICE_ID` | EmailJS | Service ID for the contact form | No |
| `VITE_EMAILJS_TEMPLATE_ID` | EmailJS | Email template ID | No |
| `VITE_EMAILJS_USER_ID` | EmailJS | EmailJS public key | No |
| `VITE_SUPABASE_URL` | Supabase | Supabase project URL | No |
| `VITE_SUPABASE_ANON_KEY` | Supabase | Anon public key for DB & Realtime | No |
| `VITE_SUPABASE_REALTIME_CHANNEL` | Supabase | Realtime lobby channel name (e.g. `pixel-room-lobby`) | No |
| `VITE_CLOUDINARY_CLOUD_NAME` | Cloudinary | Cloud name for Admin media uploads | No |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Cloudinary | Unsigned upload preset | No |
| `VITE_ADMIN_PASSCODE` | Admin | Fallback passcode when Supabase Auth is disabled | No |
| `VITE_AI_COMPANION_ENDPOINT` | AI Companion | URL of the deployed `ai-companion` Edge Function | No |

<details>
<summary>⚙️ Setting up Supabase Database & Gemini AI Companion Edge Function</summary>

1. **Run the SQL schemas in order** inside Supabase SQL Editor:
   - `supabase/schema_v3.sql`
   - `supabase/schema_v3_1_security.sql`
   - `supabase/schema_v3_3_studio.sql`
   - `supabase/schema_v4_1_grants.sql`
   - `supabase/schema_v4_ai_memory.sql`
2. **Configure secrets & deploy the Edge Function** (see [supabase/functions/ai-companion/README.md](supabase/functions/ai-companion/README.md)):

```bash
npx supabase secrets set GEMINI_API_KEY=your_gemini_api_key_here
# Optional model override (default: gemini-2.5-flash)
npx supabase secrets set GEMINI_MODEL=gemini-2.5-flash

npx supabase functions deploy ai-companion --no-verify-jwt
```

3. Set `VITE_AI_COMPANION_ENDPOINT` in `.env.local` or your Vercel project environment variables.

</details>

---

## 🧪 Scripts, Testing & Deployment

### Available Scripts (`package.json`)

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Build optimized production bundle into `dist/` |
| `npm run preview` | Preview the local production build |
| `npm run lint` | Run ESLint 9 checks (`eslint .`) |
| `npm test` | Run automated test suites in `tests/*.test.js` via Node Test Runner |
| `npm run check` | **Full Quality Gate:** runs `npm run lint && npm test && npm run build` |
| `npm run test:e2e` | Run end-to-end smoke test (`tests/e2e/smoke.spec.mjs`) |
| `npm run analyze` | Build with `rollup-plugin-visualizer` and output bundle report to `dist/stats.html` |
| `npm run deploy` | Build production bundle and publish `dist/` to the `gh-pages` branch |

> Following [GEMINI.md](GEMINI.md), every change goes through the `npm run check` Quality Gate (`0` ESLint errors/warnings, all tests passing, and a clean Vite production build).

### Deployment

1. **Vercel (Recommended):** Preconfigured via `vercel.json` (SPA rewrites to `index.html`, asset cache headers, and security headers). Import the repository into Vercel and optionally add Cloud/AI environment variables.
2. **GitHub Pages:** Enable GitHub Pages for the `gh-pages` branch and run `npm run deploy`. Note that `vite.config.js` sets `base: '/'` for the custom domain `www.nghiaroom.cv`; update `base` if hosting under a repository subpath.

---

## 📚 Documentation & Contact

- **Internal Docs:** [GEMINI.md](GEMINI.md) · [Technical Specs](docs/spec/README.md) · [UML Diagrams](docs/uml/README.md) · [AI Companion Function](supabase/functions/ai-companion/README.md)
- **Author:** **Le Trong Nghia** — Full-stack Developer (Ho Chi Minh City, Vietnam)
- **Website:** https://www.nghiaroom.cv/
- **GitHub:** https://github.com/YouAreMyHome
- **LinkedIn:** https://www.linkedin.com/in/youaremyhome/
- **Email:** ltn66441@gmail.com
