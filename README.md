<div align="center">

<img src="./public/og-image.png" alt="Góc Nhỏ Của Nghĩa — Hero Banner" width="100%" />

# Góc Nhỏ Của Nghĩa
### Nghia's Room — Interactive 3D Isometric Portfolio

**Tiếng Việt** | [English](README.en.md)

*Ghé chơi Góc Nhỏ Của Nghĩa — nghe chút nhạc Lo-Fi, vuốt ve bé mèo, chơi vài ván game retro trên TV, mở Portfolio OS và trò chuyện cùng AI Companion trong không gian 3D 60 FPS.*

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
  <a href="https://www.nghiaroom.cv/"><strong>🌐 Trải nghiệm trực tiếp</strong></a> ·
  <a href="https://www.nghiaroom.cv/?cv=1"><strong>📄 Xem nhanh CV</strong></a> ·
  <a href="docs/spec/README.md"><strong>📐 Đặc tả hệ thống</strong></a> ·
  <a href="docs/uml/README.md"><strong>🗺️ Sơ đồ UML</strong></a>
</p>

</div>

---

## 🖼️ Không gian 3D (Visual Showcase)

| ☀️ Buổi Sáng (Day Mode) | 🌙 Buổi Tối (Night Mode) |
| :---: | :---: |
| <img src="https://res.cloudinary.com/dackig67m/image/upload/v1773484649/room_cog0h6.png" alt="Góc Nhỏ Của Nghĩa — Buổi sáng" width="100%" /> | <img src="https://res.cloudinary.com/dackig67m/image/upload/v1773484649/dark_room_ietpe7.png" alt="Góc Nhỏ Của Nghĩa — Buổi tối" width="100%" /> |

<details>
<summary>🎬 Xem thêm ảnh tổng quan Diorama (Thumbnail Preview)</summary>
<br />
<p align="center">
  <img src="./public/thumbnail.png" alt="Góc Nhỏ Của Nghĩa — Tổng quan Diorama" width="820" />
</p>
</details>

---

## 🧭 Bản đồ tương tác trong phòng (Interactive World Map)

Mỗi vật thể trong căn phòng isometric đều là một cổng trải nghiệm tương tác trực tiếp bằng chuột, chạm cảm ứng hoặc phím `E` / `Enter` khi nhân vật tiến lại gần:

| Khu vực / Vật thể 3D | Component | Trải nghiệm mở ra |
| :--- | :--- | :--- |
| 🖥️ **Bàn làm việc & PC** | `DeskSetup` | Mở **Portfolio OS** (hệ điều hành desktop kéo thả gồm 9 app: `Projects`, `Skills`, `About`, `Terminal`, `CodeLab`, `LoFiBeatMaker`, `BBSChat`, `Admin`, `Recycle`) & `WorkstationOverlay` |
| 📺 **Tivi Retro & Góc Arcade** | `TVSetup` / `TVScreen` | Chơi **6 mini-game Arcade** trực tiếp trên màn hình TV 3D: 🐍 Snake, 🏓 Pong, 🦖 Dino Run, 🧩 Tetris, 🧱 Breakout, 👾 Space Invaders cùng `ArcadeTrophies`, `LeaderboardOverlay` & Mobile D-Pad |
| 💿 **Máy đĩa than Lo-Fi** | `RecordPlayer` | Mở **Lo-Fi Music Player** (playlist, hàng đợi, tua bài, điều chỉnh âm lượng & `SpatialAudioBridge` theo khoảng cách) |
| 🪟 **Cửa sổ & Bầu khí quyển** | `Window` / `SeasonalEffects` | Chuyển **Ngày / Đêm**, preset ánh sáng, hiệu ứng thời tiết theo mùa & tia nắng `VolumetricSunbeams` |
| 🚪 **Thảm Ban Công 3D** | `BalconyThresholdMat` / `BalconyDiorama` | Chuyển không gian **Multi-Space** bước ra Ban Công 3D qua phím `E` / `Enter` |
| 📋 **Tường Polaroid, Bảng Kế Hoạch, Kệ Sách & Bảng GitHub** | `WallDecorations` / `PlanBoard` / `Shelf` / `GitHubWallBoard` / `GuestbookWall3D` | Mở `PolaroidLightbox`, `SkillsPanel`, `KanbanOverlay`, `BooksPanel`, thống kê GitHub trực tiếp & tường sổ lưu niệm 3D |
| 🐾 **Bé Mèo & Vật Phẩm Bí Mật** | `Cat` / `CatLaserToy` / `HiddenCollectibles` / `MemoryShards` / `SecretFloorRunes` | Vuốt ve bé mèo, đồ chơi laser, thu thập mảnh ký ức & ghi dấu tiến trình trong `ExplorationJournal` |

