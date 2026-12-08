import { useEffect, useRef, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text, Billboard } from '@react-three/drei'
import * as THREE from 'three'
import useStore from '../../store/useStore'
import playerState from '../../utils/playerState'
import { eventBus, APP_EVENTS, emitSound, emitVfxBurst } from '../../utils/eventBus'

const MAX_GHOSTS = 12

// Flyweight Geometries & Translucent Materials
const bodyGeo = new THREE.BoxGeometry(0.22, 0.34, 0.14)
const headGeo = new THREE.BoxGeometry(0.2, 0.2, 0.19)
const eyeGeo = new THREE.BoxGeometry(0.036, 0.036, 0.01)
const ringGeo = new THREE.RingGeometry(0.16, 0.21, 18)

// Flyweight Accessory Geometries & Materials (v3.2)
const glassesGeo = new THREE.BoxGeometry(0.19, 0.042, 0.025)
const hpBandGeo = new THREE.TorusGeometry(0.112, 0.015, 6, 12, Math.PI)
const hpCupGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.028, 10)
const beanieGeo = new THREE.BoxGeometry(0.21, 0.078, 0.2)
const crownGeo = new THREE.CylinderGeometry(0.072, 0.062, 0.055, 6)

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
const ghostGlassMat = new THREE.MeshStandardMaterial({
  color: '#0f172a',
  transparent: true,
  opacity: 0.78,
  roughness: 0.2,
})
const ghostHpMat = new THREE.MeshStandardMaterial({
  color: '#38bdf8',
  transparent: true,
  opacity: 0.78,
  roughness: 0.3,
})
const ghostBeanieMat = new THREE.MeshStandardMaterial({
  color: '#fb923c',
  transparent: true,
  opacity: 0.75,
  roughness: 0.5,
})
const ghostCrownMat = new THREE.MeshStandardMaterial({
  color: '#fbbf24',
  emissive: '#f59e0b',
  emissiveIntensity: 0.7,
  toneMapped: false,
  roughness: 0.25,
})

const GHOST_SLOTS = Array.from({ length: MAX_GHOSTS }, (_, i) => i)

