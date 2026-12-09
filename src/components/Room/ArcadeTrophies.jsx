import { useRef, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../../store/useStore'

// Shared Flyweight Geometries & Materials for 3D Mini Arcade Trophies
const baseGeo = new THREE.CylinderGeometry(0.032, 0.038, 0.022, 12)
const trimGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.006, 12)
const voxSmallGeo = new THREE.BoxGeometry(0.018, 0.018, 0.018)
const voxTinyGeo = new THREE.BoxGeometry(0.012, 0.012, 0.012)
const paddleGeo = new THREE.BoxGeometry(0.01, 0.044, 0.012)
const ballGeo = new THREE.SphereGeometry(0.008, 8, 8)
const brickGeo = new THREE.BoxGeometry(0.022, 0.01, 0.014)
const goldOctGeo = new THREE.OctahedronGeometry(0.022, 0)

const obsidianMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4, metalness: 0.5 })
const brassMat = new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.88, roughness: 0.24 })

const snakeMat = new THREE.MeshStandardMaterial({
  color: '#4ade80',
  emissive: '#22c55e',
  emissiveIntensity: 1.15,
  roughness: 0.3,
})
const pongMat = new THREE.MeshStandardMaterial({
  color: '#22d3ee',
  emissive: '#06b6d4',
  emissiveIntensity: 1.2,
  roughness: 0.25,
})
const pongBallMat = new THREE.MeshStandardMaterial({
  color: '#ffffff',
  emissive: '#38bdf8',
  emissiveIntensity: 1.4,
})
const dinoMat = new THREE.MeshStandardMaterial({
  color: '#f97316',
  emissive: '#ea580c',
  emissiveIntensity: 1.1,
  roughness: 0.35,
})
const tetrisMat = new THREE.MeshStandardMaterial({
  color: '#a855f7',
  emissive: '#9333ea',
  emissiveIntensity: 1.2,
  roughness: 0.25,
})
const breakoutMat = new THREE.MeshStandardMaterial({
  color: '#f472b6',
  emissive: '#ec4899',
  emissiveIntensity: 1.2,
  roughness: 0.25,
})
const invadersMat = new THREE.MeshStandardMaterial({
  color: '#38bdf8',
  emissive: '#0284c7',
  emissiveIntensity: 1.25,
  roughness: 0.25,
})
const goldCoreMat = new THREE.MeshStandardMaterial({
  color: '#fbbf24',
  emissive: '#f59e0b',
  emissiveIntensity: 1.3,
  metalness: 0.9,
  roughness: 0.15,
})
const eyeMat = new THREE.MeshBasicMaterial({ color: '#fef08a' })

const TROPHY_SLOTS = [
  { id: 'snake', x: -0.22 },
  { id: 'pong', x: -0.132 },
  { id: 'dino', x: -0.044 },
  { id: 'tetris', x: 0.044 },
  { id: 'breakout', x: 0.132 },
  { id: 'invaders', x: 0.22 },
]

