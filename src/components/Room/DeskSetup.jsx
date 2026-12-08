import { useRef, useMemo, useEffect, useState, memo, lazy, Suspense } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, ContactShadows, Html } from '@react-three/drei'
import * as THREE from 'three'
import { COLORS } from './colors'
import useStore from '../../store/useStore'
import { projects as defaultProjects, personalInfo } from '../../data/portfolio'
import { IMAGES } from '../../data/images'
import { texturePool } from './pools/TexturePool'

const PortfolioOSDesktop = lazy(() =>
  import('../PortfolioOS/PortfolioOS').then((m) => ({ default: m.PortfolioOSDesktop }))
)

const deskWoodMaps = texturePool.getFurnitureWoodMaps()

/**
 * High-DPI Monitor Texture Hook (1024x600 2x Retina Canvas)
 * Generates razor-sharp textures with anisotropic filtering and mipmaps.
 */
function useMonitorTexture(type, activeProject = null) {
  const canvasRef = useRef(null)
  const textureRef = useRef(null)
  const avatarImgRef = useRef(null)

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

  // Preload avatar image for profile screen
  useEffect(() => {
    if (type === 'profile' && !avatarImgRef.current) {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.src = IMAGES.avatar
      img.onload = () => {
        avatarImgRef.current = img
        if (canvasRef.current && textureRef.current) {
          const ctx = canvasRef.current.getContext('2d')
          drawProfileScreen(ctx, img)
          textureRef.current.needsUpdate = true
        }
      }
      avatarImgRef.current = img
    }
  }, [type])

  // Render texture when type or activeProject changes
  useEffect(() => {
    if (!canvasRef.current) return
    const ctx = canvasRef.current.getContext('2d')
    if (type === 'profile') {
      drawProfileScreen(ctx, avatarImgRef.current)
    } else {
      drawOSPreview(ctx, activeProject)
    }
    if (textureRef.current) {
      textureRef.current.needsUpdate = true
    }
  }, [type, activeProject])

  return texture
}

/**
 * Draw High-DPI Personal Branding & Developer Profile Screen (Screen 1 - Left Monitor)
 * 1024x600 Retina Canvas Texture with Avatar, Personal Details, Status, and Tech Stack
 */
function drawProfileScreen(ctx, avatarImg) {
  const W = 1024, H = 600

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

  // Status tag on top right
  ctx.fillStyle = '#22c55e'
  ctx.beginPath()
  ctx.arc(870, 23, 4.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#86efac'
  ctx.font = 'bold 12px Consolas, monospace'
  ctx.fillText('RIG DUAL // IPS ACTIVE', 884, 27)

  // 4. Left Card Container (Avatar & Meta Info)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)'
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.roundRect(32, 64, 305, 505, 14)
  ctx.fill()
  ctx.stroke()

  // Avatar Halo / Ring
  const ax = 184, ay = 175, ar = 78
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

  const drawChip = (label, x, y, bg = 'rgba(30, 41, 59, 0.95)', border = 'rgba(125, 211, 252, 0.35)', color = '#e0f2fe') => {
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
    chipX1 += drawChip(chip, chipX1, 328, 'rgba(14, 116, 144, 0.25)', 'rgba(56, 189, 248, 0.45)', '#7dd3fc')
  })

  let chipX2 = 380
  chipsRow2.forEach((chip) => {
    chipX2 += drawChip(chip, chipX2, 366, 'rgba(30, 41, 59, 0.85)', 'rgba(148, 163, 184, 0.25)', '#e2e8f0')
  })

  // Links & Social Footer Box
  ctx.fillStyle = 'rgba(10, 15, 30, 0.85)'
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.6)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.roundRect(380, 420, 585, 84, 8)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#64748b'
  ctx.font = 'bold 10px Consolas, monospace'
  ctx.fillText('CONNECT & VERIFICATION', 400, 442)

  const links = [
    { label: 'GitHub', val: 'github.com/YouAreMyHome' },
    { label: 'LinkedIn', val: 'in/youaremyhome' },
    { label: 'Website', val: 'letrongnghia.me' },
  ]
  links.forEach(({ label, val }, i) => {
    const lx = 400 + i * 190
    ctx.fillStyle = '#38bdf8'
    ctx.font = 'bold 11px Consolas, monospace'
    ctx.fillText(label, lx, 468)
    ctx.fillStyle = '#94a3b8'
    ctx.font = '11px "Segoe UI", sans-serif'
    ctx.fillText(val, lx, 488)
  })

  // Bottom Notice
  ctx.fillStyle = '#475569'
  ctx.font = '11px Consolas, monospace'
  ctx.fillText('Interactive Workstation // Click Right Screen to interact with PortfolioOS', 380, 545)

  // 6. Realistic Scanline Overlay
  ctx.fillStyle = 'rgba(0, 0, 0, 0.025)'
  for (let y = 0; y < H; y += 2) {
    ctx.fillRect(0, y, W, 1)
  }
}