function GhostVisitors() {
  const ghostGroupRefs = useRef([])
  const ghostAvatarRefs = useRef([])
  const ghostBodyRefs = useRef([])
  const ghostNameRefs = useRef([])
  const ghostEmoteRefs = useRef([])
  const ghostGlassesRefs = useRef([])
  const ghostHeadphonesRefs = useRef([])
  const ghostBeanieRefs = useRef([])
  const ghostCrownRefs = useRef([])
  const slotGhostIdsRef = useRef(new Array(MAX_GHOSTS).fill(null))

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

    const unsubCoopSpark = eventBus.on(APP_EVENTS.SOCIAL_COOP_SPARK, (payload) => {
      if (!payload) return
      const px = typeof payload.x === 'number' ? payload.x : playerState.position.x
      const pz = typeof payload.z === 'number' ? payload.z : playerState.position.z
      emitVfxBurst({ position: [px, 0.95, pz], color: '#fb7185', type: 'heart', count: 14 })
      emitVfxBurst({ position: [px, 0.95, pz], color: '#fbbf24', type: 'collect', count: 14 })
      useStore.getState().recordCoopSpark(payload.partnerName)
    })

    return () => {
      mounted = false
      unsubEmote()
      unsubCoopSpark()
      cleanupFn?.()
      document.body.style.cursor = 'auto'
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
          pose: store.isSleeping ? 'sleep' : store.explorePose || 'none',
          xp: store.xp,
          relicsCount: store.collectedIds.length,
          bestSpeedrunMs: store.bestSpeedrunMs,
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

      slotGhostIdsRef.current[slotIdx] = ghost.id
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

      // Pose transform on inner avatar group
      const avatarGrp = ghostAvatarRefs.current[slotIdx]
      if (avatarGrp) {
        if (ghost.pose === 'sleep') {
          avatarGrp.position.y = -0.1
          avatarGrp.rotation.x = 0.55
        } else if (ghost.pose === 'sit_chair' || ghost.pose === 'sit_bed') {
          avatarGrp.position.y = -0.09
          avatarGrp.rotation.x = 0
        } else if (ghost.pose === 'pet_cat') {
          avatarGrp.position.y = -0.05
          avatarGrp.rotation.x = 0.22
        } else {
          avatarGrp.position.y = 0
          avatarGrp.rotation.x = 0
        }
      }

      const bodyMesh = ghostBodyRefs.current[slotIdx]
      if (bodyMesh) {
        const targetMat = GHOST_BODY_MATS[ghost.flannel] || GHOST_BODY_MATS.navy
        if (bodyMesh.material !== targetMat) {
          bodyMesh.material = targetMat
        }
      }

      // Accessory visibility
      const acc = ghost.accessory || 'none'
      if (ghostGlassesRefs.current[slotIdx]) {
        ghostGlassesRefs.current[slotIdx].visible = acc === 'glasses'
      }
      if (ghostHeadphonesRefs.current[slotIdx]) {
        ghostHeadphonesRefs.current[slotIdx].visible = acc === 'headphones'
      }
      if (ghostBeanieRefs.current[slotIdx]) {
        ghostBeanieRefs.current[slotIdx].visible = acc === 'beanie'
      }
      if (ghostCrownRefs.current[slotIdx]) {
        ghostCrownRefs.current[slotIdx].visible = acc === 'crown'
      }

      // Floating nameplate
      const nameText = ghostNameRefs.current[slotIdx]
      if (nameText && nameText.text !== ghost.name) {
        nameText.text = ghost.name || 'Explorer'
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
      slotGhostIdsRef.current[i] = null
      const grp = ghostGroupRefs.current[i]
      if (grp && grp.visible) {
        grp.visible = false
      }
    }
  })

  const handleGhostClick = (idx, e) => {
    e.stopPropagation()
    const ghostId = slotGhostIdsRef.current[idx]
    const ghost = ghostId ? realtimeModRef.current?.remoteGhosts.get(ghostId) : null
    if (!ghost) return
    emitSound('click')
    eventBus.emit(APP_EVENTS.SOCIAL_VISITOR_SELECT, { ...ghost })
  }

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
          onClick={(e) => handleGhostClick(idx, e)}
          onPointerOver={(e) => {
            e.stopPropagation()
            document.body.style.cursor = 'pointer'
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto'
          }}
        >
          <mesh
            position={[0, 0.015, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            geometry={ringGeo}
            material={ghostRingMat}
          />
          <group ref={(el) => (ghostAvatarRefs.current[idx] = el)}>
            <mesh
              ref={(el) => (ghostBodyRefs.current[idx] = el)}
              position={[0, 0.34, 0]}
              geometry={bodyGeo}
              material={GHOST_BODY_MATS.navy}
            />
            <mesh position={[0, 0.65, 0]} geometry={headGeo} material={ghostHeadMat} />
            <mesh position={[-0.045, 0.66, 0.098]} geometry={eyeGeo} material={ghostEyeMat} />
            <mesh position={[0.045, 0.66, 0.098]} geometry={eyeGeo} material={ghostEyeMat} />

            {/* Accessories */}
            <mesh
              ref={(el) => (ghostGlassesRefs.current[idx] = el)}
              position={[0, 0.66, 0.103]}
              geometry={glassesGeo}
              material={ghostGlassMat}
              visible={false}
            />
            <group ref={(el) => (ghostHeadphonesRefs.current[idx] = el)} visible={false}>
              <mesh position={[0, 0.72, 0]} geometry={hpBandGeo} material={ghostHpMat} />
              <mesh
                position={[-0.112, 0.66, 0]}
                rotation={[0, 0, Math.PI / 2]}
                geometry={hpCupGeo}
                material={ghostHpMat}
              />
              <mesh
                position={[0.112, 0.66, 0]}
                rotation={[0, 0, Math.PI / 2]}
                geometry={hpCupGeo}
                material={ghostHpMat}
              />
            </group>
            <mesh
              ref={(el) => (ghostBeanieRefs.current[idx] = el)}
              position={[0, 0.76, 0]}
              geometry={beanieGeo}
              material={ghostBeanieMat}
              visible={false}
            />
            <mesh
              ref={(el) => (ghostCrownRefs.current[idx] = el)}
              position={[0, 0.79, 0]}
              geometry={crownGeo}
              material={ghostCrownMat}
              visible={false}
            />
          </group>

          {/* Floating Nameplate */}
          <Billboard position={[0, 0.92, 0]} follow={true}>
            <Text
              ref={(el) => (ghostNameRefs.current[idx] = el)}
              fontSize={0.08}
              color="#e2e8f0"
              outlineWidth={0.012}
              outlineColor="#0f172a"
              anchorX="center"
              anchorY="middle"
            >
              Explorer
            </Text>
          </Billboard>

          {/* Floating Emote Bubble */}
          <Billboard position={[0, 1.15, 0]} follow={true}>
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
