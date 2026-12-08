import { useEffect, useMemo, useRef, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../../store/useStore'

const MAX_SEASON_PARTICLES = 44
const _dummy = new THREE.Object3D()
const _tmpColor = new THREE.Color()

const seasonGeo = new THREE.PlaneGeometry(0.055, 0.04)

const SEASON_CONFIGS = {
  spring: {
    colors: ['#fbcfe8', '#f9a8d4', '#f472b6'],
    fallSpeed: 0.34,
    swayAmp: 0.32,
    tumble: 1.8,
    scale: 1.0,
    rise: false,
  },
  summer: {
    colors: ['#fde047', '#fef08a', '#bef264'],
    fallSpeed: 0.22,
    swayAmp: 0.26,
    tumble: 0.9,
    scale: 0.72,
    rise: true,
  },
  autumn: {
    colors: ['#f59e0b', '#ea580c', '#dc2626'],
    fallSpeed: 0.42,
    swayAmp: 0.4,
    tumble: 2.3,
    scale: 1.15,
    rise: false,
  },
  winter: {
    colors: ['#ffffff', '#e0f2fe', '#bae6fd'],
    fallSpeed: 0.28,
    swayAmp: 0.16,
    tumble: 0.6,
    scale: 0.85,
    rise: false,
  },
  festival: {
    colors: ['#fbbf24', '#f472b6', '#38bdf8', '#4ade80', '#a855f7'],
    fallSpeed: 0.48,
    swayAmp: 0.36,
    tumble: 3.1,
    scale: 0.95,
    rise: true,
  },
}

function resolveSeason(seasonTheme) {
  if (seasonTheme && seasonTheme !== 'auto' && SEASON_CONFIGS[seasonTheme]) {
    return seasonTheme
  }
  try {
    const month = new Date().getMonth()
    if (month >= 2 && month <= 4) return 'spring'
    if (month >= 5 && month <= 7) return 'summer'
    if (month >= 8 && month <= 10) return 'autumn'
    return 'winter'
  } catch {
    return 'winter'
  }
}

function SeasonalEffects() {
  const seasonTheme = useStore((state) => state.seasonTheme)
  const resolvedSeason = resolveSeason(seasonTheme)
  const meshRef = useRef()
  const frameTickRef = useRef(0)

  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
    []
  )

  const seeds = useMemo(
    () =>
      Array.from({ length: MAX_SEASON_PARTICLES }, (_, i) => ({
        x: -3.4 + ((i * 1.93) % 6.8),
        yOffset: (i * 0.47) % 3.2,
        z: -3.4 + ((i * 2.31) % 6.8),
        phase: i * 0.69,
        speedMul: 0.75 + (i % 5) * 0.14,
        scaleMul: 0.75 + (i % 4) * 0.16,
      })),
    []
  )

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const cfg = SEASON_CONFIGS[resolvedSeason] || SEASON_CONFIGS.winter
    for (let i = 0; i < MAX_SEASON_PARTICLES; i++) {
      _tmpColor.set(cfg.colors[i % cfg.colors.length])
      mesh.setColorAt(i, _tmpColor)
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [resolvedSeason])

  useFrame((state) => {
    const mesh = meshRef.current
    if (!mesh) return
    frameTickRef.current = (frameTickRef.current + 1) & 1
    if (frameTickRef.current === 1) return

    const cfg = SEASON_CONFIGS[resolvedSeason] || SEASON_CONFIGS.winter
    const t = state.clock.elapsedTime

    for (let i = 0; i < MAX_SEASON_PARTICLES; i++) {
      const s = seeds[i]
      const cycle = ((t * cfg.fallSpeed * s.speedMul + s.yOffset) % 3.2) / 3.2
      const y = cfg.rise ? 0.12 + cycle * 3.05 : 3.2 - cycle * 3.05
      const x = s.x + Math.sin(t * 1.15 + s.phase) * cfg.swayAmp
      const z = s.z + Math.cos(t * 0.95 + s.phase * 1.2) * (cfg.swayAmp * 0.75)

      _dummy.position.set(x, y, z)
      _dummy.rotation.set(t * cfg.tumble + s.phase, t * (cfg.tumble * 0.7), s.phase)
      const edgeFade = cycle < 0.12 ? cycle / 0.12 : cycle > 0.88 ? (1 - cycle) / 0.12 : 1
      _dummy.scale.setScalar(cfg.scale * s.scaleMul * Math.max(0.05, edgeFade))
      _dummy.updateMatrix()
      mesh.setMatrixAt(i, _dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={meshRef}
      args={[seasonGeo, mat, MAX_SEASON_PARTICLES]}
      frustumCulled={false}
    />
  )
}

export default memo(SeasonalEffects)
