import React, { useRef, useMemo, useState, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import useStore from '../../store/useStore'

/**
 * Creates high-resolution procedural scenery texture for the window vista.
 * Perfectly bounded to the window opening - 100% immune to bleeding/clipping bugs.
 */
function createSceneryTexture(preset) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 680
  const ctx = canvas.getContext('2d')
  const W = 512
  const H = 680

  if (preset === 'morning') {
    // 1. Sky Gradient
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.65)
    sky.addColorStop(0, '#38bdf8')
    sky.addColorStop(0.5, '#7dd3fc')
    sky.addColorStop(1, '#e0f2fe')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)

    // 2. Radiant Morning Sun with atmospheric aura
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

    // 3. Fluffy clouds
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

    // 4. Distant mountain silhouette (soft hazy periwinkle)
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

    // 5. Middle rolling hill (sage green)
    ctx.fillStyle = '#4ade80'
    ctx.beginPath()
    ctx.moveTo(0, 440)
    ctx.bezierCurveTo(120, 380, 240, 460, 380, 400)
    ctx.bezierCurveTo(450, 370, 490, 380, 512, 395)
    ctx.lineTo(512, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    ctx.fill()

    // 6. Foreground lush rolling hill (emerald green)
    ctx.fillStyle = '#16a34a'
    ctx.beginPath()
    ctx.moveTo(0, 490)
    ctx.bezierCurveTo(140, 450, 280, 510, 420, 460)
    ctx.bezierCurveTo(470, 440, 500, 450, 512, 465)
    ctx.lineTo(512, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    ctx.fill()

    // 7. Stylized pine trees on the ridge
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
    // Sunset sky
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.7)
    sky.addColorStop(0, '#581c87')
    sky.addColorStop(0.35, '#c026d3')
    sky.addColorStop(0.7, '#ea580c')
    sky.addColorStop(1, '#fef08a')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)

    // Warm Sun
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

    // Sunset mountains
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

    // Foreground ridge
    ctx.fillStyle = '#3b0764'
    ctx.beginPath()
    ctx.moveTo(0, 470)
    ctx.bezierCurveTo(160, 420, 320, 500, 512, 440)
    ctx.lineTo(512, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    ctx.fill()
  } else if (preset === 'rainy') {
    // Rainy overcast sky
    const sky = ctx.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, '#334155')
    sky.addColorStop(0.6, '#475569')
    sky.addColorStop(1, '#64748b')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)

    // Moody rain clouds
    ctx.fillStyle = 'rgba(30, 41, 59, 0.65)'
    ctx.beginPath()
    ctx.arc(150, 120, 80, 0, Math.PI * 2)
    ctx.arc(260, 100, 95, 0, Math.PI * 2)
    ctx.arc(380, 120, 85, 0, Math.PI * 2)
    ctx.fill()

    // Misty mountain
    ctx.fillStyle = '#334155'
    ctx.beginPath()
    ctx.moveTo(0, 440)
    ctx.bezierCurveTo(150, 390, 320, 450, 512, 410)
    ctx.lineTo(512, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    ctx.fill()

    // Dark foreground
    ctx.fillStyle = '#1e293b'
    ctx.beginPath()
    ctx.moveTo(0, 500)
    ctx.bezierCurveTo(180, 460, 340, 530, 512, 480)
    ctx.lineTo(512, H)
    ctx.lineTo(0, H)
    ctx.closePath()
    ctx.fill()

    // Rain streaks on glass
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)'
    ctx.lineWidth = 2
    for (let r = 0; r < 35; r++) {
      const rx = (r * 37) % W
      const ry = (r * 47) % (H - 120) + 50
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

    // Iridescent Aurora Ribbons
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

    // Twinkling stars
    ctx.fillStyle = '#e0f2fe'
    for (let s = 0; s < 22; s++) {
      ctx.beginPath()
      ctx.arc((s * 73 + 29) % W, (s * 41 + 25) % 340, (s % 3) * 0.7 + 1.1, 0, Math.PI * 2)
      ctx.fill()
    }

    // Silhouette mountain ridge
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
    // Night sky
    const sky = ctx.createLinearGradient(0, 0, 0, H)
    sky.addColorStop(0, '#030712')
    sky.addColorStop(0.5, '#0f172a')
    sky.addColorStop(1, '#1e1b4b')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)

    // Crescent Moon with soft celestial glow
    const moonGrad = ctx.createRadialGradient(380, 140, 10, 380, 140, 80)
    moonGrad.addColorStop(0, 'rgba(254, 249, 195, 0.35)')
    moonGrad.addColorStop(1, 'rgba(254, 249, 195, 0)')
    ctx.fillStyle = moonGrad
    ctx.beginPath()
    ctx.arc(380, 140, 80, 0, Math.PI * 2)
    ctx.fill()

    // Crescent moon body
    ctx.fillStyle = '#fef9c3'
    ctx.beginPath()
    ctx.arc(380, 140, 26, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.arc(372, 134, 23, 0, Math.PI * 2)
    ctx.fill()

    // Stars
    ctx.fillStyle = '#ffffff'
    const starCoords = [
      [70, 80], [120, 140], [210, 60], [290, 110], [180, 170],
      [80, 230], [260, 220], [330, 70], [450, 160], [430, 80]
    ]
    starCoords.forEach(([sx, sy]) => {
      ctx.beginPath()
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2)
      ctx.fill()
    })

    // City skyline
    const buildings = [
      [30, 220, 50], [90, 290, 60], [160, 210, 50], [220, 340, 70],
      [300, 250, 60], [370, 310, 65], [445, 230, 55]
    ]
    ctx.fillStyle = '#090d16'
    buildings.forEach(([bx, bh, bw]) => {
      ctx.fillRect(bx, H - bh, bw, bh)
    })

    // Glowing windows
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

