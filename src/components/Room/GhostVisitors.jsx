import { useEffect, useRef, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text, Billboard } from '@react-three/drei'
import * as THREE from 'three'
import useStore from '../../store/useStore'
import playerState from '../../utils/playerState'
import { eventBus, APP_EVENTS } from '../../utils/eventBus'

const MAX_GHOSTS = 12

// Flyweight Geometries & Translucent Materials
const bodyGeo = new THREE.BoxGeometry(0.22, 0.34, 0.14)
const headGeo = new THREE.BoxGeometry(0.2, 0.2, 0.19)
const eyeGeo = new THREE.BoxGeometry(0.036, 0.036, 0.01)
const ringGeo = new THREE.RingGeometry(0.16, 0.21, 18)

const GHOST_BODY_MATS = {
  navy: new THREE.MeshStandardMaterial({ color: '#38bdf8', transparent: true, opacity: 0.52, roughness: 0.3 }),
  sage: new THREE.MeshStandardMaterial({ color: '#4ade80', transparent: true, opacity: 0.52, roughness: 0.3 }),
  terracotta: new THREE.MeshStandardMaterial({ color: '#fb923c', transparent: true, opacity: 0.52, roughness: 0.3 }),
  charcoal: new THREE.MeshStandardMaterial({ color: '#94a3b8', transparent: true, opacity: 0.52, roughness: 0.3 }),
  lavender: new THREE.MeshStandardMaterial({ color: '#c084fc', transparent: true, opacity: 0.52, roughness: 0.3 }),
}
const ghostHeadMat = new THREE.MeshStandardMaterial({
  color: '#e0f2fe',
  transparent: true,
  opacity: 0.62,
  roughness: 0.25,
})
const ghostEyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' })
const ghostRingMat = new THREE.MeshBasicMaterial({
  color: '#38bdf8',
  transparent: true,
  opacity: 0.38,
  depthWrite: false,
})

const GHOST_SLOTS = Array.from({ length: MAX_GHOSTS }, (_, i) => i)

