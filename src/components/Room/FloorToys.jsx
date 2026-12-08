import { memo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../../store/useStore'
import playerState, { isOnRug } from '../../utils/playerState'
import { ROOM_BOUNDS, ROOM_OBSTACLES } from './PixelPerson/roomNavGrid'
import { emitSound, emitVfxBurst } from '../../utils/eventBus'

// ── Shared Flyweight Geometries & Materials ──
const yarnSphereGeo = new THREE.SphereGeometry(0.075, 16, 14)
const yarnWrapGeo = new THREE.TorusGeometry(0.074, 0.011, 6, 18)
const yarnMatMain = new THREE.MeshStandardMaterial({ color: '#f43f5e', roughness: 0.88 })
const yarnMatWrapA = new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.85 })
const yarnMatWrapB = new THREE.MeshStandardMaterial({ color: '#fda4af', roughness: 0.82 })

const cubeBodyGeo = new THREE.BoxGeometry(0.125, 0.125, 0.125)
const cubeTileGeo = new THREE.BoxGeometry(0.036, 0.036, 0.006)
const cubeBodyMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.45 })
const cubeColors = [
  new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.35 }), // Red
  new THREE.MeshStandardMaterial({ color: '#3b82f6', roughness: 0.35 }), // Blue
  new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.35 }), // Green
  new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.35 }), // Yellow
  new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 }), // White
  new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.35 }), // Orange
]

const FACE_TRANSFORMS = [
  { pos: [0, 0, 0.064], rot: [0, 0, 0], matIdx: 0 },
  { pos: [0, 0, -0.064], rot: [0, Math.PI, 0], matIdx: 1 },
  { pos: [0.064, 0, 0], rot: [0, Math.PI / 2, 0], matIdx: 2 },
  { pos: [-0.064, 0, 0], rot: [0, -Math.PI / 2, 0], matIdx: 3 },
  { pos: [0, 0.064, 0], rot: [-Math.PI / 2, 0, 0], matIdx: 4 },
  { pos: [0, -0.064, 0], rot: [Math.PI / 2, 0, 0], matIdx: 5 },
]

const TILE_OFFSETS = [-0.038, 0, 0.038]
const _toyVfxPos = [0, 0.08, 0]

function bounceToyAgainstRoom(toy, radius, skipCat) {
  const minX = ROOM_BOUNDS.minX + radius
  const maxX = ROOM_BOUNDS.maxX - radius
  const minZ = ROOM_BOUNDS.minZ + radius
  const maxZ = ROOM_BOUNDS.maxZ - radius
  const restitution = 0.65

  if (toy.x < minX) {
    toy.x = minX
    toy.vx = Math.abs(toy.vx) * restitution
  } else if (toy.x > maxX) {
    toy.x = maxX
    toy.vx = -Math.abs(toy.vx) * restitution
  }

  if (toy.z < minZ) {
    toy.z = minZ
    toy.vz = Math.abs(toy.vz) * restitution
  } else if (toy.z > maxZ) {
    toy.z = maxZ
    toy.vz = -Math.abs(toy.vz) * restitution
  }

  for (let i = 0; i < ROOM_OBSTACLES.length; i++) {
    const o = ROOM_OBSTACLES[i]
    if (skipCat && o.id === 'cat') continue
    const closestX = Math.max(o.minX, Math.min(toy.x, o.maxX))
    const closestZ = Math.max(o.minZ, Math.min(toy.z, o.maxZ))
    const dx = toy.x - closestX
    const dz = toy.z - closestZ
    const distSq = dx * dx + dz * dz

    if (distSq < radius * radius) {
      let nx = 0
      let nz = 0
      let push = 0
      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq)
        nx = dx / dist
        nz = dz / dist
        push = radius - dist
      } else {
        nx = 1
        nz = 0
        push = radius
      }
      toy.x += nx * push
      toy.z += nz * push

      const vn = toy.vx * nx + toy.vz * nz
      if (vn < 0) {
        toy.vx -= (1 + restitution) * vn * nx
        toy.vz -= (1 + restitution) * vn * nz
      }
    }
  }
}

