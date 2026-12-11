# Lộ trình Phát triển Portfolio (v4.2 → v4.6)

Tài liệu này tóm tắt các bản nâng cấp đã hoàn thiện từ **v4.2 đến v4.6** cho **Góc Nhỏ Của Nghĩa (The Dev's Pixel Room)** và hướng dẫn chạy kiểm thử trình duyệt.

## Tổng kết các phiên bản đã triển khai

| Phiên bản | Chủ đề | Điểm nổi bật |
| --- | --- | --- |
| **v4.2** | **Engine & 60 FPS Wave 2** | Tự tạm dừng `<Canvas frameloop="never">` khi `QuickCVOverlay`, `PortfolioOS` hoặc `AdminApp` che kín (`shouldPause3DCanvas`); tách lazy 12 FX Stage 2/3 trong `Room.jsx` và `TVScreen` trong `TVSetup.jsx`; gộp 52 phím cơ thành 1 `<instancedMesh>` (`KeyboardKeysInstanced`) trong `DeskSetup.jsx`; pool geometry/material ở 5 cụm nội thất chính. |
| **v4.3** | **Recruiter Conversion & Mood URL** | Case Study song ngữ (*Problem / Architecture / Outcome*) cho toàn bộ 4 dự án ở `portfolio.js`, `ProjectsPanel.jsx` và `QuickCVOverlay.jsx` chuẩn in A4 PDF; Fast-Track URL `?recruiter=1` / `?tour=1`; URL chia sẻ mood phòng `?preset=...&wall=...&rug=...&led=...&cat=...&space=...` (`roomUrlParams.js`, `CustomizerModal.jsx`). |
| **v4.4** | **AI Companion v2** | Hỗ trợ SSE streaming (`stream: true`) trong Supabase Edge Function `ai-companion/index.ts` và `aiCompanionService.js`; thực thi chuỗi đa lệnh 3D (`detectMultiRoomIntents`); vòng phản hồi 👍/👎 (`recordAIFeedback`, `getAIFeedbackSummary`) hiển thị trong `AdminTelemetry.jsx`. |
| **v4.5** | **Modular Refactor & Dọn nợ** | Tách `windowConfig.js` từ `Window.jsx`, `balconyAssets.js` từ `BalconyProps.jsx`, `PixelPerson/characterConstants.js` từ `PixelPerson.jsx` (chuyển texture blob shadow sang lazy mount); dọn các comment lỗi font ở `DeskSetup.jsx`; gỡ dependency dư thừa `buffer`. |
| **v4.6** | **PWA, A11y & E2E Smoke Suite** | Nâng cấp `public/sw.js` (`pixel-room-v5.2`: Cache-First cho `/assets/`, Stale-While-Revalidate cho `/images/`, Network-First cho navigation); hook `useFocusTrap.js` + `role="dialog"`/`aria-modal="true"` trên các modal chính; bộ test `tests/v4Roadmap.test.js` và Playwright E2E `tests/e2e/smoke.spec.mjs`. |

## Chạy Kiểm thử Trình duyệt Thật (Playwright E2E)

1. Khởi chạy server preview cục bộ ở một terminal:
   ```bash
   npm run build && npm run preview -- --port 4173
   ```
2. (Nếu chưa cài Playwright) cài đặt một lần bên ngoài project hoặc devDependency:
   ```bash
   npm i -D playwright && npx playwright install chromium
   ```
3. Chạy smoke test đa kích thước màn hình (`Desktop 1440×900`, `Mobile dọc 390×844`, `Mobile ngang 844×390`):
   ```bash
   npm run test:e2e
   ```

> **Lưu ý Edge Function AI:** Nếu muốn bật Gemini SSE Streaming trên môi trường Supabase Live, chạy:
> `npx supabase functions deploy ai-companion --no-verify-jwt`