// Module-level cache & zero-allocation Flyweight Geometries / Materials
const _sceneryTextureCache = new Map()
const _rainDummy = new THREE.Object3D()
const _starDummy = new THREE.Object3D()

const RAIN_COUNT = 32
const STAR_COUNT = 18

const rainDropGeo = new THREE.PlaneGeometry(0.0042, 0.064)
const rainDropMat = new THREE.MeshBasicMaterial({
  color: '#bae6fd',
  transparent: true,
  opacity: 0.42,
  depthWrite: false,
})

const starGeo = new THREE.CircleGeometry(0.011, 6)
const starMat = new THREE.MeshBasicMaterial({
  color: '#fef9c3',
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
  toneMapped: false,
})

const cloudPuffGeo = new THREE.CircleGeometry(0.055, 14)
const cloudMatMorning = new THREE.MeshBasicMaterial({
  color: '#ffffff',
  transparent: true,
  opacity: 0.56,
  depthWrite: false,
})
const cloudMatSunset = new THREE.MeshBasicMaterial({
  color: '#fed7aa',
  transparent: true,
  opacity: 0.45,
  depthWrite: false,
})

const birdWingGeo = new THREE.BoxGeometry(0.022, 0.0035, 0.002)
const birdMat = new THREE.MeshBasicMaterial({
  color: '#334155',
  transparent: true,
  opacity: 0.72,
  depthWrite: false,
})

const shootingStarGeo = new THREE.PlaneGeometry(0.14, 0.005)
const auroraRibbonGeo = new THREE.PlaneGeometry(1.12, 0.24)
const lightningPaneGeo = new THREE.PlaneGeometry(1.16, 1.50)

const curtainGeo = new THREE.PlaneGeometry(0.18, 1.50)
const curtainMat = new THREE.MeshStandardMaterial({
  color: '#faf6ef',
  roughness: 0.92,
  transparent: true,
  opacity: 0.48,
  side: THREE.DoubleSide,
  depthWrite: false,
})

function getSceneryTexture(preset) {
  if (!_sceneryTextureCache.has(preset)) {
    _sceneryTextureCache.set(preset, createSceneryTexture(preset))
  }
  return _sceneryTextureCache.get(preset)
}

