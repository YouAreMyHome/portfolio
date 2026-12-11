import * as THREE from 'three'

/**
 * Procedural scenery generator & static sky/weather geometries/materials for Window.jsx
 */
function createSceneryTexture(preset) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 680
  const ctx = canvas.getContext('2d')
  const W = 512
  const H = 680

  if (preset === 'morning') {
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.65)
    sky.addColorStop(0, '#38bdf8')
    sky.addColorStop(0.5, '#7dd3fc')
    sky.addColorStop(1, '#e0f2fe')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)

    const sunGrad = ctx.createRadialGradient(370, 140, 10, 370, 140, 120)
    sunGrad.addColorStop(0, '#ffffff')
    sunGrad.addColorStop(0.2, '#fef08a')
    sunGrad.addColorStop(0.5, 'rgba(254, 240, 138, 0.4)')
    sunGrad.addColorStop(1, 'rgba(254, 240, 138, 0)')
    ctx.fillStyle = sunGrad
    ctx.beginPath()
    ctx.arc(370, 140, 120, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#fffbeb'
    ctx.beginPath()
    ctx.arc(370, 140, 32, 0, Math.PI * 2)
    ctx.fill()

    const drawCloud = (cx, cy, scale) => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
      ctx.beginPath()
      ctx.arc(cx, cy, 28 * scale, 0, Math.PI * 2)
      ctx.arc(cx + 26 * scale, cy - 8 * scale, 22 * scale, 0, Math.PI * 2)
      ctx.arc(cx - 24 * scale, cy - 4 * scale, 20 * scale, 0, Math.PI * 2)
      ctx.arc(cx + 46 * scale, cy + 4 * scale, 18 * scale, 0, Math.PI * 2)
      ctx.fill()
    }
    drawCloud(130, 160, 1.1)
    drawCloud(240, 110, 0.8)

    ctx.fillStyle = '#93c5fd'
    ctx.beginPath()
    ctx.moveTo(0, 420)
    ctx.lineTo(80, 340)
    ctx.lineTo(180, 390)
    ctx.lineTo(310, 310)
    ctx.lineTo(440, 370)
    ctx.lineTo(512, 330)
    ctx.lineTo(512, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#4ade80'
    ctx.beginPath()
    ctx.moveTo(0, 440)
    ctx.bezierCurveTo(120, 380, 240, 460, 380, 400)
    ctx.bezierCurveTo(450, 370, 490, 380, 512, 395)
    ctx.lineTo(512, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#16a34a'
    ctx.beginPath()
    ctx.moveTo(0, 490)
    ctx.bezierCurveTo(140, 450, 280, 510, 420, 460)
    ctx.bezierCurveTo(470, 440, 500, 450, 512, 465)
    ctx.lineTo(512, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#15803d'
    const treePoints = [60, 110, 170, 310, 360, 430, 470]
    treePoints.forEach((tx) => {
      const ty = 470 + Math.sin(tx * 0.05) * 15
      ctx.beginPath()
      ctx.moveTo(tx, ty - 26)
      ctx.lineTo(tx - 10, ty)
      ctx.lineTo(tx + 10, ty)
      ctx.closePath()
      ctx.fill()
    })
  } else if (preset === 'sunset') {
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.7)
    sky.addColorStop(0, '#581c87')
    sky.addColorStop(0.35, '#c026d3')
    sky.addColorStop(0.7, '#ea580c')
    sky.addColorStop(1, '#fef08a')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)

    const sunGrad = ctx.createRadialGradient(200, 320, 10, 200, 320, 140)
    sunGrad.addColorStop(0, '#fffbeb')
    sunGrad.addColorStop(0.3, '#fb923c')
    sunGrad.addColorStop(0.7, 'rgba(251, 146, 60, 0.4)')
    sunGrad.addColorStop(1, 'rgba(251, 146, 60, 0)')
    ctx.fillStyle = sunGrad
    ctx.beginPath()
    ctx.arc(200, 320, 140, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#fef08a'
    ctx.beginPath()
    ctx.arc(200, 320, 40, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#6b21a8'
    ctx.beginPath()
    ctx.moveTo(0, 410)
    ctx.lineTo(110, 330)
    ctx.lineTo(240, 400)
    ctx.lineTo(390, 320)
    ctx.lineTo(512, 380)
    ctx.lineTo(512, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#3b0764'
    ctx.beginPath()
    ctx.moveTo(0, 470)
    ctx.bezierCurveTo(160, 420, 320, 500, 512, 440)
    ctx.lineTo(512, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    ctx.fill()
  } else if (preset === 'rainy') {
    const sky = ctx.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, '#334155')
    sky.addColorStop(0.6, '#475569')
    sky.addColorStop(1, '#64748b')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)

    ctx.fillStyle = 'rgba(30, 41, 59, 0.65)'
    ctx.beginPath()
    ctx.arc(150, 120, 80, 0, Math.PI * 2)
    ctx.arc(260, 100, 95, 0, Math.PI * 2)
    ctx.arc(380, 120, 85, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#334155'
    ctx.beginPath()
    ctx.moveTo(0, 440)
    ctx.bezierCurveTo(150, 390, 320, 450, 512, 410)
    ctx.lineTo(512, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#1e293b'
    ctx.beginPath()
    ctx.moveTo(0, 500)
    ctx.bezierCurveTo(180, 460, 340, 530, 512, 480)
    ctx.lineTo(512, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    ctx.fill()

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)'
    ctx.lineWidth = 2
    for (let r = 0; r < 35; r++) {
      const rx = (r * 37) % W
      const ry = ((r * 47) % (H - 120)) + 50
      ctx.beginPath()
      ctx.moveTo(rx, ry)
      ctx.lineTo(rx - 8, ry + 36)
      ctx.stroke()
    }
  } else if (preset === 'aurora') {
    const sky = ctx.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, '#09071a')
    sky.addColorStop(0.55, '#1e1b4b')
    sky.addColorStop(1, '#312e81')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)

    const ribbon1 = ctx.createLinearGradient(0, 90, W, 280)
    ribbon1.addColorStop(0, 'rgba(52, 211, 153, 0.05)')
    ribbon1.addColorStop(0.35, 'rgba(56, 189, 248, 0.55)')
    ribbon1.addColorStop(0.7, 'rgba(192, 132, 252, 0.55)')
    ribbon1.addColorStop(1, 'rgba(52, 211, 153, 0.05)')
    ctx.fillStyle = ribbon1
    ctx.beginPath()
    ctx.moveTo(0, 170)
    ctx.bezierCurveTo(140, 80, 320, 260, W, 130)
    ctx.lineTo(W, 250)
    ctx.bezierCurveTo(320, 350, 140, 190, 0, 260)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#e0f2fe'
    for (let s = 0; s < 22; s++) {
      ctx.beginPath()
      ctx.arc((s * 73 + 29) % W, (s * 41 + 25) % 340, (s % 3) * 0.7 + 1.1, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.moveTo(0, 480)
    ctx.lineTo(140, 390)
    ctx.lineTo(290, 450)
    ctx.lineTo(420, 380)
    ctx.lineTo(W, 440)
    ctx.lineTo(W, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    ctx.fill()
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, '#030712')
    sky.addColorStop(0.5, '#0f172a')
    sky.addColorStop(1, '#1e1b4b')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)

    const moonGrad = ctx.createRadialGradient(380, 140, 10, 380, 140, 80)
    moonGrad.addColorStop(0, 'rgba(254, 249, 195, 0.35)')
    moonGrad.addColorStop(1, 'rgba(254, 249, 195, 0)')
    ctx.fillStyle = moonGrad
    ctx.beginPath()
    ctx.arc(380, 140, 80, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#fef9c3'
    ctx.beginPath()
    ctx.arc(380, 140, 26, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.arc(372, 134, 23, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#ffffff'
    const starCoords = [
      [70, 80], [120, 140], [210, 60], [290, 110], [180, 170],
      [80, 230], [260, 220], [330, 70], [450, 160], [430, 80],
    ]
    starCoords.forEach(([sx, sy]) => {
      ctx.beginPath()
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2)
      ctx.fill()
    })

    const buildings = [
      [30, 220, 50], [90, 290, 60], [160, 210, 50], [220, 340, 70],
      [300, 250, 60], [370, 310, 65], [445, 230, 55],
    ]
    ctx.fillStyle = '#090d16'
    buildings.forEach(([bx, bh, bw]) => {
      ctx.fillRect(bx, H - bh, bw, bh)
    })

    ctx.fillStyle = '#fef08a'
    buildings.forEach(([bx, bh, bw]) => {
      for (let wy = H - bh + 25; wy < H - 40; wy += 28) {
        for (let wx = bx + 10; wx < bx + bw - 10; wx += 16) {
          if ((wx + wy) % 5 !== 0) {
            ctx.fillRect(wx, wy, 8, 12)
          }
        }
      }
    })
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = false
  return texture
}

const _sceneryTextureCache = new Map()
export const _rainDummy = new THREE.Object3D()
export const _starDummy = new THREE.Object3D()

export const RAIN_COUNT = 32
export const STAR_COUNT = 18

export const rainDropGeo = new THREE.PlaneGeometry(0.0042, 0.064)
export const rainDropMat = new THREE.MeshBasicMaterial({
  color: '#bae6fd',
  transparent: true,
  opacity: 0.42,
  depthWrite: false,
})

export const starGeo = new THREE.CircleGeometry(0.011, 6)
export const starMat = new THREE.MeshBasicMaterial({
  color: '#fef9c3',
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
  toneMapped: false,
})

export const cloudPuffGeo = new THREE.CircleGeometry(0.055, 14)
export const cloudMatMorning = new THREE.MeshBasicMaterial({
  color: '#ffffff',
  transparent: true,
  opacity: 0.56,
  depthWrite: false,
})
export const cloudMatSunset = new THREE.MeshBasicMaterial({
  color: '#fed7aa',
  transparent: true,
  opacity: 0.45,
  depthWrite: false,
})

export const birdWingGeo = new THREE.BoxGeometry(0.022, 0.0035, 0.002)
export const birdMat = new THREE.MeshBasicMaterial({
  color: '#334155',
  transparent: true,
  opacity: 0.72,
  depthWrite: false,
})

export const shootingStarGeo = new THREE.PlaneGeometry(0.14, 0.005)
export const auroraRibbonGeo = new THREE.PlaneGeometry(1.12, 0.24)
export const lightningPaneGeo = new THREE.PlaneGeometry(1.16, 1.5)

export const curtainGeo = new THREE.PlaneGeometry(0.18, 1.5)
export const curtainMat = new THREE.MeshStandardMaterial({
  color: '#faf6ef',
  roughness: 0.92,
  transparent: true,
  opacity: 0.48,
  side: THREE.DoubleSide,
  depthWrite: false,
})

export function getSceneryTexture(preset) {
  if (!_sceneryTextureCache.has(preset)) {
    _sceneryTextureCache.set(preset, createSceneryTexture(preset))
  }
  return _sceneryTextureCache.get(preset)
}
