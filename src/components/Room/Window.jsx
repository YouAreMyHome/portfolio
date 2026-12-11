import React, { useRef, useMemo, useState, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import useStore from '../../store/useStore'
import {
  _rainDummy,
  _starDummy,
  RAIN_COUNT,
  STAR_COUNT,
  rainDropGeo,
  rainDropMat,
  starGeo,
  starMat,
  cloudPuffGeo,
  cloudMatMorning,
  cloudMatSunset,
  birdWingGeo,
  birdMat,
  shootingStarGeo,
  auroraRibbonGeo,
  lightningPaneGeo,
  curtainGeo,
  curtainMat,
  getSceneryTexture,
} from './windowConfig'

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
