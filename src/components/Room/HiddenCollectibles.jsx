import { useRef, memo, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../../store/useStore'
import { HIDDEN_COLLECTIBLES } from '../../data/explorationData'
import { geometryPool } from './pools/GeometryPool'
import { emitGameWalkTo, emitSound } from '../../utils/eventBus'
import playerState from '../../utils/playerState'

// Shared glowing emissive materials per collectible (Flyweight)
const _collectibleMats = new Map()
function getCollectibleMat(color) {
  let mat = _collectibleMats.get(color)
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.35,
      roughness: 0.2,
      metalness: 0.45,
      transparent: true,
      opacity: 0.95,
    })
    _collectibleMats.set(color, mat)
  }
  return mat
}

const _ringMat = new THREE.MeshBasicMaterial({
  color: '#fef08a',
  transparent: true,
  opacity: 0.38,
  side: THREE.DoubleSide,
  depthWrite: false,
})

function RelicVisual({ shape, mat }) {
  const accentMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#ffffff',
        emissiveIntensity: 1.1,
        roughness: 0.25,
      }),
    []
  )

  if (shape === 'floppy') {
    return (
      <group>
        <mesh geometry={geometryPool.getBox(0.14, 0.14, 0.03)} material={mat} />
        <mesh position={[0, 0.03, 0.018]} geometry={geometryPool.getBox(0.08, 0.05, 0.01)} material={accentMat} />
      </group>
    )
  }
  if (shape === 'disc') {
    return (
      <group rotation={[Math.PI / 3, 0, 0]}>
        <mesh geometry={geometryPool.getCylinder(0.08, 0.08, 0.018, 12)} material={mat} />
        <mesh geometry={geometryPool.getCylinder(0.025, 0.025, 0.022, 8)} material={accentMat} />
      </group>
    )
  }
  if (shape === 'duck') {
    return (
      <group>
        <mesh position={[0, -0.02, 0]} geometry={geometryPool.getBox(0.11, 0.08, 0.13)} material={mat} />
        <mesh position={[0, 0.05, 0.03]} geometry={geometryPool.getBox(0.08, 0.07, 0.08)} material={mat} />
        <mesh position={[0, 0.04, 0.08]} geometry={geometryPool.getBox(0.04, 0.025, 0.03)} material={accentMat} />
      </group>
    )
  }
  if (shape === 'key') {
    return (
      <group rotation={[0, 0, Math.PI / 4]}>
        <mesh position={[0, 0.04, 0]} geometry={geometryPool.getCylinder(0.04, 0.04, 0.02, 10)} material={mat} />
        <mesh position={[0, -0.04, 0]} geometry={geometryPool.getBox(0.024, 0.11, 0.02)} material={mat} />
        <mesh position={[0.025, -0.07, 0]} geometry={geometryPool.getBox(0.035, 0.02, 0.02)} material={mat} />
      </group>
    )
  }
  if (shape === 'star' || shape === 'origami') {
    return (
      <group rotation={[0.4, 0, 0.4]}>
        <mesh geometry={geometryPool.getBox(0.11, 0.11, 0.11)} material={mat} />
        <mesh rotation={[0, Math.PI / 4, Math.PI / 4]} geometry={geometryPool.getBox(0.11, 0.11, 0.11)} material={mat} />
      </group>
    )
  }
  return (
    <group>
      <mesh geometry={geometryPool.getBox(0.12, 0.13, 0.04)} material={mat} />
      <mesh position={[0, 0.01, 0.024]} geometry={geometryPool.getBox(0.08, 0.06, 0.01)} material={accentMat} />
    </group>
  )
}

function HiddenCollectibles() {
  const collectedIds = useStore((state) => state.collectedIds)
  const gameMode = useStore((state) => state.gameMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const isNightMode = useStore((state) => state.isNightMode)
  const itemRefs = useRef([])

  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const remaining = useMemo(
    () => HIDDEN_COLLECTIBLES.filter((c) => !collectedIds.includes(c.id)),
    [collectedIds]
  )

  useFrame((state) => {
    if (remaining.length === 0) return
    const t = state.clock.elapsedTime
    const radarBoost = t - playerState.radarPulseTime < 3.0

    for (let i = 0; i < remaining.length; i++) {
      const grp = itemRefs.current[i]
      const item = remaining[i]
      if (!grp || !item) continue

      grp.position.y = item.pos[1] + Math.sin(t * 2.6 + i * 1.1) * 0.06
      grp.rotation.y = t * 1.6 + i

      const weatherMatch =
        item.condition === 'always' ||
        item.condition === activePreset ||
        radarBoost
      const targetScale = weatherMatch ? 1.0 : 0.65
      grp.scale.setScalar(THREE.MathUtils.lerp(grp.scale.x, targetScale, 0.1))
    }
  })

  if (remaining.length === 0 || gameMode === 'diorama') return null

  return (
    <group>
      {remaining.map((item, idx) => {
        const mat = getCollectibleMat(item.color)
        return (
          <group
            key={item.id}
            ref={(el) => (itemRefs.current[idx] = el)}
            position={item.pos}
            onClick={(e) => {
              e.stopPropagation()
              if (useStore.getState().gameMode !== 'explore') return
              emitSound('click')
              emitGameWalkTo({ x: item.pos[0], z: item.pos[2] })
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
            <RelicVisual shape={item.shape} mat={mat} />
            <mesh
              position={[0, -item.pos[1] + 0.018, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              geometry={geometryPool.getCircle(0.16, 16)}
              material={_ringMat}
            />
          </group>
        )
      })}
    </group>
  )
}

export default memo(HiddenCollectibles)
