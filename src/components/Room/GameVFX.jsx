import { useEffect, useLayoutEffect, useMemo, useRef, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { eventBus, APP_EVENTS } from '../../utils/eventBus'

const POOL_SIZE = 64
const _dummy = new THREE.Object3D()
const _tmpColor = new THREE.Color()

const vfxGeo = new THREE.BoxGeometry(0.036, 0.036, 0.036)

function GameVFX() {
  const instancedRef = useRef()

  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.92,
        toneMapped: false,
      }),
    []
  )

  const particlesRef = useRef(
    Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      size: 1,
      r: 1,
      g: 1,
      b: 1,
    }))
  )

  useLayoutEffect(() => {
    const mesh = instancedRef.current
    if (!mesh) return
    _tmpColor.set('#ffffff')
    for (let i = 0; i < POOL_SIZE; i++) {
      mesh.setColorAt(i, _tmpColor)
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [])

  useEffect(() => {
    const unsub = eventBus.on(APP_EVENTS.GAME_VFX_BURST, (payload) => {
      if (!payload || !payload.position) return
      const [px, py, pz] = payload.position
      const type = payload.type || 'discover'
      const count = Math.min(24, payload.count || 10)
      _tmpColor.set(payload.color || '#38bdf8')

      const pool = particlesRef.current
      let spawned = 0
      for (let i = 0; i < POOL_SIZE && spawned < count; i++) {
        const p = pool[i]
        if (p.active) continue

        p.active = true
        p.x = px + (Math.random() - 0.5) * 0.12
        p.y = py + Math.random() * 0.08
        p.z = pz + (Math.random() - 0.5) * 0.12

        if (type === 'footstep') {
          p.vx = (Math.random() - 0.5) * 0.35
          p.vy = 0.25 + Math.random() * 0.3
          p.vz = (Math.random() - 0.5) * 0.35
          p.maxLife = 0.35
          p.size = 0.65
        } else if (type === 'jump') {
          const angle = (spawned / count) * Math.PI * 2
          p.vx = Math.cos(angle) * 0.9
          p.vy = 0.35 + Math.random() * 0.3
          p.vz = Math.sin(angle) * 0.9
          p.maxLife = 0.42
          p.size = 0.85
        } else if (type === 'heart') {
          p.vx = (Math.random() - 0.5) * 0.5
          p.vy = 0.9 + Math.random() * 0.6
          p.vz = (Math.random() - 0.5) * 0.5
          p.maxLife = 0.85
          p.size = 1.0
        } else {
          const angle = Math.random() * Math.PI * 2
          const spd = 0.8 + Math.random() * 1.4
          p.vx = Math.cos(angle) * spd
          p.vy = 1.1 + Math.random() * 1.5
          p.vz = Math.sin(angle) * spd
          p.maxLife = 0.75 + Math.random() * 0.25
          p.size = 1.15
        }

        p.life = p.maxLife
        p.r = _tmpColor.r
        p.g = _tmpColor.g
        p.b = _tmpColor.b
        spawned++
      }
    })

    return unsub
  }, [])

  useFrame((_, delta) => {
    const mesh = instancedRef.current
    if (!mesh) return

    const dt = Math.min(delta, 0.05)
    const pool = particlesRef.current
    let activeIdx = 0

    for (let i = 0; i < POOL_SIZE; i++) {
      const p = pool[i]
      if (!p.active) continue

      p.life -= dt
      if (p.life <= 0) {
        p.active = false
        continue
      }

      p.x += p.vx * dt
      p.y += p.vy * dt
      p.z += p.vz * dt
      p.vy -= 2.4 * dt

      const t = p.life / p.maxLife
      _dummy.position.set(p.x, Math.max(0.02, p.y), p.z)
      _dummy.rotation.set(t * 4, t * 3, 0)
      _dummy.scale.setScalar(p.size * t)
      _dummy.updateMatrix()

      mesh.setMatrixAt(activeIdx, _dummy.matrix)
      _tmpColor.setRGB(p.r, p.g, p.b)
      mesh.setColorAt(activeIdx, _tmpColor)
      activeIdx++
    }

    if (activeIdx > 0) {
      mesh.visible = true
      mesh.count = activeIdx
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    } else if (mesh.visible) {
      mesh.count = 0
      mesh.visible = false
    }
  })

  return (
    <instancedMesh
      ref={instancedRef}
      args={[vfxGeo, mat, POOL_SIZE]}
      visible={false}
      frustumCulled={false}
    />
  )
}

export default memo(GameVFX)
