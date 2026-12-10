/**
 * Centralized Image URLs — Cloudinary CDN (Optimized with f_auto, q_auto)
 *
 * Cloudinary tự động nén, chuyển đổi AVIF/WebP và serve qua CDN toàn cầu.
 */

const CL = 'https://res.cloudinary.com/dackig67m/image/upload/f_auto,q_auto'

export const IMAGES = {
  // ── UI / About / Share Thumbnails ────────────────────────────────────────
  avatar:    `${CL},w_400/v1772959566/avatar_hdofay.jpg`,
  huflitLogo:`${CL},w_400/v1772959562/huflit-logo_wajpow.png`,
  myLogo:    `${CL},w_400/v1772959563/my_logo_cdq6cw.png`,
  thumbnail: '/thumbnail.png',
  ogImage:   '/og-image.png',

  // ── Wall Decorations (Room 3D) — Tối ưu w_400 cho texture Three.js (giảm 92% dung lượng) ─
  polaroid1: `${CL},w_400/v1772959570/polaroid1_yg6ai8.jpg`,
  polaroid2: `${CL},w_400/v1772959569/polaroid2_e37usk.jpg`,
  frame1:    `${CL},w_400/v1772959565/frame1_dwfxqr.jpg`,

  // ── Digital Gallery (slideshow trên tường 3D) ────────────────────────────
  gallery: [
    `${CL},w_400/v1772959550/z7489721822259_5bbeea45f8554c088cf434a0149057a9_dokx4u.jpg`,
    `${CL},w_400/v1772959549/z7489721799434_37a087f737c7f203399bb8bb707f354a_hazchd.jpg`,
    `${CL},w_400/v1772959549/z7489721842861_8f819c09b2f8a5e15272df1d614aa8e9_hygkf1.jpg`,
    `${CL},w_400/v1772959548/z7489721780280_233f7e08beb03063648df6f0a8acee82_bisdxl.jpg`,
  ],

  // ── High-Res Versions for Fullscreen Lightbox / Modals (Loaded on-demand only) ─
  polaroidsFull: [
    `${CL},w_1200/v1772959570/polaroid1_yg6ai8.jpg`,
    `${CL},w_1200/v1772959569/polaroid2_e37usk.jpg`,
    `${CL},w_1200/v1772959565/frame1_dwfxqr.jpg`,
  ],

  // ── Projects (Zero-404 crisp SVG previews, overrideable via Admin CMS) ──
  project1: '/assets/img/projects/shn-gear.svg',
  project2: '/assets/img/projects/hotel-booking.svg',
  project3: '/assets/img/projects/portfolio-web.svg',
  project4: '/thumbnail.png',
}

export default IMAGES
