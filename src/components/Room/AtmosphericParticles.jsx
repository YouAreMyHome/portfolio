import { useMemo, useRef, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../../store/useStore'
import playerState from '../../utils/playerState'

const PARTICLE_COUNT = 28
const _dummy = new THREE.Object3D()
const _targetColor = new THREE.Color()

const dustGeo = new THREE.OctahedronGeometry(0.016, 0)

const PRESET_PARTICLES = {
  morning: { color: '#fef08a', speed: 0.25, glow: 0.9 },
  sunset: { color: '#fdba74', speed: 0.22, glow: 1.0 },
  rainy: { color: '#bae6fd', speed: 0.38, glow: 0.8 },
  night: { color: '#fde047', speed: 0.18, glow: 1.45 },
  aurora: { color: '#c084fc', speed: 0.24, glow: 1.55 },
}

function AtmosphericParticles() {
  const instancedRef = useRef()
  const frameTickRef = useRef(0)
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'

  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#fef08a',
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        toneMapped: false,
      }),
    []
  )

  const seeds = useMemo(
    () =>
      Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
        baseX: -3.2 + ((i * 1.73) % 6.4),
        baseY: 0.35 + ((i * 0.91) % 2.15),
        baseZ: -3.2 + ((i * 2.17) % 6.4),
        phase: i * 0.77,
        ampX: 0.12 + (i % 4) * 0.05,
        ampY: 0.08 + (i % 3) * 0.04,
        scale: 0.55 + (i % 5) * 0.22,
        ox: 0,
        oy: 0,
        oz: 0,
        vx: 0,
        vy: 0,
        vz: 0,
      })),
    []
  )

  useFrame((state, delta) => {
    const mesh = instancedRef.current
    if (!mesh) return
    frameTickRef.current = (frameTickRef.current + 1) & 1
    if (frameTickRef.current === 1) return
    const dt = Math.min(delta * 2, 0.08)
    const t = state.clock.elapsedTime
    const cfg = PRESET_PARTICLES[activePreset] || PRESET_PARTICLES.morning

    _targetColor.set(cfg.color)
    mat.color.lerp(_targetColor, 1 - Math.exp(-3.0 * dt))
    const targetOpacity = activePreset === 'night' || activePreset === 'aurora' ? 0.72 : 0.45
    mat.opacity = THREE.MathUtils.lerp(mat.opacity, targetOpacity, 1 - Math.exp(-3.0 * dt))

    const pMoving = playerState.isMoving
    const px = playerState.position.x
    const pz = playerState.position.z
    const speedFactor = playerState.isRunning ? 2.4 : 1.25
    const velDrag = Math.exp(-3.4 * dt)
    const returnDrag = Math.exp(-1.5 * dt)

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const s = seeds[i]
      const speedT = t * cfg.speed + s.phase
      const driftX = s.baseX + Math.sin(speedT * 1.1) * s.ampX
      const driftY = s.baseY + Math.cos(speedT * 0.9) * s.ampY
      const driftZ = s.baseZ + Math.sin(speedT * 0.7 + 1.2) * s.ampX

      if (pMoving) {
        const dx = driftX + s.ox - px
        const dz = driftZ + s.oz - pz
        const distSq = dx * dx + dz * dz
        if (distSq > 0.0004 && distSq < 1.1) {
          const dist = Math.sqrt(distSq)
          const push = speedFactor * (1 - dist / 1.05) * dt * 6
          s.vx += (dx / dist) * push
          s.vz += (dz / dist) * push
          s.vy += push * 0.45
        }
      }

      if (
        Math.abs(s.vx) > 0.0005 ||
        Math.abs(s.vy) > 0.0005 ||
        Math.abs(s.vz) > 0.0005 ||
        Math.abs(s.ox) > 0.0005 ||
        Math.abs(s.oy) > 0.0005 ||
        Math.abs(s.oz) > 0.0005
      ) {
        s.ox = (s.ox + s.vx * dt) * returnDrag
        s.oy = (s.oy + s.vy * dt) * returnDrag
        s.oz = (s.oz + s.vz * dt) * returnDrag
        s.vx *= velDrag
        s.vy *= velDrag
        s.vz *= velDrag
      }

      _dummy.position.set(driftX + s.ox, driftY + s.oy, driftZ + s.oz)
      const pulse = 0.7 + 0.35 * Math.sin(t * 2.2 + s.phase)
      _dummy.scale.setScalar(s.scale * pulse)
      _dummy.rotation.set(t * 0.5 + s.phase, t * 0.4, 0)
      _dummy.updateMatrix()
      mesh.setMatrixAt(i, _dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={instancedRef}
      args={[dustGeo, mat, PARTICLE_COUNT]}
      frustumCulled={false}
    />
  )
}

export default memo(AtmosphericParticles)