---

## ✨ Điểm nhấn tính năng (Feature Highlights)

- **🚶 Khám phá 3D & Camera Director:** Di chuyển nhân vật tự do (`PixelPerson`) kết hợp `RoomMinimap`, hỗ trợ 3 chế độ camera (**Khám phá** / **Tham quan** / **Tự động**), điều khiển góc máy nâng cao (`CameraDirectorOverlay`) và chế độ chụp ảnh căn phòng (`PhotoMode`).
- **🤖 AI Portfolio Companion (Gemini + Supabase Edge Function):** Trợ lý AI song ngữ Việt/Anh (`AICompanionModal`) kết nối [Edge Function `ai-companion`](supabase/functions/ai-companion/README.md) dùng model Gemini (`gemini-2.5-flash` mặc định), lưu ngữ cảnh/bộ nhớ cá nhân hóa trên Supabase (`schema_v4_ai_memory.sql`) và tự động fallback về bộ trả lời cục bộ thông minh khi offline hoặc chưa cấu hình API key.
- **🌐 Realtime Multiplayer & Cộng đồng:** Hiển thị khách ghé thăm trực tuyến theo thời gian thực (`GhostVisitors`) qua Supabase Realtime, Sổ lưu niệm (`GuestbookOverlay`) và Bảng xếp hạng Arcade (`LeaderboardOverlay`).
- **🎨 Room Studio Customizer, Command Palette & Quick CV:** Tùy biến nội thất và tông màu căn phòng (`CustomizerModal`), mở nhanh mọi chức năng bằng `Ctrl/Cmd + K` (`CommandPalette`), xem/in CV 2D tức thì qua `/?cv=1` (`QuickCVOverlay`) và cài đặt như ứng dụng PWA (`manifest.webmanifest`, `sw.js`).
- **📱 Đa ngôn ngữ VI/EN & Mobile-first HUD:** Hỗ trợ chuyển đổi mượt mà Việt/Anh với `i18next`, giao diện HUD di động tinh gọn tích hợp joystick di chuyển và D-pad chơi game cảm ứng.

---

## 🏗️ Kiến trúc hệ thống & Tối ưu WebGL 60 FPS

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

Các kỹ thuật tối ưu cốt lõi được áp dụng trong mã nguồn:

- **Flyweight Pattern:** Tái sử dụng Geometry và Material dùng chung tại `src/components/Room/pools/GeometryPool.js` và `MaterialPool.js` nhằm giảm tải bộ nhớ GPU.
- **InstancedMesh Batching:** Gộp các chi tiết lặp lại (ván sàn ở `Floor.jsx`, tua rua thảm, hạt khí quyển, chi tiết lặp) thành `InstancedMesh` để giữ số Draw Calls ở mức thấp.
- **Adaptive FPS Governor & Zero-Allocation `useFrame`:** `AdaptiveFpsGovernor.jsx` tự động điều chỉnh chất lượng render theo FPS thực tế; tránh cấp phát `Vector3`/`Color`/`Matrix4` mới trong render loop `useFrame`.
- **Zustand Slices Architecture + Event Bus:** Phân tách store thành 6 slices độc lập (`ui`, `theme`, `character`, `exploration`, `loading`, `overlay`) và điều phối âm thanh/analytics qua Pub-Sub `src/utils/eventBus.js`.
- **Vite Manual Chunks:** Cô lập bundle thành `vendor-react`, `vendor-three`, `vendor-r3f`, `vendor-postprocessing`, `vendor-i18n`, `vendor-animation`, `vendor-state` và `vendor-supabase` giúp tối ưu thời gian tải ban đầu.
- **Offline-first Repository:** `src/services/dataService.js` tự động fallback sang `localStorage` khi chưa cấu hình Supabase hoặc mất kết nối mạng.

