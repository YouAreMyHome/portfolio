import { useRef, useMemo, useEffect } from 'react'
import * as THREE from 'three'
import { personalInfo, projects as defaultProjects } from '../../../data/portfolio'
import { IMAGES } from '../../../data/images'
import { getRepoStatsForProject } from '../../../services/githubService'

const HEATMAP_PALETTE = ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353']

/**
 * Draw High-DPI Personal Branding & Developer Profile Screen (Screen 1 - Left Monitor)
 * 1024x600 Retina Canvas Texture with Avatar, Dev Presence, Tech Matrix, and GitHub Heatmap
 */
export function drawProfileScreen(ctx, avatarImg, githubData = null, presence = null) {
  const W = 1024
  const H = 600

  // 1. Deep Space Cyber Background with Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W, H)
  bgGrad.addColorStop(0, '#0a0e17')
  bgGrad.addColorStop(0.5, '#0b1324')
  bgGrad.addColorStop(1, '#080d1a')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, W, H)

  // 2. Subtle Blueprint / Cyber Grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.04)'
  ctx.lineWidth = 1
  for (let x = 0; x < W; x += 32) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, H)
    ctx.stroke()
  }
  for (let y = 0; y < H; y += 32) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(W, y)
    ctx.stroke()
  }

  // Radial ambient glow behind avatar
  const avatarGlow = ctx.createRadialGradient(185, 200, 10, 185, 200, 240)
  avatarGlow.addColorStop(0, 'rgba(56, 189, 248, 0.16)')
  avatarGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = avatarGlow
  ctx.fillRect(0, 0, 400, 450)

  // 3. Window Title Bar
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, W, 46)
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(0, 46)
  ctx.lineTo(W, 46)
  ctx.stroke()

  // Window Dots (macOS / Linux terminal style)
  const dots = [
    { x: 26, color: '#ef4444' },
    { x: 44, color: '#eab308' },
    { x: 62, color: '#22c55e' },
  ]
  dots.forEach(({ x, color }) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, 23, 6, 0, Math.PI * 2)
    ctx.fill()
  })

  // Title bar text
  ctx.fillStyle = '#94a3b8'
  ctx.font = '13px Consolas, "JetBrains Mono", monospace'
  ctx.fillText('letrongnghia.me // DEVELOPER_IDENTITY.PROFILE', 90, 27)

  // Real-time Dev Presence status tag on top right
  const statusTag = presence?.monitorTag || 'CODING // SHIPPING FEATURES'
  const statusDotColor = presence?.dot || '#22c55e'
  ctx.font = 'bold 12px Consolas, monospace'
  const tagWidth = ctx.measureText(statusTag).width
  const tagX = Math.max(660, W - 24 - tagWidth)
  ctx.fillStyle = statusDotColor
  ctx.beginPath()
  ctx.arc(tagX - 13, 23, 4.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#e2e8f0'
  ctx.fillText(statusTag, tagX, 27)

  // 4. Left Card Container (Avatar & Meta Info)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)'
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(32, 64, 305, 505, 14)
  ctx.fill()
  ctx.stroke()

  // Avatar Halo / Ring
  const ax = 184
  const ay = 175
  const ar = 78
  ctx.save()
  ctx.shadowColor = '#38bdf8'
  ctx.shadowBlur = 18
  ctx.strokeStyle = '#38bdf8'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.arc(ax, ay, ar + 3, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()

  // Avatar Image
  if (avatarImg && avatarImg.complete && avatarImg.naturalWidth > 0) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(ax, ay, ar, 0, Math.PI * 2)
    ctx.clip()
    ctx.drawImage(avatarImg, ax - ar, ay - ar, ar * 2, ar * 2)
    ctx.restore()
  } else {
    // Procedural Avatar Fallback
    const pGrad = ctx.createLinearGradient(ax - ar, ay - ar, ax + ar, ay + ar)
    pGrad.addColorStop(0, '#0284c7')
    pGrad.addColorStop(1, '#4f46e5')
    ctx.fillStyle = pGrad
    ctx.beginPath()
    ctx.arc(ax, ay, ar, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 36px "Segoe UI", sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('LTN', ax, ay + 12)
    ctx.textAlign = 'left'
  }

  // Status Badge Pill
  ctx.fillStyle = 'rgba(34, 197, 94, 0.16)'
  ctx.strokeStyle = 'rgba(34, 197, 94, 0.45)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.roundRect(58, 276, 252, 28, 14)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#22c55e'
  ctx.beginPath()
  ctx.arc(76, 290, 4.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#4ade80'
  ctx.font = 'bold 11px "Segoe UI", sans-serif'
  ctx.fillText('AVAILABLE FOR PROJECTS', 90, 294)

  // Info details in left card
  const leftDetails = [
    { label: 'ROLE', value: 'Full-Stack Developer' },
    { label: 'UNI', value: personalInfo.title || 'HUFLIT (2022 - 2026)' },
    { label: 'LOC', value: 'Ho Chi Minh City, VN' },
    { label: 'FOCUS', value: '3D WebGL • React' },
    { label: 'EMAIL', value: personalInfo.email || 'ltn66441@gmail.com' },
  ]

  leftDetails.forEach(({ label, value }, idx) => {
    const ly = 332 + idx * 42
    ctx.fillStyle = '#64748b'
    ctx.font = 'bold 10px Consolas, monospace'
    ctx.fillText(label, 52, ly)
    ctx.fillStyle = '#f1f5f9'
    ctx.font = '12px "Segoe UI", sans-serif'
    ctx.fillText(value, 52, ly + 17)

    if (idx < leftDetails.length - 1) {
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(52, ly + 25)
      ctx.lineTo(315, ly + 25)
      ctx.stroke()
    }
  })

  // 5. Right Card Container (Developer Bio & Tech Matrix)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)'
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(355, 64, 637, 505, 14)
  ctx.fill()
  ctx.stroke()

  // Tag Badge on top of right card
  ctx.fillStyle = 'rgba(2, 132, 199, 0.22)'
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.roundRect(380, 84, 250, 24, 6)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#38bdf8'
  ctx.font = 'bold 10px Consolas, monospace'
  ctx.fillText('PORTFOLIO DEVELOPER IDENTITY', 392, 100)

  // Hero Name: LÊ TRỌNG NGHĨA
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 36px "Segoe UI", sans-serif'
  ctx.fillText('LÊ TRỌNG NGHĨA', 380, 150)

  // Subtitle / English Name & Title
  ctx.fillStyle = '#38bdf8'
  ctx.font = '16px "Segoe UI", sans-serif'
  ctx.fillText('Le Trong Nghia  •  Full-Stack Developer & Creative Engineer', 380, 178)

  // Divider Line
  const divGrad = ctx.createLinearGradient(380, 196, 950, 196)
  divGrad.addColorStop(0, '#38bdf8')
  divGrad.addColorStop(0.7, '#6366f1')
  divGrad.addColorStop(1, 'transparent')
  ctx.strokeStyle = divGrad
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(380, 196)
  ctx.lineTo(950, 196)
  ctx.stroke()

  // Bio Highlights
  const bullets = [
    '▹ Sinh viên chuyên ngành Công Nghệ Thông Tin tại HUFLIT (2022 - 2026)',
    '▹ Chuyên sâu phát triển Web hiện đại, Interactive 3D WebGL & React Three Fiber',
    '▹ Đam mê tối ưu hiệu năng 60 FPS, Low Draw Calls và trải nghiệm người dùng tinh tế',
  ]
  bullets.forEach((b, i) => {
    ctx.fillStyle = '#cbd5e1'
    ctx.font = '13px "Segoe UI", sans-serif'
    ctx.fillText(b, 380, 226 + i * 24)
  })

  // Tech Stack Matrix Section
  ctx.fillStyle = '#94a3b8'
  ctx.font = 'bold 11px Consolas, monospace'
  ctx.fillText('KỸ NĂNG & CÔNG NGHỆ CỐT LÕI (CORE TECH MATRIX)', 380, 314)

  const chipsRow1 = ['React 18', 'Three.js', 'React Three Fiber', 'Node.js', 'TypeScript']
  const chipsRow2 = ['TailwindCSS', 'Zustand v4', 'Supabase', 'Vite 5', 'WebGL / Shaders', 'Git']

  const drawChip = (
    label,
    x,
    y,
    bg = 'rgba(30, 41, 59, 0.95)',
    border = 'rgba(125, 211, 252, 0.35)',
    color = '#e0f2fe'
  ) => {
    ctx.font = 'bold 11px "Segoe UI", sans-serif'
    const tw = ctx.measureText(label).width
    const cw = tw + 22
    ctx.fillStyle = bg
    ctx.strokeStyle = border
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.roundRect(x, y, cw, 28, 6)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = color
    ctx.fillText(label, x + 11, y + 18)
    return cw + 10
  }

  let chipX1 = 380
  chipsRow1.forEach((chip) => {
    chipX1 += drawChip(
      chip,
      chipX1,
      328,
      'rgba(14, 116, 144, 0.25)',
      'rgba(56, 189, 248, 0.45)',
      '#7dd3fc'
    )
  })

  let chipX2 = 380
  chipsRow2.forEach((chip) => {
    chipX2 += drawChip(
      chip,
      chipX2,
      366,
      'rgba(30, 41, 59, 0.85)',
      'rgba(148, 163, 184, 0.25)',
      '#e2e8f0'
    )
  })

  // Live GitHub Activity & Contribution Matrix Box
  const ghBoxX = 380
  const ghBoxY = 404
  const ghBoxW = 585
  const ghBoxH = 132
  ctx.fillStyle = 'rgba(10, 15, 30, 0.9)'
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.roundRect(ghBoxX, ghBoxY, ghBoxW, ghBoxH, 8)
  ctx.fill()
  ctx.stroke()

  const ghUsername = githubData?.username || 'YouAreMyHome'
  const ghCommits = githubData?.totalContributions ?? 186
  const ghStreak = githubData?.currentStreak ?? 5
  const ghRepos = githubData?.publicRepos ?? 14
  const isLiveGh = githubData?.source === 'live'

  ctx.fillStyle = isLiveGh ? '#22c55e' : '#38bdf8'
  ctx.beginPath()
  ctx.arc(ghBoxX + 16, ghBoxY + 18, 4, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#94a3b8'
  ctx.font = 'bold 10px Consolas, monospace'
  ctx.fillText(`@${ghUsername} // CONTRIBUTION MATRIX`, ghBoxX + 28, ghBoxY + 21)

  const summaryText = `${ghCommits} commits  •  ${ghStreak}d streak  •  ${ghRepos} repos`
  ctx.font = 'bold 10px Consolas, monospace'
  ctx.fillStyle = '#cbd5e1'
  const summaryW = ctx.measureText(summaryText).width
  ctx.fillText(summaryText, ghBoxX + ghBoxW - 16 - summaryW, ghBoxY + 21)

  // Draw 16x7 contribution heatmap
  const cells = Array.isArray(githubData?.cells) ? githubData.cells : []
  const cellSize = 11
  const gap = 3
  const gridStartX = ghBoxX + 16
  const gridStartY = ghBoxY + 33

  for (let week = 0; week < 16; week++) {
    for (let day = 0; day < 7; day++) {
      const idx = week * 7 + day
      const level = cells[idx]?.level ?? ((week + day) % 5)
      const cx = gridStartX + week * (cellSize + gap)
      const cy = gridStartY + day * (cellSize + gap)
      ctx.fillStyle = HEATMAP_PALETTE[Math.min(4, Math.max(0, level))]
      ctx.beginPath()
      ctx.roundRect(cx, cy, cellSize, cellSize, 2)
      ctx.fill()
    }
  }

  // Right-side highlights + Less/More legend inside GitHub card
  const infoX = gridStartX + 16 * (cellSize + gap) + 22
  ctx.fillStyle = '#38bdf8'
  ctx.font = 'bold 11px Consolas, monospace'
  ctx.fillText('LIVE GITHUB TELEMETRY', infoX, ghBoxY + 52)

  ctx.fillStyle = '#cbd5e1'
  ctx.font = '11px "Segoe UI", sans-serif'
  ctx.fillText(
    `★ ${githubData?.totalStars ?? 62} total stars  •  ${githubData?.topLanguage || 'JavaScript'}`,
    infoX,
    ghBoxY + 74
  )
  ctx.fillStyle = '#94a3b8'
  ctx.fillText(`Site: letrongnghia.me  •  in/youaremyhome`, infoX, ghBoxY + 95)

  // Compact Legend (Less [5 squares] More)
  ctx.fillStyle = '#64748b'
  ctx.font = '10px Consolas, monospace'
  ctx.fillText('Less', infoX, ghBoxY + 121)
  for (let lv = 0; lv < 5; lv++) {
    ctx.fillStyle = HEATMAP_PALETTE[lv]
    ctx.beginPath()
    ctx.roundRect(infoX + 32 + lv * 14, ghBoxY + 112, 10, 10, 2)
    ctx.fill()
  }
  ctx.fillStyle = '#64748b'
  ctx.fillText('More', infoX + 106, ghBoxY + 121)

  // Bottom Notice
  ctx.fillStyle = '#475569'
  ctx.font = '11px Consolas, monospace'
  ctx.fillText('Interactive Workstation // Click Right Screen to interact with PortfolioOS', 380, 554)

  // 6. Realistic Scanline Overlay
  ctx.fillStyle = 'rgba(0, 0, 0, 0.025)'
  for (let y = 0; y < H; y += 2) {
    ctx.fillRect(0, y, W, 1)
  }
}

/**
 * Draw Windows 95 Retro-Modern Desktop Preview (Screen 2 - Right Monitor when idle)
 * 1024x600 Retina Canvas Texture with Teal Wallpaper, Live Repo Cards, and Local Taskbar Clock
 */
export function drawOSPreview(ctx, project = null, githubData = null, presence = null) {
  const W = 1024
  const H = 600

  // 1. Classic Windows 95 Teal Desktop
  ctx.fillStyle = '#008080'
  ctx.fillRect(0, 0, W, H)

  // 2. Desktop Icons on Left
  const icons = [
    { name: 'My Computer', icon: '💻' },
    { name: 'My Projects', icon: '📁' },
    { name: 'Terminal', icon: '⌨️' },
    { name: 'About Me.txt', icon: '📝' },
    { name: 'Recycle Bin', icon: '🗑️' },
    { name: 'Admin CMS', icon: '⚙️' },
  ]

  icons.forEach(({ name, icon }, i) => {
    const ix = 35
    const iy = 30 + i * 82

    if (i === 1) {
      ctx.fillStyle = 'rgba(0, 0, 128, 0.5)'
      ctx.fillRect(ix - 12, iy - 10, 80, 72)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)'
      ctx.strokeRect(ix - 12, iy - 10, 80, 72)
    }

    ctx.font = '32px sans-serif'
    ctx.fillText(icon, ix + 10, iy + 26)

    ctx.fillStyle = '#ffffff'
    ctx.font = '12px "Segoe UI", Tahoma, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(name, ix + 28, iy + 52)
    ctx.textAlign = 'left'
  })

  // 3. Open Window: "My Projects"
  const wx = 180
  const wy = 45
  const ww = 780
  const wh = 490

  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'
  ctx.fillRect(wx + 8, wy + 8, ww, wh)

  ctx.fillStyle = '#c0c0c0'
  ctx.fillRect(wx, wy, ww, wh)

  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(wx, wy + wh)
  ctx.lineTo(wx, wy)
  ctx.lineTo(wx + ww, wy)
  ctx.stroke()

  ctx.strokeStyle = '#808080'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(wx + ww, wy)
  ctx.lineTo(wx + ww, wy + wh)
  ctx.lineTo(wx, wy + wh)
  ctx.stroke()

  const titleGrad = ctx.createLinearGradient(wx + 4, wy + 4, wx + ww - 8, wy + 4)
  titleGrad.addColorStop(0, '#000080')
  titleGrad.addColorStop(1, '#1084d0')
  ctx.fillStyle = titleGrad
  ctx.fillRect(wx + 4, wy + 4, ww - 8, 28)

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 13px "Segoe UI", Tahoma, sans-serif'
  ctx.fillText('📁  My Projects - Portfolio Showcase', wx + 12, wy + 23)

  const btnX = wx + ww - 76
  const drawWinBtn = (symbol, bx) => {
    ctx.fillStyle = '#c0c0c0'
    ctx.fillRect(bx, wy + 7, 20, 20)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1
    ctx.strokeRect(bx, wy + 7, 20, 20)
    ctx.fillStyle = '#000000'
    ctx.font = 'bold 11px Tahoma, sans-serif'
    ctx.fillText(symbol, bx + 5, wy + 21)
  }
  drawWinBtn('_', btnX)
  drawWinBtn('□', btnX + 22)
  drawWinBtn('✕', btnX + 44)

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(wx + 6, wy + 36, ww - 12, wh - 42)
  ctx.strokeStyle = '#808080'
  ctx.strokeRect(wx + 6, wy + 36, ww - 12, wh - 42)

  const projectsList = defaultProjects.slice(0, 4).map((p, idx) => {
    const sourceProj = idx === 0 && project ? project : p
    const stats = getRepoStatsForProject(githubData, sourceProj)
    const starsLabel = stats ? `★ ${stats.stars}  •  ${stats.language}` : null
    return {
      title: sourceProj.title,
      tech: Array.isArray(sourceProj.tags) ? sourceProj.tags.slice(0, 3).join(' • ') : 'React • Node.js',
      role: sourceProj.role || 'Full-stack Developer',
      repoBadge: starsLabel,
    }
  })

  projectsList.forEach(({ title, tech, role, repoBadge }, pi) => {
    const px = wx + 24 + (pi % 2) * 370
    const py = wy + 55 + Math.floor(pi / 2) * 205
    const pw = 350
    const ph = 185

    ctx.fillStyle = '#f8fafc'
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.roundRect(px, py, pw, ph, 8)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#1e293b'
    ctx.beginPath()
    ctx.roundRect(px, py, pw, 78, [8, 8, 0, 0])
    ctx.fill()

    ctx.fillStyle = '#38bdf8'
    ctx.font = 'bold 10px Consolas, monospace'
    ctx.fillText(role.toUpperCase(), px + 14, py + 22)

    if (repoBadge) {
      ctx.font = 'bold 10px Consolas, monospace'
      const badgeW = ctx.measureText(repoBadge).width + 14
      ctx.fillStyle = 'rgba(250, 204, 21, 0.16)'
      ctx.beginPath()
      ctx.roundRect(px + pw - badgeW - 12, py + 10, badgeW, 18, 5)
      ctx.fill()
      ctx.fillStyle = '#fde047'
      ctx.fillText(repoBadge, px + pw - badgeW - 5, py + 22)
    }

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 15px "Segoe UI", sans-serif'
    ctx.fillText(title.slice(0, 28), px + 14, py + 48)

    ctx.fillStyle = '#475569'
    ctx.font = '12px "Segoe UI", sans-serif'
    ctx.fillText(`Tech: ${tech}`, px + 14, py + 110)

    ctx.fillStyle = '#0284c7'
    ctx.beginPath()
    ctx.roundRect(px + 14, py + 135, 110, 30, 6)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 11px "Segoe UI", sans-serif'
    ctx.fillText('▶ Live Demo', px + 30, py + 154)

    ctx.fillStyle = '#f1f5f9'
    ctx.strokeStyle = '#cbd5e1'
    ctx.beginPath()
    ctx.roundRect(px + 135, py + 135, 95, 30, 6)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#334155'
    ctx.fillText('</> Code', px + 158, py + 154)
  })

  // 4. Taskbar at Bottom
  ctx.fillStyle = '#c0c0c0'
  ctx.fillRect(0, H - 42, W, 42)

  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, H - 42)
  ctx.lineTo(W, H - 42)
  ctx.stroke()

  const sbw = 88
  const sbh = 30
  ctx.fillStyle = '#c0c0c0'
  ctx.fillRect(6, H - 36, sbw, sbh)
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 2
  ctx.strokeRect(6, H - 36, sbw, sbh)

  ctx.fillStyle = '#000000'
  ctx.font = 'bold 13px Tahoma, sans-serif'
  ctx.fillText('🏁 Start', 18, H - 16)

  const tbw = 190
  ctx.fillStyle = '#dfdfdf'
  ctx.fillRect(102, H - 36, tbw, sbh)
  ctx.strokeStyle = '#808080'
  ctx.lineWidth = 1.5
  ctx.strokeRect(102, H - 36, tbw, sbh)
  ctx.fillStyle = '#000000'
  ctx.font = 'bold 12px Tahoma, sans-serif'
  ctx.fillText('📁 My Projects', 118, H - 16)

  if (presence?.monitorTag) {
    ctx.strokeStyle = '#808080'
    ctx.strokeRect(302, H - 36, 260, sbh)
    ctx.fillStyle = '#0f172a'
    ctx.font = '11px Consolas, monospace'
    ctx.fillText(presence.monitorTag.slice(0, 28), 314, H - 16)
  }

  const localTimeStr = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
  ctx.strokeStyle = '#808080'
  ctx.strokeRect(W - 120, H - 36, 114, sbh)
  ctx.fillStyle = '#000000'
  ctx.font = '12px Tahoma, sans-serif'
  ctx.fillText(`🔊  ${localTimeStr}`, W - 108, H - 16)

  // 5. Scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.025)'
  for (let y = 0; y < H; y += 2) {
    ctx.fillRect(0, y, W, 1)
  }
}

/**
 * High-DPI Monitor Texture Hook (1024x600 2x Retina Canvas)
 * Generates razor-sharp textures with anisotropic filtering and mipmaps.
 */
export function useMonitorTexture(type, activeProject = null, githubData = null, presence = null) {
  const canvasRef = useRef(null)
  const textureRef = useRef(null)
  const avatarImgRef = useRef(null)
  const githubRef = useRef(githubData)
  const presenceRef = useRef(presence)
  githubRef.current = githubData
  presenceRef.current = presence

  const { canvas, texture } = useMemo(() => {
    const cvs = document.createElement('canvas')
    cvs.width = 1024
    cvs.height = 600

    const tex = new THREE.CanvasTexture(cvs)
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.magFilter = THREE.LinearFilter
    tex.generateMipmaps = true
    tex.anisotropy = 16
    tex.colorSpace = THREE.SRGBColorSpace

    return { canvas: cvs, texture: tex }
  }, [])

  canvasRef.current = canvas
  textureRef.current = texture

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  useEffect(() => {
    if (type === 'profile' && !avatarImgRef.current) {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.src = IMAGES.avatar
      img.onload = () => {
        avatarImgRef.current = img
        if (canvasRef.current && textureRef.current) {
          const ctx = canvasRef.current.getContext('2d')
          drawProfileScreen(ctx, img, githubRef.current, presenceRef.current)
          textureRef.current.needsUpdate = true
        }
      }
      avatarImgRef.current = img
    }
  }, [type])

  const presenceId = presence?.id || ''

  useEffect(() => {
    if (!canvasRef.current) return
    const ctx = canvasRef.current.getContext('2d')
    if (type === 'profile') {
      drawProfileScreen(ctx, avatarImgRef.current, githubData, presence)
    } else {
      drawOSPreview(ctx, activeProject, githubData, presence)
    }
    if (textureRef.current) {
      textureRef.current.needsUpdate = true
    }
  }, [type, activeProject, githubData, presence, presenceId])

  return texture
}