function ArcadeTrophies({ position = [0, 0, 0] }) {
  const unlockedTrophies = useStore((state) => state.unlockedTrophies)
  const goldenRigUnlocked = useStore((state) => state.goldenRigUnlocked)
  const figurineRefs = useRef([])
  const goldCoreRef = useRef()

  useFrame((state) => {
    const t = state.clock.elapsedTime
    for (let i = 0; i < figurineRefs.current.length; i++) {
      const ref = figurineRefs.current[i]
      if (!ref) continue
      ref.rotation.y = t * 0.9 + i * 0.8
      ref.position.y = 0.042 + Math.sin(t * 2.2 + i * 1.1) * 0.005
    }
    if (goldCoreRef.current) {
      goldCoreRef.current.rotation.y = -t * 1.2
      goldCoreRef.current.position.y = 0.048 + Math.sin(t * 2.6) * 0.006
    }
  })

  if ((!unlockedTrophies || unlockedTrophies.length === 0) && !goldenRigUnlocked) return null

  return (
    <group position={position}>
      {TROPHY_SLOTS.map((slot, idx) => {
        if (!unlockedTrophies.includes(slot.id)) return null
        return (
          <group key={slot.id} position={[slot.x, 0, 0]}>
            <mesh position={[0, 0.011, 0]} geometry={baseGeo} material={obsidianMat} castShadow />
            <mesh position={[0, 0.023, 0]} geometry={trimGeo} material={brassMat} />

            <group ref={(el) => (figurineRefs.current[idx] = el)} position={[0, 0.042, 0]}>
              {slot.id === 'snake' && (
                <group>
                  <mesh position={[-0.01, -0.006, 0.01]} geometry={voxSmallGeo} material={snakeMat} />
                  <mesh position={[0.008, -0.006, 0.01]} geometry={voxSmallGeo} material={snakeMat} />
                  <mesh position={[0.008, -0.006, -0.008]} geometry={voxSmallGeo} material={snakeMat} />
                  <mesh position={[-0.006, 0.012, -0.004]} geometry={voxSmallGeo} material={snakeMat} />
                  <mesh position={[-0.006, 0.026, 0.008]} geometry={voxSmallGeo} material={snakeMat} />
                  <mesh position={[-0.011, 0.03, 0.017]} geometry={voxTinyGeo} material={eyeMat} />
                  <mesh position={[-0.001, 0.03, 0.017]} geometry={voxTinyGeo} material={eyeMat} />
                </group>
              )}

              {slot.id === 'pong' && (
                <group>
                  <mesh position={[-0.019, 0.014, 0]} geometry={paddleGeo} material={pongMat} />
                  <mesh position={[0.019, 0.018, 0]} geometry={paddleGeo} material={pongMat} />
                  <mesh position={[0, 0.016, 0]} geometry={ballGeo} material={pongBallMat} />
                </group>
              )}

              {slot.id === 'dino' && (
                <group>
                  <mesh position={[0, 0.002, 0]} geometry={voxSmallGeo} material={dinoMat} />
                  <mesh position={[0, 0.018, 0.006]} geometry={voxSmallGeo} material={dinoMat} />
                  <mesh position={[0.006, 0.034, 0.012]} geometry={voxSmallGeo} material={dinoMat} />
                  <mesh position={[0, -0.012, -0.014]} geometry={voxTinyGeo} material={dinoMat} />
                  <mesh position={[-0.006, -0.012, 0.004]} geometry={voxTinyGeo} material={dinoMat} />
                  <mesh position={[0.006, -0.012, 0.004]} geometry={voxTinyGeo} material={dinoMat} />
                  <mesh position={[0.012, 0.038, 0.016]} geometry={voxTinyGeo} material={eyeMat} />
                </group>
              )}

              {slot.id === 'tetris' && (
                <group>
                  <mesh position={[-0.018, 0.005, 0]} geometry={voxSmallGeo} material={tetrisMat} />
                  <mesh position={[0, 0.005, 0]} geometry={voxSmallGeo} material={tetrisMat} />
                  <mesh position={[0.018, 0.005, 0]} geometry={voxSmallGeo} material={tetrisMat} />
                  <mesh position={[0, 0.023, 0]} geometry={voxSmallGeo} material={tetrisMat} />
                </group>
              )}

              {slot.id === 'breakout' && (
                <group>
                  <mesh position={[-0.012, 0.024, 0]} geometry={brickGeo} material={breakoutMat} />
                  <mesh position={[0.012, 0.024, 0]} geometry={brickGeo} material={pongMat} />
                  <mesh position={[0, 0.036, 0]} geometry={brickGeo} material={tetrisMat} />
                  <mesh position={[0, 0.001, 0]} rotation={[0, 0, Math.PI / 2]} geometry={paddleGeo} material={pongMat} />
                  <mesh position={[0.01, 0.013, 0]} geometry={ballGeo} material={pongBallMat} />
                </group>
              )}

              {slot.id === 'invaders' && (
                <group>
                  <mesh position={[0, 0.012, 0]} geometry={voxSmallGeo} material={invadersMat} />
                  <mesh position={[-0.016, 0.012, 0]} geometry={voxTinyGeo} material={invadersMat} />
                  <mesh position={[0.016, 0.012, 0]} geometry={voxTinyGeo} material={invadersMat} />
                  <mesh position={[-0.01, 0.026, 0]} geometry={voxTinyGeo} material={invadersMat} />
                  <mesh position={[0.01, 0.026, 0]} geometry={voxTinyGeo} material={invadersMat} />
                  <mesh position={[-0.006, 0.014, 0.011]} geometry={voxTinyGeo} material={eyeMat} />
                  <mesh position={[0.006, 0.014, 0.011]} geometry={voxTinyGeo} material={eyeMat} />
                </group>
              )}
            </group>
          </group>
        )
      })}

      {/* Act II Central Golden Architect Core Pedestal */}
      {goldenRigUnlocked && (
        <group position={[0, 0, -0.07]}>
          <mesh position={[0, 0.011, 0]} geometry={baseGeo} material={obsidianMat} castShadow />
          <mesh position={[0, 0.023, 0]} geometry={trimGeo} material={brassMat} />
          <mesh ref={goldCoreRef} position={[0, 0.048, 0]} geometry={goldOctGeo} material={goldCoreMat} />
        </group>
      )}
    </group>
  )
}

export default memo(ArcadeTrophies)
