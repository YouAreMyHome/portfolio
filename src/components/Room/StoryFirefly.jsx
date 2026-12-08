import { useMemo, useRef, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../../store/useStore'
import { STORY_CHAPTERS, LANDMARK_MAP } from '../../data/explorationData'
import playerState from '../../utils/playerState'
import { emitGameWalkTo, emitSound } from '../../utils/eventBus'

const TRAIL_COUNT = 10
const _dummy = new THREE.Object3D()
const _targetPos = new THREE.Vector3()
const _currentPos = new THREE.Vector3(0.95, 1.15, 1.35)
const _flyColor = new THREE.Color('#fde047')

const coreGeo = new THREE.OctahedronGeometry(0.042, 0)
const wingGeo = new THREE.PlaneGeometry(0.06, 0.025)
const trailGeo = new THREE.OctahedronGeometry(0.018, 0)

function StoryFirefly() {
  const flyRef = useRef()
  const leftWingRef = useRef()
  const rightWingRef = useRef()
  const trailRef = useRef()
  const trailTickRef = useRef(0)

  const gameMode = useStore((state) => state.gameMode)
  const awakenedShards = useStore((state) => state.awakenedShards)
  const collectedShards = useStore((state) => state.collectedShards)
  const roomAwakened = useStore((state) => state.roomAwakened)
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)

  const coreMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#fbbf24',
        emissiveIntensity: 1.55,
        roughness: 0.15,
        toneMapped: false,
      }),
    []
  )

  const wingMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    []
  )

  const trailMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#fde047',
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        toneMapped: false,
      }),
    []
  )

  const trailHistory = useRef(
    Array.from({ length: TRAIL_COUNT }, () => new THREE.Vector3(0.95, 1.15, 1.35))
  )

  const activeMood = isNightMode ? 'night' : lightingPreset || 'morning'
  const nextChapter = useMemo(
    () => STORY_CHAPTERS.find((c) => !collectedShards.includes(c.id)) || null,
    [collectedShards]
  )

  useFrame((state, delta) => {
    if (!flyRef.current || gameMode === 'diorama') return
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime

    // Determine diegetic guide target
    if (roomAwakened || !nextChapter) {
      // Loyal golden familiar orbiting PixelPerson
      _targetPos.set(
        playerState.position.x + Math.cos(t * 1.4) * 0.65,
        1.15 + Math.sin(t * 2.2) * 0.14,
        playerState.position.z + Math.sin(t * 1.4) * 0.65
      )
      _flyColor.set('#c084fc')
    } else if (awakenedShards.includes(nextChapter.id)) {
      // Orbit the materialized shard waiting to be picked up
      _targetPos.set(
        nextChapter.shardPos[0] + Math.cos(t * 2.6) * 0.35,
        nextChapter.shardPos[1] + 0.18 + Math.sin(t * 3.4) * 0.1,
        nextChapter.shardPos[2] + Math.sin(t * 2.6) * 0.35
      )
      _flyColor.set(nextChapter.color)
    } else if (activeMood !== nextChapter.mood) {
      // Flutter by the window to hint changing the room's time/weather
      _targetPos.set(
        -1.65 + Math.sin(t * 1.8) * 0.38,
        1.55 + Math.cos(t * 2.4) * 0.16,
        -3.25 + Math.cos(t * 1.5) * 0.25
      )
      _flyColor.set(nextChapter.color)
    } else {
      // Mood matches! Flutter around the clue object for this chapter
      _targetPos.set(
        nextChapter.guidePos[0] + Math.cos(t * 2.2) * 0.3,
        nextChapter.guidePos[1] + Math.sin(t * 3.0) * 0.12,
        nextChapter.guidePos[2] + Math.sin(t * 2.2) * 0.3
      )
      _flyColor.set(nextChapter.color)
    }

    _currentPos.lerp(_targetPos, 1 - Math.exp(-3.4 * dt))
    flyRef.current.position.copy(_currentPos)
    flyRef.current.rotation.y = t * 2.2

    coreMat.color.lerp(_flyColor, 0.08)
    coreMat.emissive.lerp(_flyColor, 0.08)
    trailMat.color.lerp(_flyColor, 0.08)

    // Rapid wing flutter
    const flap = Math.sin(t * 28.0) * 0.65
    if (leftWingRef.current) leftWingRef.current.rotation.z = flap
    if (rightWingRef.current) rightWingRef.current.rotation.z = -flap

    // Update instanced trail every 2nd frame
    trailTickRef.current = (trailTickRef.current + 1) & 1
    if (trailRef.current && trailTickRef.current === 0) {
      const hist = trailHistory.current
      for (let i = TRAIL_COUNT - 1; i > 0; i--) {
        hist[i].copy(hist[i - 1])
      }
      hist[0].copy(_currentPos)

      for (let i = 0; i < TRAIL_COUNT; i++) {
        const s = (1 - i / TRAIL_COUNT) * 0.9
        _dummy.position.copy(hist[i])
        _dummy.scale.setScalar(s)
        _dummy.updateMatrix()
        trailRef.current.setMatrixAt(i, _dummy.matrix)
      }
      trailRef.current.instanceMatrix.needsUpdate = true
    }
  })

  if (gameMode === 'diorama') return null

  const handleClickFirefly = (e) => {
    e.stopPropagation()
    emitSound('fireflyChime')
    if (!nextChapter) return
    if (awakenedShards.includes(nextChapter.id)) {
      emitGameWalkTo({ x: nextChapter.shardPos[0], z: nextChapter.shardPos[2] })
      return
    }
    if (activeMood !== nextChapter.mood) {
      const winLm = LANDMARK_MAP.window
      if (winLm) emitGameWalkTo({ x: winLm.standPos[0], z: winLm.standPos[1], lookAt: winLm.lookAt })
      return
    }
    const clueLm = LANDMARK_MAP[nextChapter.clueLandmark]
    if (clueLm) {
      emitGameWalkTo({ x: clueLm.standPos[0], z: clueLm.standPos[1], lookAt: clueLm.lookAt })
    }
  }

  return (
    <group>
      <group
        ref={flyRef}
        position={[0.95, 1.15, 1.35]}
        onClick={handleClickFirefly}
        onPointerOver={(e) => {
          e.stopPropagation()
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          document.body.style.cursor = 'auto'
        }}
      >
        <mesh geometry={coreGeo} material={coreMat} />
        <mesh ref={leftWingRef} position={[-0.04, 0.015, 0]} rotation={[-0.4, 0, 0]} geometry={wingGeo} material={wingMat} />
        <mesh ref={rightWingRef} position={[0.04, 0.015, 0]} rotation={[-0.4, 0, 0]} geometry={wingGeo} material={wingMat} />
      </group>

      <instancedMesh
        ref={trailRef}
        args={[trailGeo, trailMat, TRAIL_COUNT]}
        frustumCulled={false}
      />
    </group>
  )
}

export default memo(StoryFirefly)