// ─── Instanced Raindrops on Glass Pane (1 Draw Call, Zero GC) ────────────────
function RainGlassDrops() {
  const meshRef = useRef()
  const drops = useMemo(() => {
    return Array.from({ length: RAIN_COUNT }, (_, i) => ({
      x: (((i * 37) % 100 - 50) / 100) * 1.04,
      speed: 0.36 + ((i * 19) % 50) / 70,
      offset: (i * 0.23) % 2.1,
      sx: 0.85 + (i % 3) * 0.22,
      sy: 0.72 + ((i * 13) % 40) / 55,
    }))
  }, [])

  useFrame((state) => {
    if (!meshRef.current) return
    const t = state.clock.elapsedTime
    for (let i = 0; i < RAIN_COUNT; i++) {
      const d = drops[i]
      const cycle = (t * d.speed + d.offset) % 2.15
      const y = 0.72 - cycle * 0.67
      const edgeFade =
        cycle < 0.2
          ? cycle / 0.2
          : cycle > 1.85
          ? (2.15 - cycle) / 0.3
          : 1
      _rainDummy.position.set(d.x, y, 0)
      _rainDummy.scale.set(d.sx, d.sy * Math.max(0.001, edgeFade), 1)
      _rainDummy.updateMatrix()
      meshRef.current.setMatrixAt(i, _rainDummy.matrix)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={meshRef}
      args={[rainDropGeo, rainDropMat, RAIN_COUNT]}
      position={[0, 0.04, 0.046]}
      frustumCulled={false}
    />
  )
}

// ─── Window Living Scenery: Clouds, Birds, Instanced Stars, Shooting Star, Lightning ───
function WindowLivingScenery({ activePreset }) {
  const cloudsRef = useRef()
  const birdsRef = useRef()
  const starsRef = useRef()
  const shootingStarRef = useRef()
  const shootingStarMatRef = useRef()
  const auroraRef = useRef()
  const auroraMatRef = useRef()
  const lightningMatRef = useRef()

  const starsData = useMemo(() => {
    return Array.from({ length: STAR_COUNT }, (_, i) => ({
      x: (((i * 73 + 17) % 100) / 100 - 0.5) * 0.98,
      y: 0.04 + (((i * 41 + 9) % 100) / 100) * 0.62,
      baseScale: 0.6 + (i % 4) * 0.22,
      speed: 1.6 + (i % 5) * 0.55,
      phase: i * 1.17,
    }))
  }, [])

  const isDayOrSunset = activePreset === 'morning' || activePreset === 'sunset'
  const isNightOrAurora = activePreset === 'night' || activePreset === 'aurora'
  const isRainy = activePreset === 'rainy'

  useFrame(({ clock }) => {
    const t = clock.elapsedTime

    // Drifting clouds & soaring birds (Morning / Sunset)
    if (isDayOrSunset) {
      if (cloudsRef.current) {
        const children = cloudsRef.current.children
        for (let i = 0; i < children.length; i++) {
          const speed = i === 0 ? 0.022 : 0.015
          const offset = i === 0 ? 0.1 : 0.62
          const norm = (t * speed + offset) % 1
          const x = -0.44 + norm * 0.88
          const edgeFade = Math.sin(norm * Math.PI)
          const baseScale = i === 0 ? 1.0 : 0.78
          children[i].position.x = x
          children[i].scale.setScalar(Math.max(0.001, baseScale * Math.min(1, edgeFade * 2.2)))
        }
      }

      if (birdsRef.current) {
        const birds = birdsRef.current.children
        for (let i = 0; i < birds.length; i++) {
          const b = birds[i]
          const speed = 0.055 + i * 0.012
          const norm = (t * speed + i * 0.34) % 1
          const x = -0.46 + norm * 0.92
          const edgeFade = Math.sin(norm * Math.PI)
          b.position.x = x
          b.position.y = 0.34 + i * 0.1 + Math.sin(t * 1.4 + i * 2.1) * 0.025
          b.scale.setScalar(Math.max(0.001, Math.min(1, edgeFade * 3.0)))
          const flap = Math.sin(t * 7.5 + i * 1.9) * 0.48
          if (b.children[0]) b.children[0].rotation.z = flap
          if (b.children[1]) b.children[1].rotation.z = -flap
        }
      }
    }

    // Twinkling instanced starfield + periodic shooting star + aurora shimmer
    if (isNightOrAurora) {
      if (starsRef.current) {
        for (let i = 0; i < STAR_COUNT; i++) {
          const st = starsData[i]
          const twinkle = 0.55 + 0.5 * Math.sin(t * st.speed + st.phase)
          _starDummy.position.set(st.x, st.y, 0)
          _starDummy.scale.setScalar(st.baseScale * twinkle)
          _starDummy.updateMatrix()
          starsRef.current.setMatrixAt(i, _starDummy.matrix)
        }
        starsRef.current.instanceMatrix.needsUpdate = true
      }

      if (shootingStarRef.current && shootingStarMatRef.current) {
        const period = 9.0
        const cycle = t % period
        if (cycle < 0.55) {
          const p = cycle / 0.55
          shootingStarRef.current.visible = true
          shootingStarRef.current.position.set(-0.35 + p * 0.72, 0.56 - p * 0.28, 0.001)
          shootingStarMatRef.current.opacity = Math.sin(p * Math.PI) * 0.9
        } else {
          shootingStarRef.current.visible = false
        }
      }

      if (activePreset === 'aurora' && auroraRef.current && auroraMatRef.current) {
        auroraRef.current.position.y = 0.26 + Math.sin(t * 0.45) * 0.03
        auroraMatRef.current.opacity = 0.2 + Math.sin(t * 0.9) * 0.08
      }
    }

    // Subtle distant lightning sheet flash (Rainy)
    if (isRainy && lightningMatRef.current) {
      const cycle = t % 12.5
      let flash = 0
      if (cycle > 1.2 && cycle < 1.34) flash = 0.2
      else if (cycle > 1.42 && cycle < 1.54) flash = 0.14
      lightningMatRef.current.opacity = flash
    }
  })

  const cloudMat = activePreset === 'sunset' ? cloudMatSunset : cloudMatMorning

  return (
    <group position={[0, 0.04, 0.041]}>
      {isDayOrSunset && (
        <>
          <group ref={cloudsRef}>
            {[0.38, 0.50].map((cy, idx) => (
              <group key={idx} position={[0, cy, 0]}>
                <mesh position={[0, 0, 0]} geometry={cloudPuffGeo} material={cloudMat} />
                <mesh position={[-0.042, -0.012, 0]} scale={0.75} geometry={cloudPuffGeo} material={cloudMat} />
                <mesh position={[0.044, -0.01, 0]} scale={0.72} geometry={cloudPuffGeo} material={cloudMat} />
              </group>
            ))}
          </group>

          <group ref={birdsRef}>
            {[0, 1, 2].map((bIdx) => (
              <group key={bIdx} position={[0, 0.36, 0.001]}>
                <mesh position={[-0.009, 0, 0]} geometry={birdWingGeo} material={birdMat} />
                <mesh position={[0.009, 0, 0]} geometry={birdWingGeo} material={birdMat} />
              </group>
            ))}
          </group>
        </>
      )}

      {isNightOrAurora && (
        <>
          <instancedMesh
            ref={starsRef}
            args={[starGeo, starMat, STAR_COUNT]}
            frustumCulled={false}
          />
          <mesh ref={shootingStarRef} rotation={[0, 0, -0.36]} visible={false} geometry={shootingStarGeo}>
            <meshBasicMaterial
              ref={shootingStarMatRef}
              color="#fef9c3"
              transparent
              opacity={0}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          {activePreset === 'aurora' && (
            <mesh ref={auroraRef} position={[0, 0.26, 0.001]} geometry={auroraRibbonGeo}>
              <meshBasicMaterial
                ref={auroraMatRef}
                color="#67e8f9"
                transparent
                opacity={0.22}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          )}
        </>
      )}

      {isRainy && (
        <mesh position={[0, 0, 0.001]} geometry={lightningPaneGeo}>
          <meshBasicMaterial
            ref={lightningMatRef}
            color="#e0f2fe"
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  )
}

// ─── Gently Swaying Sheer Linen Curtains ─────────────────────────────────────
function CurtainSway({ activePreset }) {
  const leftRef = useRef()
  const rightRef = useRef()

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const amp = activePreset === 'rainy' ? 0.045 : 0.025
    if (leftRef.current) {
      leftRef.current.rotation.y = 0.06 + Math.sin(t * 1.15) * amp
    }
    if (rightRef.current) {
      rightRef.current.rotation.y = -0.06 - Math.sin(t * 1.15 + 0.7) * amp
    }
  })

  return (
    <group position={[0, 0.04, 0.056]}>
      <mesh ref={leftRef} position={[-0.50, 0, 0]} geometry={curtainGeo} material={curtainMat} />
      <mesh ref={rightRef} position={[0.50, 0, 0]} geometry={curtainGeo} material={curtainMat} />
    </group>
  )
}

// ─── Dual-layer Smooth Scenic Backdrop (Hòa trộn mượt khi chuyển khung cảnh) ───
function ScenicBackdrop({ activePreset }) {
  const [currentPreset, setCurrentPreset] = useState(activePreset)
  const [prevPreset, setPrevPreset] = useState(null)
  const opacityRef = useRef(1)
  const frontMatRef = useRef()

  useEffect(() => {
    if (activePreset !== currentPreset) {
      setPrevPreset(currentPreset)
      setCurrentPreset(activePreset)
      opacityRef.current = 0
    }
  }, [activePreset, currentPreset])

  useFrame((_, delta) => {
    if (opacityRef.current < 1) {
      opacityRef.current = Math.min(1, opacityRef.current + delta * 1.6)
      if (frontMatRef.current) {
        frontMatRef.current.opacity = opacityRef.current
      }
    }
  })

  const currentTex = useMemo(() => getSceneryTexture(currentPreset), [currentPreset])
  const prevTex = useMemo(() => (prevPreset ? getSceneryTexture(prevPreset) : null), [prevPreset])

  return (
    <group position={[0, 0.04, 0.038]}>
      {/* Lớp nền phong cảnh trước đó để hòa trộn mượt mà */}
      {prevTex && (
        <mesh position={[0, 0, -0.001]}>
          <planeGeometry args={[1.18, 1.52]} />
          <meshBasicMaterial map={prevTex} toneMapped={false} />
        </mesh>
      )}
      {/* Lớp phong cảnh mới hòa tan êm ái */}
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[1.18, 1.52]} />
        <meshBasicMaterial
          ref={frontMatRef}
          map={currentTex}
          toneMapped={false}
          transparent={Boolean(prevTex)}
          opacity={prevTex ? opacityRef.current : 1}
        />
      </mesh>
    </group>
  )
}

/**
 * Window - Scandinavian Casement Window with Atmospheric Scenic Vista
 * - 100% contained canvas scenery texture that can never bleed onto the room walls
 * - Realistic double-hung glass with reflection
 * - Dynamic animated raindrops and condensation mist in rainy weather
 * - Natural oak window sill with potted jade succulent resting flush on the surface
 */
function Window() {
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'

  return (
    <group position={[-2, 1.8, -3.9]} rotation={[0, 0, 0]}>
      {/* ── 1. HỐC CỬA SỔ TRẮNG TRANG NHÃ (Wall Recess Trim) ── */}
      <mesh position={[0, 0.04, 0.015]}>
        <boxGeometry args={[1.32, 1.68, 0.04]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.85} />
      </mesh>

      {/* ── 2. TRANH PHONG CẢNH THIÊN NHIÊN HOÀN HẢO (100% Inset Scenic Backdrop) ── */}
      <ScenicBackdrop activePreset={activePreset} />

      {/* ── 2B. THẾ GIỚI SỐNG ĐỘNG SAU KHUNG KÍNH (Clouds, Birds, Stars, Lightning) ── */}
      <WindowLivingScenery activePreset={activePreset} />

      {/* ── 3. MẶT KÍNH CỬA SỔ TRONG SUỐT NHẸ NHÀNG (Lightweight Standard Glass Pane) ── */}
      <mesh position={[0, 0.04, 0.045]}>
        <planeGeometry args={[1.18, 1.52]} />
        <meshStandardMaterial
          color="#e2e8f0"
          roughness={0.4}
          metalness={0.02}
          transparent
          opacity={0.08}
          depthWrite={false}
        />
      </mesh>

      {/* ── 3B. VẾT NƯỚC MƯA CHẢY TRÊN KÍNH & HƠI NƯỚC CÀ PHÊ (Rainy Weather Dynamics) ── */}
      {activePreset === 'rainy' && (
        <>
          <RainGlassDrops />
          {/* Mảng sương mờ ngưng tụ nơi nhân vật đứng ngắm mưa cầm tách cà phê nóng */}
          <mesh position={[-0.18, -0.28, 0.047]}>
            <planeGeometry args={[0.52, 0.38]} />
            <meshBasicMaterial color="#e0f2fe" transparent opacity={0.14} depthWrite={false} />
          </mesh>
        </>
      )}

      {/* ── 4. KHUNG GỖ CỬA SỔ SƠN TRẮNG BẮC ÂU (Moulded Window Casement) ── */}
      <CurtainSway activePreset={activePreset} />

      {/* Khung viền ngoài - Đỉnh */}
      <RoundedBox args={[1.34, 0.055, 0.06]} radius={0.008} smoothness={2} position={[0, 0.81, 0.065]}>
        <meshStandardMaterial color="#f8fafc" roughness={0.65} />
      </RoundedBox>

      {/* Khung viền ngoài - Hai bên */}
      {[-0.60, 0.60].map((wx, wi) => (
        <RoundedBox key={wi} args={[0.055, 1.56, 0.06]} radius={0.008} smoothness={2} position={[wx, 0.04, 0.065]}>
          <meshStandardMaterial color="#f8fafc" roughness={0.65} />
        </RoundedBox>
      ))}

      {/* Đố chia khung giữa chữ thập (Window Mullion Cross) */}
      <mesh position={[0, 0.04, 0.062]}>
        <boxGeometry args={[0.03, 1.52, 0.028]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.04, 0.062]}>
        <boxGeometry args={[1.18, 0.03, 0.028]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.7} />
      </mesh>

      {/* ── 5. BỆ CỬA SỔ GỖ SỒI CHÂN THỰC (Oak Window Sill) ── */}
      <RoundedBox args={[1.42, 0.045, 0.16]} radius={0.01} smoothness={2} position={[0, -0.73, 0.09]} receiveShadow>
        <meshStandardMaterial color="#b38455" roughness={0.55} metalness={0.04} />
      </RoundedBox>

      {/* ── 6. CHẬU SEN ĐÁ ĐẶT KHÍT TRÊN MẶT BỆ (Top of sill = -0.7075) ── */}
      <group position={[0.36, -0.7075, 0.1]}>
        {/* Chậu đất nung Terracotta (đáy chạm chính xác mặt bệ cửa sổ) */}
        <mesh position={[0, 0.028, 0]}>
          <cylinderGeometry args={[0.034, 0.024, 0.056, 16]} />
          <meshStandardMaterial color="#c26344" roughness={0.7} />
        </mesh>
        {/* Đĩa lót gốm */}
        <mesh position={[0, 0.004, 0]}>
          <cylinderGeometry args={[0.036, 0.036, 0.008, 16]} />
          <meshStandardMaterial color="#a84e32" roughness={0.75} />
        </mesh>
        {/* Đất */}
        <mesh position={[0, 0.052, 0]}>
          <cylinderGeometry args={[0.032, 0.032, 0.008, 12]} />
          <meshStandardMaterial color="#2d1b10" roughness={0.95} />
        </mesh>
        {/* Cây sen đá xanh ngọc mọng nước */}
        <mesh position={[0, 0.078, 0]}>
          <dodecahedronGeometry args={[0.028]} />
          <meshStandardMaterial color="#16a34a" roughness={0.4} />
        </mesh>
      </group>
    </group>
  )
}

export default React.memo(Window)