---

## ⌨️ Bảng phím tắt (Keyboard Shortcuts)

Hệ thống phím tắt đã được rà soát để tách biệt hoàn toàn giữa chế độ khám phá 3D, chơi game Arcade, Lightbox và trình phát nhạc:

| Phím / Tổ hợp | Chức năng |
| :--- | :--- |
| `W A S D` / `↑ ↓ ← →` | Di chuyển nhân vật trong chế độ Khám phá / Điều khiển game TV Arcade |
| `Space` | Nhảy (chế độ Khám phá) / Hành động trong TV Arcade (nhảy, thả khối, bắn) |
| `E` / `Enter` | Tương tác với vật thể nổi bật & chuyển sang không gian Ban Công |
| `M` | Bật / tắt bản đồ nhỏ (`RoomMinimap`) |
| `Ctrl + K` / `⌘ + K` | Mở bảng điều hướng nhanh (`CommandPalette`) |
| `Alt + P` | Phát / tạm dừng trình phát nhạc Lo-Fi |
| `Alt + M` | Tắt / bật âm thanh nhạc Lo-Fi |
| `Alt + ←` / `Alt + →` | Chuyển bài trước / kế tiếp (giữ thêm `Shift` để tua `-5s` / `+5s`) |
| `Esc` | Tạm dừng / quay lại menu trong TV Arcade hoặc đóng overlay đang mở |

---

## 🧰 Công nghệ sử dụng (Tech Stack)

| Nhóm | Công nghệ & Phiên bản (`package.json`) |
| :--- | :--- |
| **3D & Đồ họa** | `three` (`^0.170.0`), `@react-three/fiber` (`^8.15.0`), `@react-three/drei` (`^9.88.0`), `@react-three/postprocessing` (`^2.15.0`) |
| **Frontend & UI** | `react` (`^18.3.1`), `react-dom` (`^18.3.1`), `tailwindcss` (`^3.4.1`), `framer-motion` (`^10.16.0`), `gsap` (`^3.14.2`), `lucide-react` (`^0.344.0`), `i18next` (`^25.8.18`), `react-i18next` (`^16.5.8`) |
| **State & Kiến trúc** | `zustand` (`^4.4.0`), Zustand Slices Pattern, Custom Pub-Sub Event Bus (`src/utils/eventBus.js`) |
| **Backend, Realtime & AI** | `@supabase/supabase-js` (`^2.116.0`), Supabase Edge Functions (`Deno` + Gemini API), `@emailjs/browser` (`^4.4.1`), `@vercel/analytics` (`^1.6.1`) |
| **Build & Kiểm thử** | `vite` (`^5.4.2`), `terser` (`^5.46.0`), `eslint` (`^9.9.1`), `rollup-plugin-visualizer` (`^5.14.0`), Node.js Test Runner (`tests/*.test.js`) |

---

## 📁 Cấu trúc thư mục (Project Structure)

