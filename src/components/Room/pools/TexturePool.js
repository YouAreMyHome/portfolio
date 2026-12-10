import * as THREE from 'three'

/**
 * TexturePool - Procedural PBR Texture Generator (Flyweight Cache)
 *
 * Generates crisp 256x256 CanvasTextures once on client with mipmaps + anisotropy
 * for Oak Wood planks, Japandi Woven Rug, Limewash Plaster Walls, and Character Blob Shadow.
 */
class TexturePool {
  constructor() {
    this.oakMaps = null
    this.rugMaps = null
    this.plasterMaps = null
    this.linenMaps = null
    this.furnitureWoodMaps = null
    this.blobShadowTex = null
    this.balconyMatOutTex = null
    this.balconyMatInTex = null
  }

  _configureTex(canvas, { repeatX = 1, repeatY = 1, isColor = true } = {}) {
    const tex = new THREE.CanvasTexture(canvas)
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(repeatX, repeatY)
    tex.anisotropy = 8
    tex.generateMipmaps = true
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.magFilter = THREE.LinearFilter
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace
    }
    tex.needsUpdate = true
    return tex
  }

  getOakWoodMaps() {
    if (this.oakMaps) return this.oakMaps
    if (typeof document === 'undefined') return null

    const size = 256
    const colorCanvas = document.createElement('canvas')
    colorCanvas.width = size
    colorCanvas.height = size
    const cCtx = colorCanvas.getContext('2d')

    const bumpCanvas = document.createElement('canvas')
    bumpCanvas.width = size
    bumpCanvas.height = size
    const bCtx = bumpCanvas.getContext('2d')

    // Base warm neutral multiplier (tints cleanly with material color)
    cCtx.fillStyle = '#f2ece4'
    cCtx.fillRect(0, 0, size, size)
    bCtx.fillStyle = '#808080'
    bCtx.fillRect(0, 0, size, size)

    // Horizontal wood grain fibers & subtle knots
    for (let y = 0; y < size; y += 2) {
      const wave = Math.sin(y * 0.14) * 0.5 + Math.cos(y * 0.37) * 0.5
      const shade = Math.round(234 + wave * 14)
      cCtx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`
      cCtx.fillRect(0, y, size, 2)

      const bVal = Math.round(128 + wave * 28)
      bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`
      bCtx.fillRect(0, y, size, 1)
    }

    // Fine plank fiber streaks
    for (let i = 0; i < 64; i++) {
      const sx = (i * 47) % size
      const sy = (i * 29) % size
      const len = 32 + ((i * 19) % 68)
      cCtx.fillStyle = i % 2 === 0 ? 'rgba(92, 58, 30, 0.08)' : 'rgba(255, 248, 238, 0.08)'
      cCtx.fillRect(sx, sy, len, 1)
      bCtx.fillStyle = i % 2 === 0 ? 'rgba(40, 40, 40, 0.22)' : 'rgba(215, 215, 215, 0.18)'
      bCtx.fillRect(sx, sy, len, 1)
    }

    this.oakMaps = {
      map: this._configureTex(colorCanvas, { repeatX: 2, repeatY: 1, isColor: true }),
      bumpMap: this._configureTex(bumpCanvas, { repeatX: 2, repeatY: 1, isColor: false }),
    }
    return this.oakMaps
  }

  getRugWeaveMaps() {
    if (this.rugMaps) return this.rugMaps
    if (typeof document === 'undefined') return null

    const size = 128
    const colorCanvas = document.createElement('canvas')
    colorCanvas.width = size
    colorCanvas.height = size
    const cCtx = colorCanvas.getContext('2d')

    const bumpCanvas = document.createElement('canvas')
    bumpCanvas.width = size
    bumpCanvas.height = size
    const bCtx = bumpCanvas.getContext('2d')

    cCtx.fillStyle = '#f5f1ea'
    cCtx.fillRect(0, 0, size, size)
    bCtx.fillStyle = '#707070'
    bCtx.fillRect(0, 0, size, size)

    // Flatweave linen cross-hatch pattern
    for (let y = 0; y < size; y += 4) {
      for (let x = 0; x < size; x += 4) {
        const checker = ((x + y) / 4) % 2 === 0
        cCtx.fillStyle = checker ? 'rgba(255, 252, 245, 0.32)' : 'rgba(130, 118, 102, 0.10)'
        cCtx.fillRect(x, y, 3, 2)
        bCtx.fillStyle = checker ? '#b8b8b8' : '#585858'
        bCtx.fillRect(x, y, 3, 3)
      }
    }

    this.rugMaps = {
      map: this._configureTex(colorCanvas, { repeatX: 10, repeatY: 8, isColor: true }),
      bumpMap: this._configureTex(bumpCanvas, { repeatX: 10, repeatY: 8, isColor: false }),
    }
    return this.rugMaps
  }

  getPlasterWallMaps() {
    if (this.plasterMaps) return this.plasterMaps
    if (typeof document === 'undefined') return null

    const size = 256
    const colorCanvas = document.createElement('canvas')
    colorCanvas.width = size
    colorCanvas.height = size
    const cCtx = colorCanvas.getContext('2d')

    const bumpCanvas = document.createElement('canvas')
    bumpCanvas.width = size
    bumpCanvas.height = size
    const bCtx = bumpCanvas.getContext('2d')

    cCtx.fillStyle = '#f7f4ef'
    cCtx.fillRect(0, 0, size, size)
    bCtx.fillStyle = '#808080'
    bCtx.fillRect(0, 0, size, size)

    // Subtle limewash architectural plaster clouds
    for (let i = 0; i < 90; i++) {
      const cx = (i * 73) % size
      const cy = (i * 113) % size
      const r = 14 + (i % 20)
      const grad = cCtx.createRadialGradient(cx, cy, 2, cx, cy, r)
      const dark = i % 2 === 0
      grad.addColorStop(0, dark ? 'rgba(210, 200, 188, 0.10)' : 'rgba(255, 255, 255, 0.10)')
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)')
      cCtx.fillStyle = grad
      cCtx.beginPath()
      cCtx.arc(cx, cy, r, 0, Math.PI * 2)
      cCtx.fill()

      const bGrad = bCtx.createRadialGradient(cx, cy, 2, cx, cy, r)
      bGrad.addColorStop(0, dark ? 'rgba(95, 95, 95, 0.16)' : 'rgba(165, 165, 165, 0.16)')
      bGrad.addColorStop(1, 'rgba(128, 128, 128, 0)')
      bCtx.fillStyle = bGrad
      bCtx.beginPath()
      bCtx.arc(cx, cy, r, 0, Math.PI * 2)
      bCtx.fill()
    }

    this.plasterMaps = {
      map: this._configureTex(colorCanvas, { repeatX: 3, repeatY: 1.5, isColor: true }),
      bumpMap: this._configureTex(bumpCanvas, { repeatX: 3, repeatY: 1.5, isColor: false }),
    }
    return this.plasterMaps
  }

  getBlobShadowTexture() {
    if (this.blobShadowTex) return this.blobShadowTex
    if (typeof document === 'undefined') return null

    const size = 128
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')

    const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2)
    grad.addColorStop(0, 'rgba(20, 12, 6, 0.44)')
    grad.addColorStop(0.55, 'rgba(20, 12, 6, 0.18)')
    grad.addColorStop(1, 'rgba(20, 12, 6, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)

    const tex = new THREE.CanvasTexture(canvas)
    tex.needsUpdate = true
    this.blobShadowTex = tex
    return this.blobShadowTex
  }

  getLinenFabricMaps() {
    if (this.linenMaps) return this.linenMaps
    if (typeof document === 'undefined') return null

    const size = 256
    const colorCanvas = document.createElement('canvas')
    colorCanvas.width = size
    colorCanvas.height = size
    const cCtx = colorCanvas.getContext('2d')

    const bumpCanvas = document.createElement('canvas')
    bumpCanvas.width = size
    bumpCanvas.height = size
    const bCtx = bumpCanvas.getContext('2d')

    cCtx.fillStyle = '#f6f3ee'
    cCtx.fillRect(0, 0, size, size)
    bCtx.fillStyle = '#808080'
    bCtx.fillRect(0, 0, size, size)

    for (let y = 0; y < size; y += 2) {
      const warpShade = y % 4 === 0 ? 'rgba(255, 255, 255, 0.2)' : 'rgba(175, 165, 152, 0.08)'
      cCtx.fillStyle = warpShade
      cCtx.fillRect(0, y, size, 1)
      bCtx.fillStyle = y % 4 === 0 ? '#9c9c9c' : '#6c6c6c'
      bCtx.fillRect(0, y, size, 1)
    }

    for (let x = 0; x < size; x += 2) {
      const weftShade = x % 4 === 0 ? 'rgba(255, 255, 255, 0.16)' : 'rgba(160, 150, 138, 0.07)'
      cCtx.fillStyle = weftShade
      cCtx.fillRect(x, 0, 1, size)
      bCtx.fillStyle = x % 4 === 0 ? 'rgba(168, 168, 168, 0.45)' : 'rgba(92, 92, 92, 0.45)'
      bCtx.fillRect(x, 0, 1, size)
    }

    // Subtle natural cotton slubs
    for (let i = 0; i < 48; i++) {
      const sx = (i * 53) % size
      const sy = (i * 37) % size
      const len = 10 + (i % 18)
      cCtx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.14)' : 'rgba(155, 145, 132, 0.09)'
      cCtx.fillRect(sx, sy, len, 1)
      bCtx.fillStyle = i % 2 === 0 ? 'rgba(190, 190, 190, 0.25)' : 'rgba(70, 70, 70, 0.22)'
      bCtx.fillRect(sx, sy, len, 1)
    }

    this.linenMaps = {
      map: this._configureTex(colorCanvas, { repeatX: 4, repeatY: 4, isColor: true }),
      bumpMap: this._configureTex(bumpCanvas, { repeatX: 4, repeatY: 4, isColor: false }),
    }
    return this.linenMaps
  }

  getFurnitureWoodMaps() {
    if (this.furnitureWoodMaps) return this.furnitureWoodMaps
    if (typeof document === 'undefined') return null

    const size = 256
    const colorCanvas = document.createElement('canvas')
    colorCanvas.width = size
    colorCanvas.height = size
    const cCtx = colorCanvas.getContext('2d')

    const bumpCanvas = document.createElement('canvas')
    bumpCanvas.width = size
    bumpCanvas.height = size
    const bCtx = bumpCanvas.getContext('2d')

    cCtx.fillStyle = '#f4efe8'
    cCtx.fillRect(0, 0, size, size)
    bCtx.fillStyle = '#808080'
    bCtx.fillRect(0, 0, size, size)

    for (let y = 0; y < size; y += 2) {
      const wave = Math.sin(y * 0.19) * 0.55 + Math.sin(y * 0.47 + 1.1) * 0.45
      const shade = Math.round(238 + wave * 11)
      cCtx.fillStyle = `rgb(${shade}, ${shade - 3}, ${shade - 8})`
      cCtx.fillRect(0, y, size, 2)

      const bVal = Math.round(128 + wave * 20)
      bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`
      bCtx.fillRect(0, y, size, 1)
    }

    for (let i = 0; i < 42; i++) {
      const sx = (i * 61) % size
      const sy = (i * 41) % size
      const len = 24 + ((i * 17) % 52)
      cCtx.fillStyle = i % 2 === 0 ? 'rgba(98, 66, 36, 0.06)' : 'rgba(255, 252, 245, 0.07)'
      cCtx.fillRect(sx, sy, len, 1)
      bCtx.fillStyle = i % 2 === 0 ? 'rgba(65, 65, 65, 0.16)' : 'rgba(185, 185, 185, 0.15)'
      bCtx.fillRect(sx, sy, len, 1)
    }

    this.furnitureWoodMaps = {
      map: this._configureTex(colorCanvas, { repeatX: 2, repeatY: 1, isColor: true }),
      bumpMap: this._configureTex(bumpCanvas, { repeatX: 2, repeatY: 1, isColor: false }),
    }
    return this.furnitureWoodMaps
  }

  getBalconyMatTexture(direction = 'out') {
    const isOut = direction !== 'in'
    if (isOut && this.balconyMatOutTex) return this.balconyMatOutTex
    if (!isOut && this.balconyMatInTex) return this.balconyMatInTex
    if (typeof document === 'undefined') return null

    const w = 512
    const h = 256
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')

    // Natural Japandi coir / woven linen base
    ctx.fillStyle = '#d9c8b0'
    ctx.fillRect(0, 0, w, h)

    // Subtle woven coir texture lines
    for (let y = 0; y < h; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(92, 64, 40, 0.08)' : 'rgba(255, 250, 240, 0.14)'
      ctx.fillRect(0, y, w, 2)
    }
    for (let x = 0; x < w; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? 'rgba(92, 64, 40, 0.06)' : 'rgba(255, 250, 240, 0.08)'
      ctx.fillRect(x, 0, 2, h)
    }

    // Inner minimalist stitched frame
    ctx.strokeStyle = '#6b4c35'
    ctx.lineWidth = 6
    ctx.strokeRect(20, 20, w - 40, h - 40)

    ctx.strokeStyle = 'rgba(107, 76, 53, 0.45)'
    ctx.lineWidth = 2
    ctx.setLineDash([10, 8])
    ctx.strokeRect(32, 32, w - 64, h - 64)
    ctx.setLineDash([])

    // Crisp label & directional chevron pointing toward the doorway edge
    ctx.fillStyle = '#332216'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 42px "Space Grotesk", "Inter", system-ui, sans-serif'
    ctx.fillText(isOut ? 'BALCONY' : 'ROOM', w / 2, isOut ? 104 : 152)

    // Draw small decorative dots + directional arrow toward physical door side
    // In isometric orientation: bottom (y -> h) faces +X (out to balcony), top (y -> 0) faces -X (back to room)
    ctx.strokeStyle = '#332216'
    ctx.lineWidth = 7
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const ay = isOut ? 174 : 82
    const dir = isOut ? 1 : -1
    ctx.beginPath()
    ctx.moveTo(w / 2 - 26, ay - 10 * dir)
    ctx.lineTo(w / 2, ay + 14 * dir)
    ctx.lineTo(w / 2 + 26, ay - 10 * dir)
    ctx.stroke()

    // Corner star / home accents
    ctx.fillStyle = '#8c4e3e'
    ctx.beginPath()
    ctx.arc(74, h / 2, 7, 0, Math.PI * 2)
    ctx.arc(w - 74, h / 2, 7, 0, Math.PI * 2)
    ctx.fill()

    const tex = new THREE.CanvasTexture(canvas)
    tex.anisotropy = 8
    tex.colorSpace = THREE.SRGBColorSpace
    tex.needsUpdate = true

    if (isOut) {
      this.balconyMatOutTex = tex
    } else {
      this.balconyMatInTex = tex
    }
    return tex
  }
}

export const texturePool = new TexturePool()
export default texturePool