/**
 * Draw Windows 95 Retro-Modern Desktop Preview (Screen 2 - Right Monitor when idle)
 * 1024x600 Retina Canvas Texture with Teal Wallpaper, Icons, Window, and Taskbar
 */
function drawOSPreview(ctx, project = null) {
  const W = 1024, H = 600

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

    // Selection highlight for "My Projects"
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
  const wx = 180, wy = 45, ww = 780, wh = 490

  // Window Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'
  ctx.fillRect(wx + 8, wy + 8, ww, wh)

  // Window Chassis
  ctx.fillStyle = '#c0c0c0'
  ctx.fillRect(wx, wy, ww, wh)

  // 3D Bevel border for classic window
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

  // Title Bar Gradient (Active Blue)
  const titleGrad = ctx.createLinearGradient(wx + 4, wy + 4, wx + ww - 8, wy + 4)
  titleGrad.addColorStop(0, '#000080')
  titleGrad.addColorStop(1, '#1084d0')
  ctx.fillStyle = titleGrad
  ctx.fillRect(wx + 4, wy + 4, ww - 8, 28)

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 13px "Segoe UI", Tahoma, sans-serif'
  ctx.fillText('📁  My Projects - Portfolio Showcase', wx + 12, wy + 23)

  // Title bar buttons (_, □, ✕)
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

  // Window Content Area
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(wx + 6, wy + 36, ww - 12, wh - 42)
  ctx.strokeStyle = '#808080'
  ctx.strokeRect(wx + 6, wy + 36, ww - 12, wh - 42)

  // Mock Project Cards inside window
  const projectsMock = [
    { title: project?.title || "The Dev's Pixel Room", tech: 'Three.js • R3F • Zustand', role: project?.role || '3D Interactive Portfolio' },
    { title: 'PortfolioOS Desktop', tech: 'React • Windows 95 UI', role: 'Virtual Desktop Experience' },
    { title: 'Arcade Mini-Games Hub', tech: 'Canvas 2D • Game Loop', role: 'Retro Console Collection' },
    { title: 'Admin CMS Management', tech: 'Supabase • CRUD API', role: 'Portfolio Control Center' },
  ]

  projectsMock.forEach(({ title, tech, role }, pi) => {
    const px = wx + 24 + (pi % 2) * 370
    const py = wy + 55 + Math.floor(pi / 2) * 205
    const pw = 350, ph = 185

    // Card background
    ctx.fillStyle = '#f8fafc'
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.roundRect(px, py, pw, ph, 8)
    ctx.fill()
    ctx.stroke()

    // Card Header Bar
    ctx.fillStyle = '#1e293b'
    ctx.beginPath()
    ctx.roundRect(px, py, pw, 78, [8, 8, 0, 0])
    ctx.fill()

    ctx.fillStyle = '#38bdf8'
    ctx.font = 'bold 10px Consolas, monospace'
    ctx.fillText(role.toUpperCase(), px + 14, py + 22)

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 15px "Segoe UI", sans-serif'
    ctx.fillText(title.slice(0, 28), px + 14, py + 48)

    // Card Body
    ctx.fillStyle = '#475569'
    ctx.font = '12px "Segoe UI", sans-serif'
    ctx.fillText(`Tech: ${tech}`, px + 14, py + 110)

    // Action button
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

  // 3D Bevel top border
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, H - 42)
  ctx.lineTo(W, H - 42)
  ctx.stroke()

  // Start Button
  const sbw = 88, sbh = 30
  ctx.fillStyle = '#c0c0c0'
  ctx.fillRect(6, H - 36, sbw, sbh)
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 2
  ctx.strokeRect(6, H - 36, sbw, sbh)

  ctx.fillStyle = '#000000'
  ctx.font = 'bold 13px Tahoma, sans-serif'
  ctx.fillText('🏁 Start', 18, H - 16)

  // Active Taskbar Tab: My Projects
  const tbw = 190
  ctx.fillStyle = '#dfdfdf'
  ctx.fillRect(102, H - 36, tbw, sbh)
  ctx.strokeStyle = '#808080'
  ctx.lineWidth = 1.5
  ctx.strokeRect(102, H - 36, tbw, sbh)
  ctx.fillStyle = '#000000'
  ctx.font = 'bold 12px Tahoma, sans-serif'
  ctx.fillText('📁 My Projects', 118, H - 16)

  // System Tray on Right
  ctx.strokeStyle = '#808080'
  ctx.strokeRect(W - 120, H - 36, 114, sbh)
  ctx.fillStyle = '#000000'
  ctx.font = '12px Tahoma, sans-serif'
  ctx.fillText('🔊  12:00 PM', W - 105, H - 16)

  // 5. Scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.025)'
  for (let y = 0; y < H; y += 2) {
    ctx.fillRect(0, y, W, 1)
  }
}

/**
 * Monitor Component - Micro-bezel 3D Display with High-DPI screen
 */
const Monitor = ({
  type,
  position,
  rotation,
  onClick,
  noStand = false,
  activeProject = null,
  isWorkstationActive = false,
  onExit = null,
}) => {
  const screenTexture = useMonitorTexture(type, activeProject)
  const glowColor = type === 'profile' ? '#38bdf8' : '#60a5fa'

  return (
    <group position={position} rotation={rotation} onClick={onClick}>
      {/* Monitor chassis - Ultra-slim micro-bezel 2mm */}
      <RoundedBox args={[0.686, 0.406, 0.02]} radius={0.005} smoothness={4} castShadow>
        <meshStandardMaterial color="#0c0d12" roughness={0.25} metalness={0.85} />
      </RoundedBox>

      {/* Screen panel with High-DPI texture */}
      <mesh position={[0, 0, 0.011]}>
        <planeGeometry args={[0.67, 0.39]} />
        <meshBasicMaterial map={screenTexture} toneMapped={false} />
      </mesh>

      {/* Screen emissive bloom layer */}
      <mesh position={[0, 0, 0.012]}>
        <planeGeometry args={[0.67, 0.39]} />
        <meshStandardMaterial
          transparent
          opacity={0.12}
          emissive={glowColor}
          emissiveIntensity={0.06}
          toneMapped={false}
          depthWrite={false}
        />
      </mesh>

      {/* Glass reflection layer */}
      <mesh position={[0, 0, 0.013]}>
        <planeGeometry args={[0.67, 0.39]} />
        <meshStandardMaterial
          transparent
          opacity={0.06}
          roughness={0.1}
          metalness={0.1}
          color="#ffffff"
          depthWrite={false}
        />
      </mesh>

      {/* ── MÀN HÌNH TƯƠNG TÁC THỜI GIAN THỰC (PORTFOLIO OS TRÊN MẶT MÀN HÌNH 3D) ── */}
      {isWorkstationActive && type === 'os' && (
        <Html
          transform
          position={[0, 0, 0.014]}
          distanceFactor={0.335}
          style={{
            width: '800px',
            height: '465px',
            userSelect: 'none',
          }}
        >
          <div
            style={{
              width: '800px',
              height: '465px',
              position: 'relative',
              overflow: 'hidden',
              borderRadius: '2px',
            }}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerMove={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            <Suspense fallback={null}>
              <PortfolioOSDesktop onExit={onExit} />
            </Suspense>
          </div>
        </Html>
      )}

      {/* Power LED Indicator */}
      <mesh position={[0.31, -0.19, 0.012]}>
        <circleGeometry args={[0.0035, 16]} />
        <meshBasicMaterial color={type === 'profile' ? '#38bdf8' : '#4ade80'} toneMapped={false} />
      </mesh>

      {/* Monitor stand — ẩn khi arm-mounted */}
      {!noStand && (
        <group position={[0, -0.27, -0.02]}>
          <mesh castShadow>
            <boxGeometry args={[0.05, 0.12, 0.03]} />
            <meshStandardMaterial color="#0a0a0a" roughness={0.3} metalness={0.7} />
          </mesh>
          <mesh position={[0, -0.07, 0.04]} rotation={[-0.1, 0, 0]} castShadow>
            <boxGeometry args={[0.18, 0.008, 0.12]} />
            <meshStandardMaterial color="#0a0a0a" roughness={0.3} metalness={0.7} />
          </mesh>
        </group>
      )}
    </group>
  )
}


// ── Flyweight Assets cho Keyboard (Tránh tạo 52 geometries & materials lặp lại) ──
const sharedKeyGeo = new THREE.BoxGeometry(0.024, 0.012, 0.022)
const sharedSpacebarGeo = new THREE.BoxGeometry(0.16, 0.012, 0.022)
const keyMatRow0 = new THREE.MeshStandardMaterial({ color: '#374151', roughness: 0.6 })
const keyMatEven = new THREE.MeshStandardMaterial({ color: '#1e2a3a', roughness: 0.6 })
const keyMatOdd = new THREE.MeshStandardMaterial({ color: '#263244', roughness: 0.6 })
const spacebarMat = new THREE.MeshStandardMaterial({ color: '#1e2a3a', roughness: 0.6 })

// ── Flyweight Assets cho Chân bàn Hairpin ──
const hairpinLegGeo = new THREE.CylinderGeometry(0.009, 0.007, 0.74, 8)
const hairpinCrossGeo = new THREE.BoxGeometry(0.007, 0.007, 0.062)
const hairpinMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.88, roughness: 0.14 })