```text
portfolio-1/
├── GEMINI.md                        # Quy chuẩn kiến trúc & Quality Gate cho dự án
├── docs/
│   ├── spec/                        # Đặc tả kỹ thuật chi tiết từng module
│   └── uml/                         # Sơ đồ UML (Class & Use Case)
├── public/
│   ├── assets/                      # Âm thanh, hình ảnh, icon PWA
│   ├── manifest.webmanifest         # Cấu hình PWA & shortcut /?cv=1
│   ├── og-image.png                 # Open Graph social card (1200x630)
│   ├── sw.js                        # Service Worker
│   └── thumbnail.png                # Ảnh preview diorama
├── scripts/
│   ├── download-music.js            # Script hỗ trợ tải nhạc local
│   └── generate-og-assets.ps1       # Script tạo tài nguyên OG/Thumbnail
├── src/
│   ├── components/
│   │   ├── Admin/                   # CMS quản trị nội dung
│   │   ├── Panels/                  # Các tab nội dung (About, Projects, Skills, Books, Playground, Contact)
│   │   ├── PortfolioOS/             # OSWindow & 9 ứng dụng desktop trong giả lập máy tính
│   │   ├── Room/                    # Scene 3D, pools/, games/ (6 games), PixelPerson/, Balcony/
│   │   └── UI/                      # HUD, AICompanionModal, MusicPlayer, PhotoMode, Guestbook, Minimap...
│   ├── data/                        # Dữ liệu portfolio, playlist, books, images
│   ├── i18n/                        # Cấu hình & bản dịch vi / en
│   ├── services/                    # dataService, supabaseClient, realtimeService, aiCompanionService, githubService
│   ├── store/slices/                # 6 Zustand slices (ui, theme, character, exploration, loading, overlay)
│   ├── utils/                       # eventBus, spatialAudio, uiLayoutState, playerState, useSounds, useMobile...
│   ├── App.jsx
│   └── main.jsx
├── supabase/
│   ├── functions/ai-companion/      # Edge Function gọi Gemini API
│   └── schema_v3*.sql / v4*.sql     # Script SQL khởi tạo DB, RLS & AI Memory
└── tests/                           # Unit/Integration tests (Node test runner) & e2e smoke test
```

---

## 🚀 Cài đặt nhanh & Biến môi trường

### Yêu cầu môi trường
- **Node.js 18+** (khuyến nghị bản LTS mới)
- **npm 9+**

### Chạy dự án trên máy local

```bash
git clone https://github.com/YouAreMyHome/portfolio.git
cd portfolio
npm install
cp .env.example .env.local
npm run dev
```

### Biến môi trường (`.env.example`)

> **Lưu ý:** Toàn bộ biến môi trường bên dưới đều **tùy chọn** khi chạy local. Ứng dụng tích hợp sẵn cơ chế offline-first fallback bằng dữ liệu mẫu và `localStorage` nên vẫn khởi chạy mượt mà kể cả khi chưa cấu hình dịch vụ ngoài.

| Biến môi trường | Dịch vụ | Mục đích | Bắt buộc |
| :--- | :--- | :--- | :---: |
| `VITE_EMAILJS_SERVICE_ID` | EmailJS | Service ID gửi form liên hệ | Không |
| `VITE_EMAILJS_TEMPLATE_ID` | EmailJS | Template ID cho email liên hệ | Không |
| `VITE_EMAILJS_USER_ID` | EmailJS | Public Key của EmailJS | Không |
| `VITE_SUPABASE_URL` | Supabase | URL dự án Supabase | Không |
| `VITE_SUPABASE_ANON_KEY` | Supabase | Anon Public Key cho DB & Realtime | Không |
| `VITE_SUPABASE_REALTIME_CHANNEL` | Supabase | Tên kênh lobby multiplayer (VD: `pixel-room-lobby`) | Không |
| `VITE_CLOUDINARY_CLOUD_NAME` | Cloudinary | Cloud Name dùng khi upload media ở Admin | Không |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Cloudinary | Unsigned Upload Preset | Không |
| `VITE_ADMIN_PASSCODE` | Admin | Passcode fallback khi chưa bật Supabase Auth | Không |
| `VITE_AI_COMPANION_ENDPOINT` | AI Companion | URL Supabase Edge Function `ai-companion` | Không |