function GhostVisitors() {
  const ghostGroupRefs = useRef([])
  const ghostBodyRefs = useRef([])
  const ghostEmoteRefs = useRef([])
  const selfEmoteBillRef = useRef()
  const selfEmoteTextRef = useRef()
  const selfEmoteStateRef = useRef({ emoji: '', expiresAt: 0 })

  const realtimeModRef = useRef(null)
  const lastSyncRef = useRef(0)

  useEffect(() => {
    let cleanupFn = null
    let mounted = true

    import('../../services/realtimeService')
      .then((mod) => {
        if (!mounted) return
        realtimeModRef.current = mod
        cleanupFn = mod.realtimeService.connect({
          onStatusChange: (cloudStatus) => useStore.getState().setCloudMeta({ cloudStatus }),
          onOnlineCountChange: (onlineCount) => useStore.getState().setCloudMeta({ onlineCount }),
        })
      })
      .catch(() => {})

    const unsubEmote = eventBus.on(APP_EVENTS.SOCIAL_EMOTE, (payload) => {
      if (!payload || !payload.emoji) return
      selfEmoteStateRef.current.emoji = payload.emoji
      selfEmoteStateRef.current.expiresAt = Date.now() + 2600
      if (selfEmoteTextRef.current) {
        selfEmoteTextRef.current.text = payload.emoji
      }
    })

    return () => {
      mounted = false
      unsubEmote()
      cleanupFn?.()
    }
  }, [])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    const nowMs = Date.now()

    // 1. Local Player Floating Emote Bubble
    if (selfEmoteBillRef.current && selfEmoteTextRef.current) {
      const em = selfEmoteStateRef.current
      if (em.expiresAt > nowMs) {
        const life = (em.expiresAt - nowMs) / 2600
        selfEmoteBillRef.current.visible = true
        selfEmoteBillRef.current.position.set(
          playerState.position.x,
          1.38 + (1 - life) * 0.25 + Math.sin(t * 5) * 0.025,
          playerState.position.z
        )
        const scale = 0.22 * (life > 0.85 ? (1 - life) / 0.15 : 1)
        selfEmoteTextRef.current.scale.setScalar(Math.max(0.05, scale))
        selfEmoteTextRef.current.material.opacity = Math.min(1, life * 1.4)
      } else {
        selfEmoteBillRef.current.visible = false
      }
    }

    // 2. Broadcast Local Move & Animate Remote Ghosts
    const mod = realtimeModRef.current
    if (!mod) return

    const store = useStore.getState()
    if (mod.realtimeService.status === 'live') {
      if (playerState.isMoving || nowMs - lastSyncRef.current > 1500) {
        lastSyncRef.current = nowMs
        mod.realtimeService.broadcastMove({
          x: playerState.position.x,
          z: playerState.position.z,
          rotY: playerState.rotationY,
          flannel: store.avatarFlannel,
          accessory: store.avatarAccessory,
        })
      }
    }

    const ghostsMap = mod.remoteGhosts
    let slotIdx = 0

    for (const ghost of ghostsMap.values()) {
      if (slotIdx >= MAX_GHOSTS) break
      const grp = ghostGroupRefs.current[slotIdx]
      if (!grp) {
        slotIdx++
        continue
      }

      grp.visible = true
      ghost.x = THREE.MathUtils.lerp(ghost.x, ghost.targetX, Math.min(1, dt * 8))
      ghost.z = THREE.MathUtils.lerp(ghost.z, ghost.targetZ, Math.min(1, dt * 8))

      let diff = (ghost.targetRotY - ghost.rotY) % (Math.PI * 2)
      if (diff > Math.PI) diff -= Math.PI * 2
      if (diff < -Math.PI) diff += Math.PI * 2
      ghost.rotY += diff * Math.min(1, dt * 8)

      const hoverY = 0.06 + Math.sin(t * 2.6 + slotIdx * 1.3) * 0.03
      grp.position.set(ghost.x, hoverY, ghost.z)
      grp.rotation.y = ghost.rotY

      const bodyMesh = ghostBodyRefs.current[slotIdx]
      if (bodyMesh) {
        const targetMat = GHOST_BODY_MATS[ghost.flannel] || GHOST_BODY_MATS.navy
        if (bodyMesh.material !== targetMat) {
          bodyMesh.material = targetMat
        }
      }

      const emText = ghostEmoteRefs.current[slotIdx]
      if (emText) {
        if (ghost.emote && ghost.emoteUntil > nowMs) {
          emText.visible = true
          emText.text = ghost.emote
          emText.material.opacity = Math.min(1, (ghost.emoteUntil - nowMs) / 700)
        } else {
          emText.visible = false
        }
      }

      slotIdx++
    }

    for (let i = slotIdx; i < MAX_GHOSTS; i++) {
      const grp = ghostGroupRefs.current[i]
      if (grp && grp.visible) {
        grp.visible = false
      }
    }
  })

  return (
    <group>
      {/* Floating Emote above Local Player */}
      <Billboard ref={selfEmoteBillRef} visible={false} follow={true}>
        <Text
          ref={selfEmoteTextRef}
          fontSize={1}
          anchorX="center"
          anchorY="middle"
          material-transparent
          material-opacity={1}
        >
          👋
        </Text>
      </Billboard>

      {/* Remote Translucent Ghost Visitors */}
      {GHOST_SLOTS.map((idx) => (
        <group
          key={idx}
          ref={(el) => (ghostGroupRefs.current[idx] = el)}
          visible={false}
        >
          <mesh
            position={[0, 0.015, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            geometry={ringGeo}
            material={ghostRingMat}
          />
          <mesh
            ref={(el) => (ghostBodyRefs.current[idx] = el)}
            position={[0, 0.34, 0]}
            geometry={bodyGeo}
            material={GHOST_BODY_MATS.navy}
          />
          <mesh position={[0, 0.65, 0]} geometry={headGeo} material={ghostHeadMat} />
          <mesh position={[-0.045, 0.66, 0.098]} geometry={eyeGeo} material={ghostEyeMat} />
          <mesh position={[0.045, 0.66, 0.098]} geometry={eyeGeo} material={ghostEyeMat} />
          <Billboard position={[0, 1.05, 0]} follow={true}>
            <Text
              ref={(el) => (ghostEmoteRefs.current[idx] = el)}
              fontSize={0.22}
              anchorX="center"
              anchorY="middle"
              material-transparent
              material-opacity={0.95}
              visible={false}
            >
              👋
            </Text>
          </Billboard>
        </group>
      ))}
    </group>
  )
}

export default memo(GhostVisitors)
