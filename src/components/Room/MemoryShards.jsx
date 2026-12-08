import { useMemo, useRef, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../../store/useStore'
import { STORY_CHAPTERS } from '../../data/explorationData'
import playerState from '../../utils/playerState'

const crystalGeo = new THREE.OctahedronGeometry(0.16, 0)
const orbitRingGeo = new THREE.TorusGeometry(0.24, 0.012, 8, 28)
const floorHaloGeo = new THREE.CircleGeometry(0.32, 24)

const _matCache = new Map()
function getShardMat(color) {
  let m = _matCache.get(color)
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.5,
      roughness: 0.15,
      metalness: 0.35,
      transparent: true,
      opacity: 0.96,
    })
    _matCache.set(color, m)
  }
  return m
}

const ringMat = new THREE.MeshBasicMaterial({
  color: '#fef08a',
  transparent: true,
  opacity: 0.85,
  toneMapped: false,
})

const haloMat = new THREE.MeshBasicMaterial({
  color: '#fef08a',
  transparent: true,
  opacity: 0.28,
  side: THREE.DoubleSide,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
})

function MemoryShards() {
  const awakenedShards = useStore((state) => state.awakenedShards)
  const collectedShards = useStore((state) => state.collectedShards)
  const gameMode = useStore((state) => state.gameMode)

  const shardRefs = useRef({})
  const ringRefs = useRef({})
  // Track shards currently mid-flight toward the player: { [id]: { t, startPos } }
  const absorbingRef = useRef({})

  const activeShards = useMemo(
    () =>
      STORY_CHAPTERS.filter(
        (c) => awakenedShards.includes(c.id) && !collectedShards.includes(c.id)
      ),
    [awakenedShards, collectedShards]
  )

  useFrame((state, delta) => {
    if (activeShards.length === 0) return
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    const px = playerState.position.x
    const py = playerState.position.y + 0.65
    const pz = playerState.position.z

    for (let i = 0; i < activeShards.length; i++) {
      const ch = activeShards[i]
      const grp = shardRefs.current[ch.id]
      const ring = ringRefs.current[ch.id]
      if (!grp) continue

      const abs = absorbingRef.current[ch.id]
      if (abs) {
        abs.t = Math.min(1, abs.t + dt * 2.1)
        const p = abs.t
        const ease = p * p * (3 - 2 * p)
        const arcY = Math.sin(p * Math.PI) * 0.65
        grp.position.set(
          THREE.MathUtils.lerp(abs.sx, px, ease),
          THREE.MathUtils.lerp(abs.sy, py, ease) + arcY,
          THREE.MathUtils.lerp(abs.sz, pz, ease)
        )
        grp.rotation.y += dt * 10
        grp.scale.setScalar(1 - ease * 0.65)
        if (p >= 1) {
          delete absorbingRef.current[ch.id]
          useStore.getState().collectShard(ch.id)
        }
      } else {
        grp.position.set(
          ch.shardPos[0],
          ch.shardPos[1] + Math.sin(t * 2.6 + i) * 0.09,
          ch.shardPos[2]
        )
        grp.rotation.y = t * 1.4 + i
        grp.rotation.z = Math.sin(t * 1.8 + i) * 0.14
        if (ring) {
          ring.rotation.x = Math.PI / 2.6 + Math.sin(t * 1.5) * 0.25
          ring.rotation.y = -t * 1.9
        }

        // Check proximity pickup
        const dist = Math.hypot(px - ch.shardPos[0], pz - ch.shardPos[2])
        if (gameMode !== 'diorama' && dist < 0.85) {
          absorbingRef.current[ch.id] = {
            t: 0,
            sx: grp.position.x,
            sy: grp.position.y,
            sz: grp.position.z,
          }
        }
      }
    }
  })

  if (activeShards.length === 0) return null

  return (
    <group>
      {activeShards.map((ch) => (
        <group key={ch.id}>
          <group
            ref={(el) => (shardRefs.current[ch.id] = el)}
            position={ch.shardPos}
            onClick={(e) => {
              e.stopPropagation()
              if (!absorbingRef.current[ch.id]) {
                absorbingRef.current[ch.id] = {
                  t: 0,
                  sx: ch.shardPos[0],
                  sy: ch.shardPos[1],
                  sz: ch.shardPos[2],
                }
              }
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              document.body.style.cursor = 'pointer'
            }}
            onPointerOut={(e) => {
              e.stopPropagation()
              document.body.style.cursor = 'auto'
            }}
          >
            <mesh geometry={crystalGeo} material={getShardMat(ch.color)} />
            <mesh
              ref={(el) => (ringRefs.current[ch.id] = el)}
              geometry={orbitRingGeo}
              material={ringMat}
            />
          </group>

          <mesh
            position={[ch.shardPos[0], 0.015, ch.shardPos[2]]}
            rotation={[-Math.PI / 2, 0, 0]}
            geometry={floorHaloGeo}
            material={haloMat}
          />
        </group>
      ))}
    </group>
  )
}

export default memo(MemoryShards)