<details>
<summary>⚙️ Hướng dẫn thiết lập Supabase Database & Gemini AI Companion Edge Function</summary>

1. **Khởi tạo bảng & phân quyền SQL trong Supabase SQL Editor** (chạy theo đúng thứ tự):
   - `supabase/schema_v3.sql`
   - `supabase/schema_v3_1_security.sql`
   - `supabase/schema_v3_3_studio.sql`
   - `supabase/schema_v4_1_grants.sql`
   - `supabase/schema_v4_ai_memory.sql`
2. **Thiết lập Secret & Deploy AI Companion Edge Function** (chi tiết tại [supabase/functions/ai-companion/README.md](supabase/functions/ai-companion/README.md)):

```bash
npx supabase secrets set GEMINI_API_KEY=your_gemini_api_key_here
# Tùy chọn model (mặc định: gemini-2.5-flash)
npx supabase secrets set GEMINI_MODEL=gemini-2.5-flash

npx supabase functions deploy ai-companion --no-verify-jwt
```

3. Gán URL Edge Function vào biến `VITE_AI_COMPANION_ENDPOINT` trong `.env.local` hoặc trên Vercel Environment Variables.

</details>

---

## 🧪 Scripts, Kiểm thử & Triển khai

### Danh sách Scripts (`package.json`)

| Lệnh | Mô tả |
| :--- | :--- |
| `npm run dev` | Khởi chạy Vite dev server ở chế độ phát triển |
| `npm run build` | Biên dịch bundle production tối ưu vào `dist/` |
| `npm run preview` | Xem trước bản build production trên local |
| `npm run lint` | Kiểm tra mã nguồn bằng ESLint 9 (`eslint .`) |
| `npm test` | Chạy bộ test tự động tại `tests/*.test.js` qua Node Test Runner |
| `npm run check` | **Quality Gate tổng hợp:** chạy tuần tự `npm run lint && npm test && npm run build` |
| `npm run test:e2e` | Chạy smoke test end-to-end (`tests/e2e/smoke.spec.mjs`) |
| `npm run analyze` | Build kèm `rollup-plugin-visualizer` xuất báo cáo kích thước chunk tại `dist/stats.html` |
| `npm run deploy` | Build production và đẩy `dist/` lên nhánh `gh-pages` |

> Dự án áp dụng **Quality Gate** theo [GEMINI.md](GEMINI.md): trước khi hoàn thành thay đổi, mã nguồn cần vượt qua `npm run check` với `0` ESLint errors/warnings, toàn bộ unit/integration tests pass và `vite build` thành công.

### Triển khai (Deployment)

1. **Vercel (Khuyến nghị):** Đã cấu hình sẵn `vercel.json` (SPA routing rewrite về `index.html`, cache headers cho assets, security headers cơ bản). Chỉ cần import repo vào Vercel và thêm biến môi trường nếu muốn bật tính năng Cloud/AI.
2. **GitHub Pages:** Bật GitHub Pages cho nhánh `gh-pages` rồi chạy `npm run deploy`. Lưu ý `vite.config.js` hiện cấu hình `base: '/'` cho domain riêng `www.nghiaroom.cv`; nếu deploy dưới subpath của repo, hãy cập nhật `base` tương ứng.

---

## 📚 Tài liệu & Liên hệ

- **Tài liệu nội bộ:** [GEMINI.md](GEMINI.md) · [Đặc tả kỹ thuật](docs/spec/README.md) · [Sơ đồ UML](docs/uml/README.md) · [AI Companion Function](supabase/functions/ai-companion/README.md)
- **Tác giả:** **Lê Trọng Nghĩa** — Full-stack Developer (TP. Hồ Chí Minh, Việt Nam)
- **Website:** https://www.nghiaroom.cv/
- **GitHub:** https://github.com/YouAreMyHome
- **LinkedIn:** https://www.linkedin.com/in/youaremyhome/
- **Email:** ltn66441@gmail.com