const DESK_LED_HEX = {
  indigo: '#818cf8',
  cyan: '#22d3ee',
  amber: '#f59e0b',
  rose: '#fb7185',
  emerald: '#34d399',
}

// Module-level zero-allocation scratch objects & Flyweight assets
const _steamDummy = new THREE.Object3D()
const STEAM_COUNT = 12
const steamPuffGeo = new THREE.SphereGeometry(0.0085, 8, 8)
const steamPuffMat = new THREE.MeshBasicMaterial({
  color: '#f8fafc',
  transparent: true,
  opacity: 0.28,
  depthWrite: false,
})
const fanBladeGeo = new THREE.BoxGeometry(0.003, 0.068, 0.014)
const fanHubGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.01, 10)
const fanRingGeo = new THREE.TorusGeometry(0.044, 0.0035, 6, 20)
const fanBladeMat = new THREE.MeshStandardMaterial({
  color: '#1e293b',
  roughness: 0.4,
  metalness: 0.3,
})

function CoffeeSteamInstanced() {
  const meshRef = useRef()

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const t = clock.elapsedTime
    for (let i = 0; i < STEAM_COUNT; i++) {
      const p = (t * 0.36 + i / STEAM_COUNT) % 1
      const rise = p * 0.145
      const curlX = Math.sin(p * 5.2 + i * 1.3) * 0.014
      const curlZ = Math.cos(p * 4.4 + i * 0.9) * 0.012
      const scale = Math.sin(p * Math.PI) * (0.55 + p * 0.78)
      _steamDummy.position.set(curlX, rise, curlZ)
      _steamDummy.scale.setScalar(Math.max(0.001, scale))
      _steamDummy.updateMatrix()
      meshRef.current.setMatrixAt(i, _steamDummy.matrix)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={meshRef}
      args={[steamPuffGeo, steamPuffMat, STEAM_COUNT]}
      position={[0, 0.09, 0]}
      frustumCulled={false}
    />
  )
}