function FloorToys() {
  const yarnRef = useRef()
  const cubeRef = useRef()
  const lastSoundRef = useRef(0)
  const lastCatMeowRef = useRef(0)

  const toysRef = useRef([
    { x: 0.85, z: -0.15, vx: 0, vz: 0, radius: 0.075 },
    { x: -0.85, z: 1.15, vx: 0, vz: 0, radius: 0.068 },
  ])

  const nudgeToy = (idx, e) => {
    e.stopPropagation()
    const toy = toysRef.current[idx]
    const dirX = -toy.x * 0.45 + (Math.random() - 0.5) * 0.7
    const dirZ = (0.3 - toy.z) * 0.45 + (Math.random() - 0.5) * 0.7
    const len = Math.max(0.01, Math.hypot(dirX, dirZ))
    const impulse = idx === 0 ? 2.4 : 1.9
    toy.vx += (dirX / len) * impulse
    toy.vz += (dirZ / len) * impulse
    emitSound('ballBounce')
  }

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = clock.elapsedTime
    const mode = useStore.getState().gameMode
    const toys = toysRef.current
    const px = playerState.position.x
    const pz = playerState.position.z
    const pMoving = mode !== 'diorama' && playerState.isMoving
    const pSpeedBoost = playerState.isRunning ? 1.1 : 0

    for (let i = 0; i < toys.length; i++) {
      const toy = toys[i]
      const meshGroup = i === 0 ? yarnRef.current : cubeRef.current
      if (!meshGroup) continue

      // 1. Player foot collision
      const dx = toy.x - px
      const dz = toy.z - pz
      const distSq = dx * dx + dz * dz
      if (pMoving && distSq < 0.34 * 0.34 && distSq > 1e-6) {
        const dist = Math.sqrt(distSq)
        const nx = dx / dist
        const nz = dz / dist
        const kickSpeed = (i === 0 ? 2.35 : 1.85) + pSpeedBoost
        toy.vx = nx * kickSpeed
        toy.vz = nz * kickSpeed
        toy.x = px + nx * 0.35

        if (t - lastSoundRef.current > 0.22) {
          lastSoundRef.current = t
          emitSound('ballBounce')
          _toyVfxPos[0] = toy.x
          _toyVfxPos[1] = 0.08
          _toyVfxPos[2] = toy.z
          emitVfxBurst({
            position: _toyVfxPos,
            color: i === 0 ? '#fb7185' : '#38bdf8',
            type: 'footstep',
            count: 4,
          })
        }
      }

      // 2. Companion Cat playfully bats the yarn ball
      if (i === 0 && mode !== 'diorama' && playerState.catMode !== 'petted') {
        const cdx = toy.x - playerState.catPos.x
        const cdz = toy.z - playerState.catPos.z
        const cDistSq = cdx * cdx + cdz * cdz
        if (cDistSq < 0.28 * 0.28 && cDistSq > 1e-6 && playerState.catMode === 'chase') {
          const cDist = Math.sqrt(cDistSq)
          const nx = cdx / cDist
          const nz = cdz / cDist
          toy.vx = nx * 1.75 + (Math.random() - 0.5) * 0.65
          toy.vz = nz * 1.75 + (Math.random() - 0.5) * 0.65
          if (t - lastSoundRef.current > 0.25) {
            lastSoundRef.current = t
            emitSound('ballBounce')
            _toyVfxPos[0] = toy.x
            _toyVfxPos[1] = 0.1
            _toyVfxPos[2] = toy.z
            emitVfxBurst({ position: _toyVfxPos, color: '#fb7185', type: 'heart', count: 5 })
          }
          if (t - lastCatMeowRef.current > 2.5) {
            lastCatMeowRef.current = t
            emitSound('meow')
          }
        }
      }

      // 3. Idle throttle if toy is resting
      const speedSq = toy.vx * toy.vx + toy.vz * toy.vz
      if (speedSq < 0.00004) {
        if (toy.vx !== 0 || toy.vz !== 0) {
          toy.vx = 0
          toy.vz = 0
        }
      } else {
        toy.x += toy.vx * dt
        toy.z += toy.vz * dt

        bounceToyAgainstRoom(toy, toy.radius, i === 0)

        const onRug = isOnRug(toy.x, toy.z)
        const drag = Math.exp(-(onRug ? 3.2 : 2.1) * dt)
        toy.vx *= drag
        toy.vz *= drag

        const floorY = (onRug ? 0.0072 : 0.002) + toy.radius
        meshGroup.position.set(toy.x, floorY, toy.z)
        meshGroup.rotation.z -= (toy.vx * dt) / toy.radius
        meshGroup.rotation.x += (toy.vz * dt) / toy.radius
      }
    }

    const yarn = toys[0]
    playerState.yarnPos.set(yarn.x, yarn.radius, yarn.z)
    playerState.yarnSpeed = Math.hypot(yarn.vx, yarn.vz)
  })

  return (
    <group>
      {/* ── 1. Cuộn Len Cưng Của Mèo (Kickable & Cat-Chaseable Yarn Ball) ── */}
      <group
        ref={yarnRef}
        position={[0.85, 0.082, -0.15]}
        onClick={(e) => nudgeToy(0, e)}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      >
        <mesh geometry={yarnSphereGeo} material={yarnMatMain} castShadow receiveShadow />
        <mesh rotation={[0.45, 0.3, 0.1]} geometry={yarnWrapGeo} material={yarnMatWrapA} />
        <mesh rotation={[-0.6, 1.1, 0.4]} geometry={yarnWrapGeo} material={yarnMatWrapB} />
        <mesh rotation={[1.2, -0.5, 0.7]} geometry={yarnWrapGeo} material={yarnMatWrapA} />
      </group>

      {/* ── 2. Khối Rubik Mini Trên Sàn (Kickable Mini Rubik's Cube) ── */}
      <group
        ref={cubeRef}
        position={[-0.85, 0.075, 1.15]}
        onClick={(e) => nudgeToy(1, e)}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto'
        }}
      >
        <mesh geometry={cubeBodyGeo} material={cubeBodyMat} castShadow receiveShadow />
        {FACE_TRANSFORMS.map((face, fIdx) => (
          <group key={fIdx} position={face.pos} rotation={face.rot}>
            {TILE_OFFSETS.map((tx) =>
              TILE_OFFSETS.map((ty) => (
                <mesh
                  key={`${tx}_${ty}`}
                  position={[tx, ty, 0]}
                  geometry={cubeTileGeo}
                  material={cubeColors[(fIdx + Math.round((tx + ty) * 25)) % cubeColors.length]}
                />
              ))
            )}
          </group>
        ))}
      </group>
    </group>
  )
}

export default memo(FloorToys)