function PCRigCoolingFans({ ledHex }) {
  const fan0Ref = useRef()
  const fan1Ref = useRef()
  const fan2Ref = useRef()
  const hddMatRef = useRef()

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    const rotStep = dt * 7.2
    if (fan0Ref.current) fan0Ref.current.rotation.x += rotStep
    if (fan1Ref.current) fan1Ref.current.rotation.x += rotStep * 0.94
    if (fan2Ref.current) fan2Ref.current.rotation.x += rotStep * 1.06
    if (hddMatRef.current) {
      const t = clock.elapsedTime
      const blink = Math.sin(t * 9.5) * Math.sin(t * 3.7) > 0.32
      hddMatRef.current.opacity = blink ? 0.95 : 0.12
    }
  })

  const fanRefs = [fan0Ref, fan1Ref, fan2Ref]
  const fanY = [0.14, 0.26, 0.38]

  return (
    <>
      {/* 3 Illuminated Internal PC Fans visible behind glass panel */}
      {fanY.map((fy, idx) => (
        <group key={idx} position={[-0.105, fy, 0.13]} rotation={[0, Math.PI / 2, 0]}>
          <mesh geometry={fanRingGeo}>
            <meshBasicMaterial color={ledHex} transparent opacity={0.78} toneMapped={false} />
          </mesh>
          <group ref={fanRefs[idx]} rotation={[0, 0, Math.PI / 2]}>
            <mesh geometry={fanHubGeo} material={fanBladeMat} />
            {[0, Math.PI / 3, (Math.PI * 2) / 3].map((ang, bIdx) => (
              <mesh key={bIdx} rotation={[ang, 0, 0]} geometry={fanBladeGeo} material={fanBladeMat} />
            ))}
          </group>
        </group>
      ))}

      {/* Internal GPU Accent Glow Bar */}
      <mesh position={[-0.085, 0.22, -0.04]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.17, 0.011]} />
        <meshBasicMaterial color={ledHex} transparent opacity={0.85} toneMapped={false} />
      </mesh>

      {/* Subtle Front Top HDD Activity LED */}
      <mesh position={[0.119, 0.43, 0.15]}>
        <circleGeometry args={[0.0045, 8]} />
        <meshBasicMaterial
          ref={hddMatRef}
          color="#38bdf8"
          transparent
          opacity={0.2}
          toneMapped={false}
        />
      </mesh>
    </>
  )
}

function SpeakerWooferPulse({ isPlaying, leftRef, rightRef }) {
  useFrame(({ clock }) => {
    if (!isPlaying) {
      if (leftRef.current && leftRef.current.scale.x !== 1) {
        leftRef.current.scale.setScalar(1)
      }
      if (rightRef.current && rightRef.current.scale.x !== 1) {
        rightRef.current.scale.setScalar(1)
      }
      return
    }
    const pulse = 1 + Math.abs(Math.sin(clock.elapsedTime * 7.2)) * 0.085
    if (leftRef.current) leftRef.current.scale.setScalar(pulse)
    if (rightRef.current) rightRef.current.scale.setScalar(pulse)
  })
  return null
}

function DeskSetup({ onProjectClick }) {
  const deskLampOn = useStore((state) => state.deskLampOn)
  const toggleDeskLamp = useStore((state) => state.toggleDeskLamp)
  const activePanel = useStore((state) => state.activePanel)
  const closePanel = useStore((state) => state.closePanel)
  const activeProjectIndex = useStore((state) => state.activeProjectIndex)
  const deskLedTheme = useStore((state) => state.deskLedTheme)
  const goldenRigOn = useStore((state) => state.goldenRigOn)
  const isRecordPlaying = useStore((state) => state.isRecordPlaying)
  const leftWooferRef = useRef()
  const rightWooferRef = useRef()
  const ledHex = goldenRigOn ? '#fbbf24' : DESK_LED_HEX[deskLedTheme] || DESK_LED_HEX.indigo
  const [projectList, setProjectList] = useState(defaultProjects)

  useEffect(() => {
    let isMounted = true
    import('../../services/dataService')
      .then(({ default: ds }) => ds.getProjects())
      .then((data) => {
        if (isMounted && data && data.length > 0) {
          setProjectList(data)
        }
      })
      .catch(() => { })
    return () => {
      isMounted = false
    }
  }, [])

  const currentProject =
    activePanel === 'projects' && projectList.length > 0
      ? projectList[activeProjectIndex % projectList.length]
      : null

  const DESK_H = 0.76   // Y-center của mặt bàn (dày 0.05 → top tại +0.025)
  const LEG_H = 0.74

  return (
    <group position={[-2.8, 0, -2.5]} rotation={[0, Math.PI / 4, 0]}>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          PC TOWER — sÃ n nhÃ  bÃªn pháº£i bÃ n
          Chiá»u cao 0.54, Ä‘áº·t ngay cáº¡nh chÃ¢n bÃ n pháº£i
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <group position={[1.08, 0, 0.08]}>
        {/* Thân case ATX */}
        <RoundedBox args={[0.23, 0.52, 0.48]} radius={0.014} smoothness={4} castShadow position={[0, 0.26, 0]}>
          <meshStandardMaterial color="#0c0c12" metalness={0.5} roughness={0.3} />
        </RoundedBox>

        {/* Tempered glass side panel (mặt nhìn từ camera) */}
        <mesh position={[-0.117, 0.26, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.44, 0.46]} />
          <meshStandardMaterial color="#06060e" transparent opacity={0.5} roughness={0.08} metalness={0.2} depthWrite={false} />
        </mesh>

        {/* Front mesh panel */}
        <mesh position={[0.117, 0.26, 0]}>
          <boxGeometry args={[0.003, 0.48, 0.44]} />
          <meshStandardMaterial color="#12121a" roughness={0.88} />
        </mesh>

        {/* RGB front strip */}
        <mesh position={[0.119, 0.07, 0]}>
          <planeGeometry args={[0.42, 0.016]} />
          <meshBasicMaterial color={ledHex} transparent opacity={0.92} toneMapped={false} />
        </mesh>

        {/* Ventilation slots top */}
        {[-0.14, -0.05, 0.04, 0.13].map((z, i) => (
          <mesh key={i} position={[0, 0.525, z]}>
            <boxGeometry args={[0.18, 0.003, 0.014]} />
            <meshStandardMaterial color="#1a1a22" />
          </mesh>
        ))}

        {/* Power button + LED ring */}
        <mesh position={[0.119, 0.46, 0.15]}>
          <circleGeometry args={[0.011, 12]} />
          <meshBasicMaterial color="#e2e8f0" />
        </mesh>
        <mesh position={[0.119, 0.46, 0.15]}>
          <ringGeometry args={[0.013, 0.016, 12]} />
          <meshBasicMaterial color={ledHex} transparent opacity={0.78} toneMapped={false} />
        </mesh>

        {/* Logo khắc trên kính */}
        <mesh position={[-0.118, 0.28, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[0.038, 0.038]} />
          <meshBasicMaterial color={ledHex} transparent opacity={0.65} toneMapped={false} />
        </mesh>

        {/* Spinning RGB Cooling Fans & Activity LED */}
        <PCRigCoolingFans ledHex={ledHex} />

        {/* Rubber feet */}
        {[[-0.09, -0.13], [0.09, -0.13], [-0.09, 0.13], [0.09, 0.13]].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.007, z]}>
            <cylinderGeometry args={[0.011, 0.013, 0.013, 8]} />
            <meshStandardMaterial color="#0a0a0e" />
          </mesh>
        ))}

        {/* Golden Architect Core Emblem (Act II Reward) */}
        {goldenRigOn && (
          <group position={[0, 0.565, 0]}>
            <mesh position={[0, -0.02, 0]}>
              <cylinderGeometry args={[0.036, 0.042, 0.012, 12]} />
              <meshStandardMaterial color="#d4af37" metalness={0.88} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.012, 0]} rotation={[0.4, 0.8, 0]}>
              <octahedronGeometry args={[0.024, 0]} />
              <meshStandardMaterial
                color="#fbbf24"
                emissive="#f59e0b"
                emissiveIntensity={1.25}
                metalness={0.9}
                roughness={0.18}
                toneMapped={false}
              />
            </mesh>
          </group>
        )}
      </group>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          Máº¶T BÃ€N + Äá»’ Váº¬T
          Má»i thá»© bÃªn trong tá»± nÃ¢ng theo DESK_H
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <group position={[0, DESK_H, 0]}>

        {/* Mặt bàn dark walnut */}
        <RoundedBox args={[2.3, 0.05, 1.1]} radius={0.013} smoothness={4} castShadow receiveShadow>
          <meshStandardMaterial
            color="#1c1008"
            map={deskWoodMaps?.map || null}
            bumpMap={deskWoodMaps?.bumpMap || null}
            bumpScale={0.006}
            roughness={0.58}
          />
        </RoundedBox>
        {/* Grain highlight */}
        <mesh position={[0, 0.026, 0]}>
          <boxGeometry args={[2.28, 0.001, 1.08]} />
          <meshStandardMaterial color="#2a180c" roughness={0.72} />
        </mesh>

        {/* Micro Contact Shadows trên mặt bàn (Bóng tiếp xúc mềm cho màn hình, bàn phím, cốc cà phê) */}
        <ContactShadows
          position={[0, 0.027, 0]}
          scale={[2.2, 1.05]}
          opacity={0.38}
          blur={1.8}
          far={0.35}
          resolution={256}
          frames={1}
        />
        {/* Cạnh trước accent strip */}
        <mesh position={[0, -0.003, 0.548]}>
          <boxGeometry args={[2.27, 0.044, 0.005]} />
          <meshStandardMaterial
            color={goldenRigOn ? '#d4af37' : '#0f0804'}
            metalness={goldenRigOn ? 0.85 : 0.1}
            roughness={goldenRigOn ? 0.25 : 0.35}
          />
        </mesh>
        {/* Rear under-desk RGB LED strip */}
        <mesh position={[0, -0.015, -0.53]}>
          <boxGeometry args={[2.16, 0.014, 0.01]} />
          <meshBasicMaterial color={ledHex} toneMapped={false} />
        </mesh>
        {/* Cable channel sau */}
        <mesh position={[0.1, 0.008, -0.505]}>
          <boxGeometry args={[1.5, 0.024, 0.036]} />
          <meshStandardMaterial color="#080808" roughness={0.96} />
        </mesh>

        {/* Desk mat lớn */}
        <mesh position={[-0.02, 0.027, 0.19]} receiveShadow>
          <boxGeometry args={[1.55, 0.005, 0.66]} />
          <meshStandardMaterial color="#141418" roughness={0.95} />
        </mesh>
        {/* Logo nhá» gÃ³c mat */}
        <mesh position={[0.66, 0.0295, 0.42]}>
          <planeGeometry args={[0.05, 0.011]} />
          <meshBasicMaterial color="#6366f1" transparent opacity={0.6} />
        </mesh>

        {/* ── MONITOR ARM (VESA dual) ──────────────── */}
        <group position={[0.06, 0.027, -0.43]}>
          {/* Clamp bÃ n */}
          <mesh position={[0, 0.02, 0]}>
            <boxGeometry args={[0.052, 0.04, 0.052]} />
            <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.3} />
          </mesh>
          {/* Trụ đứng */}
          <mesh position={[0, 0.31, 0]} castShadow>
            <cylinderGeometry args={[0.013, 0.015, 0.62, 12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.18} />
          </mesh>
          {/* Khớp đỉnh */}
          <mesh position={[0, 0.6, 0]}>
            <sphereGeometry args={[0.019, 10, 10]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.2} />
          </mesh>
          {/* Cánh tay trái */}
          <group position={[-0.24, 0.59, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.008, 0.008, 0.48, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
            </mesh>
            {/* Drop-down VESA trái */}
            <mesh position={[-0.16, -0.07, 0.06]}>
              <cylinderGeometry args={[0.006, 0.006, 0.14, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
          {/* Cánh tay phải */}
          <group position={[0.24, 0.59, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.008, 0.008, 0.48, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0.16, -0.07, 0.06]}>
              <cylinderGeometry args={[0.006, 0.006, 0.14, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
            </mesh>
          </group>
        </group>

        {/* ── MONITORS (arm-mounted, không stand) ── */}
        <Monitor
          type="code"
          position={[-0.44, 0.44, -0.27]}
          rotation={[0, 0.13, 0]}
          onClick={onProjectClick}
          noStand
        />
        <Monitor
          type="design"
          position={[0.50, 0.44, -0.27]}
          rotation={[0, -0.13, 0]}
          noStand
          activeProject={currentProject}
          isWorkstationActive={activePanel === 'projects'}
          onExit={closePanel}
        />

        {/* ── KEYBOARD (mechanical, per-key RGB) ── */}
        <group position={[0, 0.036, 0.25]}>
          <RoundedBox args={[0.46, 0.022, 0.165]} radius={0.012} smoothness={4} castShadow>
            <meshStandardMaterial color="#0f172a" metalness={0.1} roughness={0.72} />
          </RoundedBox>
          {[
            { z: -0.055, count: 13 },
            { z: -0.022, count: 14 },
            { z: 0.011, count: 13 },
            { z: 0.044, count: 12 },
          ].flatMap(({ z, count }, ri) => {
            const mat = ri === 0 ? keyMatRow0 : ri % 2 === 0 ? keyMatEven : keyMatOdd
            return Array.from({ length: count }, (_, ki) => (
              <mesh
                key={`r${ri}k${ki}`}
                position={[-0.188 + ki * 0.03, 0.02, z]}
                geometry={sharedKeyGeo}
                material={mat}
              />
            ))
          })}
          {/* Spacebar */}
          <mesh position={[0, 0.02, 0.064]} geometry={sharedSpacebarGeo} material={spacebarMat} />
        </group>

        {/* ── MOUSE (ergonomic) ── */}
        <group position={[0.36, 0.04, 0.25]}>
          <RoundedBox args={[0.062, 0.03, 0.105]} radius={0.018} smoothness={6} castShadow>
            <meshStandardMaterial color="#0c0c12" roughness={0.35} metalness={0.2} />
          </RoundedBox>
          {/* Nút trái */}
          <mesh position={[-0.015, 0.016, -0.022]}>
            <boxGeometry args={[0.025, 0.004, 0.052]} />
            <meshStandardMaterial color="#1a1a1e" />
          </mesh>
          {/* Nút phải */}
          <mesh position={[0.015, 0.016, -0.022]}>
            <boxGeometry args={[0.025, 0.004, 0.052]} />
            <meshStandardMaterial color="#181820" />
          </mesh>
          {/* Scroll wheel */}
          <mesh position={[0, 0.018, -0.014]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.02, 10]} />
            <meshStandardMaterial color="#2d2d35" />
          </mesh>
          {/* RGB underglow */}
          <mesh position={[0, -0.012, 0.026]}>
            <boxGeometry args={[0.059, 0.002, 0.072]} />
            <meshBasicMaterial color="#6366f1" transparent opacity={0.5} />
          </mesh>
        </group>

        {/* ── LOA TRÃI (Studio monitor, hÆ°á»›ng ra phÃ­a trÆ°á»›c) ── */}
        <group position={[-0.88, 0.125, -0.18]}>
          <RoundedBox args={[0.088, 0.2, 0.12]} radius={0.01} castShadow>
            <meshStandardMaterial color="#0a0a0c" roughness={0.62} metalness={0.1} />
          </RoundedBox>
          {/* Front face tweeter */}
          <mesh position={[0, 0.064, 0.061]}>
            <circleGeometry args={[0.014, 16]} />
            <meshStandardMaterial color="#1a1a1e" />
          </mesh>
          <mesh position={[0, 0.064, 0.062]}>
            <circleGeometry args={[0.006, 12]} />
            <meshStandardMaterial color="#0d0d10" />
          </mesh>
          {/* Woofer surround */}
          <mesh position={[0, -0.026, 0.061]}>
            <ringGeometry args={[0.022, 0.034, 22]} />
            <meshStandardMaterial color="#1a1a1e" />
          </mesh>
          <mesh ref={leftWooferRef} position={[0, -0.026, 0.062]}>
            <circleGeometry args={[0.022, 22]} />
            <meshStandardMaterial color="#1e1e24" />
          </mesh>
          {/* Badge vÃ ng */}
          <mesh position={[0, 0.088, 0.062]}>
            <boxGeometry args={[0.038, 0.007, 0.001]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.4} />
          </mesh>
          {/* Power LED */}
          <mesh position={[0.027, 0.088, 0.062]}>
            <circleGeometry args={[0.003, 8]} />
            <meshBasicMaterial color="#22c55e" />
          </mesh>
        </group>

        {/* ── LOA PHẢI ── */}
        <group position={[0.68, 0.125, -0.18]}>
          <RoundedBox args={[0.088, 0.2, 0.12]} radius={0.01} castShadow>
            <meshStandardMaterial color="#0a0a0c" roughness={0.62} metalness={0.1} />
          </RoundedBox>
          <mesh position={[0, 0.064, 0.061]}>
            <circleGeometry args={[0.014, 16]} />
            <meshStandardMaterial color="#1a1a1e" />
          </mesh>
          <mesh position={[0, 0.064, 0.062]}>
            <circleGeometry args={[0.006, 12]} />
            <meshStandardMaterial color="#0d0d10" />
          </mesh>
          <mesh position={[0, -0.026, 0.061]}>
            <ringGeometry args={[0.022, 0.034, 22]} />
            <meshStandardMaterial color="#1a1a1e" />
          </mesh>
          <mesh ref={rightWooferRef} position={[0, -0.026, 0.062]}>
            <circleGeometry args={[0.022, 22]} />
            <meshStandardMaterial color="#1e1e24" />
          </mesh>
          <SpeakerWooferPulse isPlaying={isRecordPlaying} leftRef={leftWooferRef} rightRef={rightWooferRef} />
          <mesh position={[0, 0.088, 0.062]}>
            <boxGeometry args={[0.038, 0.007, 0.001]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.4} />
          </mesh>
        </group>

        {/* ── ÄÃˆN BÃ€N LED BAR ── */}
        <group position={[-0.08, 0.025, -0.40]}>
          {/* Äáº¿ trÃ²n */}
          <mesh position={[0, 0.012, 0]}>
            <cylinderGeometry args={[0.036, 0.043, 0.022, 14]} />
            <meshStandardMaterial color="#0f172a" metalness={0.76} roughness={0.28} />
          </mesh>
          {/* Cột đứng */}
          <mesh position={[0, 0.245, 0]} castShadow>
            <cylinderGeometry args={[0.009, 0.011, 0.46, 10]} />
            <meshStandardMaterial color="#1e293b" metalness={0.82} roughness={0.2} />
          </mesh>
          {/* Khớp trên */}
          <mesh position={[0, 0.465, 0]}>
            <sphereGeometry args={[0.014, 8, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.22} />
          </mesh>
          {/* Arm ngắn chếch ra phía trước */}
          <group position={[0.08, 0.465, 0.04]} rotation={[-0.3, 0, 0]}>
            <mesh position={[0, 0, 0.085]}>
              <cylinderGeometry args={[0.007, 0.007, 0.18, 8]} />
              <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} />
            </mesh>
            {/* LED bar - Nhấp chuột để bật/tắt đèn bàn làm việc */}
            <group
              position={[0, 0, 0.19]}
              rotation={[0.5, 0, 0]}
              onClick={(e) => {
                e.stopPropagation()
                toggleDeskLamp()
              }}
              style={{ cursor: 'pointer' }}
            >
              <RoundedBox args={[0.28, 0.02, 0.03]} radius={0.006} castShadow>
                <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.2} />
              </RoundedBox>
              {/* Dải LED ấm */}
              <mesh position={[0, -0.011, 0]}>
                <boxGeometry args={[0.26, 0.003, 0.026]} />
                <meshBasicMaterial color={deskLampOn ? "#fff8e1" : "#334155"} />
              </mesh>
            </group>
          </group>
        </group>

        {/* ── LY CÀ PHÊ ── */}
        <group position={[0.82, 0.024, 0.34]}>
          {/* ÄÄ©a lÃ³t */}
          <mesh position={[0, 0.007, 0]} castShadow>
            <cylinderGeometry args={[0.038, 0.042, 0.012, 18]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.22} />
          </mesh>
          {/* Thân ly */}
          <mesh position={[0, 0.054, 0]} castShadow>
            <cylinderGeometry args={[0.019, 0.016, 0.062, 16]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.22} />
          </mesh>
          {/* CÃ  phÃª */}
          <mesh position={[0, 0.083, 0]}>
            <cylinderGeometry args={[0.017, 0.017, 0.003, 14]} />
            <meshStandardMaterial color="#1a0800" roughness={0.78} />
          </mesh>
          {/* Quai */}
          <mesh position={[0.028, 0.054, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.011, 0.003, 6, 14, Math.PI]} />
            <meshStandardMaterial color="#e8edf2" roughness={0.28} />
          </mesh>
          {/* Animated Instanced Coffee Steam */}
          <CoffeeSteamInstanced />
        </group>

        {/* ── LAPTOP (đóng, trên laptop stand nhôm) ── */}
        <group position={[-0.87, 0.025, 0.1]}>
          {/* Stand bar trước */}
          <mesh position={[0, 0.022, 0.038]} rotation={[-0.2, 0, 0]} castShadow>
            <boxGeometry args={[0.21, 0.007, 0.055]} />
            <meshStandardMaterial color="#2d3748" metalness={0.74} roughness={0.2} />
          </mesh>
          {/* Stand bar sau */}
          <mesh position={[0, 0.022, -0.04]} rotation={[0.42, 0, 0]} castShadow>
            <boxGeometry args={[0.21, 0.007, 0.065]} />
            <meshStandardMaterial color="#2d3748" metalness={0.74} roughness={0.2} />
          </mesh>
          {/* Laptop body */}
          <group position={[0, 0.048, -0.016]} rotation={[-0.07, 0, 0]}>
            <RoundedBox args={[0.23, 0.012, 0.165]} radius={0.009} smoothness={4} castShadow>
              <meshStandardMaterial color="#8fa3b8" metalness={0.82} roughness={0.1} />
            </RoundedBox>
            {/* Apple-style logo */}
            <mesh position={[0, 0.007, -0.008]}>
              <circleGeometry args={[0.013, 14]} />
              <meshStandardMaterial color="#6b8299" metalness={0.9} roughness={0.04} />
            </mesh>
          </group>
        </group>

      </group>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
          CHÃ‚N BÃ€N — Hairpin legs (2 thanh má»—i chÃ¢n)
          â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {[[-1.02, -0.42], [-1.02, 0.42], [1.02, -0.42], [1.02, 0.42]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, LEG_H / 2, 0.026]} rotation={[0.05, 0, 0]} castShadow geometry={hairpinLegGeo} material={hairpinMat} />
          <mesh position={[0, LEG_H / 2, -0.026]} rotation={[-0.05, 0, 0]} castShadow geometry={hairpinLegGeo} material={hairpinMat} />
          {/* Thanh ngang nối đáy */}
          <mesh position={[0, 0.02, 0]} geometry={hairpinCrossGeo} material={hairpinMat} />
        </group>
      ))}

    </group>
  )
}

export default memo(DeskSetup)
