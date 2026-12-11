import React, { useRef, useMemo, useState, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import useStore from '../../store/useStore'
import { useSounds } from '../../utils/useSounds'
import playerState from '../../utils/playerState'

// Rug play boundary for Smart Companion Cat AI
const RUG_ZONE = { minX: -1.3, maxX: 1.3, minZ: -0.75, maxZ: 1.3 }
const clampRugX = (x) => Math.max(RUG_ZONE.minX, Math.min(RUG_ZONE.maxX, x))
const clampRugZ = (z) => Math.max(RUG_ZONE.minZ, Math.min(RUG_ZONE.maxZ, z))

const CatVoxel = React.memo(function CatVoxel({ position, args, material, rotation = [0, 0, 0] }) {
  return (
    <RoundedBox
      position={position}
      args={args}
      rotation={rotation}
      radius={0.02}
      smoothness={2}
      castShadow
      receiveShadow
    >
      <primitive object={material} />
    </RoundedBox>
  )
})

// Bảng màu lấy từ ảnh Pixel Art mẫu
const PIXEL_CAT_COLORS = {
  furDark: '#4B5563',   // Xám xanh đậm (Lưng/Đầu)
  furLight: '#9CA3AF',  // Xám sáng (Highlight)
  white: '#F3F4F6',     // Trắng (Mõm, Chân, Bụng)
  nose: '#F472B6',      // Hồng (Mũi)
  innerEar: '#FBCFE8',  // Hồng nhạt (Trong tai)
  closedEye: '#1F2937'  // Màu mắt nhắm
}

const CAT_PALETTES = {
  tuxedo: {
    fur: PIXEL_CAT_COLORS.furDark,
    white: PIXEL_CAT_COLORS.white,
    nose: PIXEL_CAT_COLORS.nose,
    innerEar: PIXEL_CAT_COLORS.innerEar,
  },
  ginger: {
    fur: '#d97706',
    white: '#fef3c7',
    nose: '#fb7185',
    innerEar: '#fed7aa',
  },
  calico: {
    fur: '#78350f',
    white: '#fff7ed',
    nose: '#f472b6',
    innerEar: '#fde68a',
  },
  snow: {
    fur: '#cbd5e1',
    white: '#ffffff',
    nose: '#f472b6',
    innerEar: '#fbcfe8',
  },
}

// Component Zzz bubble khi mèo ngủ
function ZzzBubble({ delay = 0, basePosition = [0, 0, 0] }) {
  const ref = useRef()
  
  useFrame((state) => {
    const t = state.clock.elapsedTime + delay
    if (ref.current) {
      const cycle = (t * 0.5) % 3
      ref.current.position.y = basePosition[1] + cycle * 0.16
      ref.current.position.x = basePosition[0] + Math.sin(t * 1.8) * 0.02
      
      const opacity = cycle < 0.4 ? cycle * 2.5 : cycle > 2.4 ? (3 - cycle) * 1.6 : 1
      ref.current.material.opacity = opacity * 0.75
      
      const scale = 0.03 + cycle * 0.012
      ref.current.scale.set(scale, scale, scale)
    }
  })
  
  return (
    <Text
      ref={ref}
      position={basePosition}
      fontSize={1}
      color="#a855f7"
      anchorX="center"
      anchorY="middle"
      material-transparent
      material-opacity={0.8}
    >
      z
    </Text>
  )
}

function Cat({ homePosition = [0.3, 0.007, 0.5], catScale = 0.8, ...props }) {
  const moverRef = useRef()
  const breathRef = useRef()
  const bodyRef = useRef()
  const spineRef = useRef()
  const headRef = useRef()
  const leftEarRef = useRef()
  const rightEarRef = useRef()
  const standRef = useRef(0)
  const loafHaunchRef = useRef()
  const neckRef = useRef()
  const loafPawsRef = useRef()
  const standLegsRef = useRef()
  const flLegRef = useRef()
  const frLegRef = useRef()
  const blLegRef = useRef()
  const brLegRef = useRef()
  const tailBaseRef = useRef()
  const tailMidRef = useRef()
  const tailTipRef = useRef()
  const lastMeowRef = useRef(0)
  const aiStateRef = useRef('sleep')
  const awakeTimerRef = useRef(0)
  const trotPhaseRef = useRef(0)
  const initializedRef = useRef(false)
  const prevLaserRef = useRef({ x: 0, z: 0, init: false })
  const laserSpeedRef = useRef(0)
  const [isAwake, setIsAwake] = useState(false)

  const characterAction = useStore((state) => state.characterAction)
  const hoveredObject = useStore((state) => state.hoveredObject)
  const catPetTotal = useStore((state) => state.catPetTotal)
  const catTheme = useStore((state) => state.catTheme)
  const hasEnteredRoom = useStore((state) => state.hasEnteredRoom)
  const { playSound } = useSounds()

  const prevPetTotalRef = useRef(catPetTotal)
  useEffect(() => {
    if (catPetTotal > prevPetTotalRef.current) {
      prevPetTotalRef.current = catPetTotal
      if (useStore.getState().gameMode !== 'diorama') {
        awakeTimerRef.current = 24
        aiStateRef.current = 'follow'
        setIsAwake(true)
      }
    }
  }, [catPetTotal])

  const isBeingPet = characterAction === 'petting_cat'
  const isHovered = hoveredObject === 'cat'

  // Vật liệu tối ưu
  const materials = useMemo(() => ({
    fur: new THREE.MeshStandardMaterial({ color: PIXEL_CAT_COLORS.furDark, roughness: 0.8 }),
    white: new THREE.MeshStandardMaterial({ color: PIXEL_CAT_COLORS.white, roughness: 0.75 }),
    nose: new THREE.MeshStandardMaterial({ color: PIXEL_CAT_COLORS.nose, roughness: 0.4 }),
    innerEar: new THREE.MeshStandardMaterial({ color: PIXEL_CAT_COLORS.innerEar, roughness: 0.5 }),
    eye: new THREE.MeshBasicMaterial({ color: PIXEL_CAT_COLORS.closedEye }),
    happyEye: new THREE.MeshBasicMaterial({ color: '#f43f5e' }),
  }), [])

  useEffect(() => {
    const pal = CAT_PALETTES[catTheme] || CAT_PALETTES.tuxedo
    materials.fur.color.set(pal.fur)
    materials.white.color.set(pal.white)
    materials.nose.color.set(pal.nose)
    materials.innerEar.color.set(pal.innerEar)
  }, [catTheme, materials])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    const storeState = useStore.getState()
    const gameMode = storeState.gameMode

    if (moverRef.current && !initializedRef.current) {
      initializedRef.current = true
      moverRef.current.position.set(homePosition[0], homePosition[1], homePosition[2])
      playerState.catPos.copy(moverRef.current.position)
    }

    let isTrotting = false
    let desiredYaw = moverRef.current ? moverRef.current.rotation.y : 0

    if (moverRef.current) {
      const catPos = moverRef.current.position
      if (gameMode === 'diorama') {
        catPos.x = THREE.MathUtils.lerp(catPos.x, homePosition[0], dt * 5)
        catPos.y = homePosition[1]
        catPos.z = THREE.MathUtils.lerp(catPos.z, homePosition[2], dt * 5)
        desiredYaw = 0
        aiStateRef.current = isBeingPet ? 'petted' : 'sleep'
        if (isAwake) setIsAwake(false)
      } else if (isBeingPet) {
        aiStateRef.current = 'petted'
        const dx = playerState.position.x - catPos.x
        const dz = playerState.position.z - catPos.z
        if (dx * dx + dz * dz > 0.002) {
          desiredYaw = Math.atan2(dx, dz)
        }
        catPos.y = homePosition[1]
        if (!isAwake) setIsAwake(true)
      } else {
        const yarnInRug =
          playerState.yarnPos.x >= RUG_ZONE.minX - 0.1 &&
          playerState.yarnPos.x <= RUG_ZONE.maxX + 0.1 &&
          playerState.yarnPos.z >= RUG_ZONE.minZ - 0.1 &&
          playerState.yarnPos.z <= RUG_ZONE.maxZ + 0.1

        let targetCatY = homePosition[1]

        if (storeState.catLaserMode && playerState.laserActive) {
          aiStateRef.current = 'chase'
          awakeTimerRef.current = Math.max(awakeTimerRef.current, 16)
          if (!isAwake) setIsAwake(true)

          const tx = clampRugX(playerState.laserPos.x)
          const tz = clampRugZ(playerState.laserPos.z)
          if (prevLaserRef.current.init) {
            const instVel = Math.hypot(tx - prevLaserRef.current.x, tz - prevLaserRef.current.z) / Math.max(dt, 0.008)
            laserSpeedRef.current = THREE.MathUtils.lerp(laserSpeedRef.current, instVel, Math.min(1, dt * 10))
          } else {
            prevLaserRef.current.init = true
          }
          prevLaserRef.current.x = tx
          prevLaserRef.current.z = tz

          const chaseSpeed = THREE.MathUtils.clamp(1.25 + laserSpeedRef.current * 0.35, 1.25, 2.35)
          const dx = tx - catPos.x
          const dz = tz - catPos.z
          const dist = Math.hypot(dx, dz)
          if (dist > 0.14) {
            const step = Math.min(dist, chaseSpeed * dt)
            catPos.x += (dx / dist) * step
            catPos.z += (dz / dist) * step
            trotPhaseRef.current = (trotPhaseRef.current + step * 17) % (Math.PI * 2)
            desiredYaw = Math.atan2(dx, dz)
            isTrotting = true
          } else {
            if (dist > 0.02) desiredYaw = Math.atan2(dx, dz)
            targetCatY = homePosition[1] + Math.abs(Math.sin(t * 10)) * 0.08
          }
        } else if (playerState.yarnSpeed > 0.25 && yarnInRug) {
          prevLaserRef.current.init = false
          laserSpeedRef.current = 0
          aiStateRef.current = 'chase'
          awakeTimerRef.current = Math.max(awakeTimerRef.current, 14)
          if (!isAwake) setIsAwake(true)

          const tx = clampRugX(playerState.yarnPos.x)
          const tz = clampRugZ(playerState.yarnPos.z)
          const dx = tx - catPos.x
          const dz = tz - catPos.z
          const dist = Math.hypot(dx, dz)
          if (dist > 0.14) {
            const step = Math.min(dist, 1.15 * dt)
            catPos.x += (dx / dist) * step
            catPos.z += (dz / dist) * step
            trotPhaseRef.current = (trotPhaseRef.current + step * 14) % (Math.PI * 2)
            desiredYaw = Math.atan2(dx, dz)
            isTrotting = true
          }
        } else if (awakeTimerRef.current > 0) {
          awakeTimerRef.current = Math.max(0, awakeTimerRef.current - dt)
          aiStateRef.current = 'follow'
          const playerDistToRug = Math.hypot(playerState.position.x, playerState.position.z - 0.3)
          if (playerDistToRug <= 2.4) {
            const dx = playerState.position.x - catPos.x
            const dz = playerState.position.z - catPos.z
            const dist = Math.hypot(dx, dz)
            if (dist > 0.72) {
              const targetX = clampRugX(playerState.position.x - (dx / dist) * 0.62)
              const targetZ = clampRugZ(playerState.position.z - (dz / dist) * 0.62)
              const mx = targetX - catPos.x
              const mz = targetZ - catPos.z
              const mDist = Math.hypot(mx, mz)
              if (mDist > 0.08) {
                const step = Math.min(mDist, 0.92 * dt)
                catPos.x += (mx / mDist) * step
                catPos.z += (mz / mDist) * step
                trotPhaseRef.current = (trotPhaseRef.current + step * 13) % (Math.PI * 2)
                desiredYaw = Math.atan2(mx, mz)
                isTrotting = true
              }
            } else if (dist > 0.05) {
              desiredYaw = Math.atan2(dx, dz)
            }
          }
        } else {
          const hx = homePosition[0] - catPos.x
          const hz = homePosition[2] - catPos.z
          const hDist = Math.hypot(hx, hz)
          if (hDist > 0.06) {
            aiStateRef.current = 'return'
            const step = Math.min(hDist, 0.75 * dt)
            catPos.x += (hx / hDist) * step
            catPos.z += (hz / hDist) * step
            trotPhaseRef.current = (trotPhaseRef.current + step * 11) % (Math.PI * 2)
            desiredYaw = Math.atan2(hx, hz)
            isTrotting = true
          } else {
            catPos.x = homePosition[0]
            catPos.z = homePosition[2]
            desiredYaw = 0
            aiStateRef.current = 'sleep'
            if (isAwake) setIsAwake(false)
          }
        }

        catPos.y = targetCatY
      }

      let yawDiff = (desiredYaw - moverRef.current.rotation.y) % (Math.PI * 2)
      if (yawDiff > Math.PI) yawDiff -= Math.PI * 2
      if (yawDiff < -Math.PI) yawDiff += Math.PI * 2
      moverRef.current.rotation.y += yawDiff * Math.min(1, dt * 8)

      playerState.catPos.copy(catPos)
      playerState.catMode = aiStateRef.current
    }

    const standTarget = !isBeingPet && gameMode !== 'diorama' && (isTrotting || isAwake) ? 1 : 0
    standRef.current = THREE.MathUtils.lerp(standRef.current, standTarget, Math.min(1, dt * 7))
    const s = standRef.current
    const trotBob = isTrotting ? Math.abs(Math.sin(trotPhaseRef.current)) * 0.028 * s : 0

    if (bodyRef.current) {
      bodyRef.current.position.set(0, THREE.MathUtils.lerp(0.12, 0.27, s) + trotBob, THREE.MathUtils.lerp(-0.1, -0.04, s))
      bodyRef.current.scale.set(
        THREE.MathUtils.lerp(1, 0.82, s),
        THREE.MathUtils.lerp(1, 0.92, s),
        THREE.MathUtils.lerp(1, 1.15, s)
      )
      bodyRef.current.rotation.z = isTrotting ? Math.sin(trotPhaseRef.current) * 0.05 * s : 0
      bodyRef.current.rotation.x = isTrotting ? Math.cos(trotPhaseRef.current * 2) * 0.035 * s : 0
    }
    if (loafHaunchRef.current) {
      const haunchScale = Math.max(0.001, 1 - s)
      loafHaunchRef.current.scale.setScalar(haunchScale)
      loafHaunchRef.current.visible = s < 0.88
    }
    if (neckRef.current) {
      neckRef.current.scale.setScalar(Math.max(0.001, s))
      neckRef.current.visible = s > 0.08
    }
    if (headRef.current) {
      headRef.current.position.set(0, THREE.MathUtils.lerp(0.16, 0.36, s) + trotBob * 0.5, THREE.MathUtils.lerp(0.22, 0.25, s))
    }
    if (loafPawsRef.current) {
      loafPawsRef.current.scale.setScalar(Math.max(0.001, 1 - s))
      loafPawsRef.current.visible = s < 0.92
    }
    if (standLegsRef.current) {
      standLegsRef.current.scale.set(1, Math.max(0.001, s), 1)
      standLegsRef.current.visible = s > 0.05
    }
    if (s > 0.05) {
      const stride = isTrotting ? Math.sin(trotPhaseRef.current) : 0
      const swingA = stride * 0.58
      const swingB = -stride * 0.58
      const liftA = isTrotting ? Math.max(0, -stride) * 0.035 : 0
      const liftB = isTrotting ? Math.max(0, stride) * 0.035 : 0
      if (flLegRef.current) {
        flLegRef.current.rotation.x = THREE.MathUtils.lerp(flLegRef.current.rotation.x, swingA, dt * 14)
        flLegRef.current.position.y = 0.22 + liftA
      }
      if (brLegRef.current) {
        brLegRef.current.rotation.x = THREE.MathUtils.lerp(brLegRef.current.rotation.x, swingA, dt * 14)
        brLegRef.current.position.y = 0.22 + liftA
      }
      if (frLegRef.current) {
        frLegRef.current.rotation.x = THREE.MathUtils.lerp(frLegRef.current.rotation.x, swingB, dt * 14)
        frLegRef.current.position.y = 0.22 + liftB
      }
      if (blLegRef.current) {
        blLegRef.current.rotation.x = THREE.MathUtils.lerp(blLegRef.current.rotation.x, swingB, dt * 14)
        blLegRef.current.position.y = 0.22 + liftB
      }
    }
    if (tailBaseRef.current) {
      tailBaseRef.current.position.set(
        THREE.MathUtils.lerp(0.2, 0, s),
        THREE.MathUtils.lerp(0.05, 0.30, s) + trotBob * 0.5,
        THREE.MathUtils.lerp(-0.1, -0.26, s)
      )
    }

    if (isBeingPet) {
      // ─── CHU KỲ VUỐT VE TƯƠNG TÁC ĐỒNG BỘ (Synced Petting Cycle: T = 2.4s) ───
      const petCycle = (t * 0.416) % 1.0 // 0 -> 1 tương ứng chu kỳ tay người vuốt từ đầu xuống đuôi

      // 1. Phản xạ đầu mèo: Nâng đầu lên dụi vào bàn tay khi tay ở vùng đầu (petCycle < 0.35)
      if (headRef.current) {
        const headNudge = Math.sin(Math.max(0, 1 - petCycle * 2.8) * Math.PI)
        const targetHeadX = -0.22 - headNudge * 0.14
        const targetHeadZ = 0.10 + Math.sin(t * 3.5) * 0.04
        const targetHeadY = Math.sin(t * 2.2) * 0.06

        headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, targetHeadX, dt * 9)
        headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, targetHeadZ, dt * 8)
        headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, targetHeadY, dt * 7)
      }

      // 2. Tai mèo: Cụp nhẹ và giật rung nhè nhẹ khi sướng
      if (leftEarRef.current && rightEarRef.current) {
        const earTwitch = Math.sin(t * 14.0) * 0.03
        leftEarRef.current.rotation.z = THREE.MathUtils.lerp(leftEarRef.current.rotation.z, -0.15 + earTwitch, dt * 8)
        rightEarRef.current.rotation.z = THREE.MathUtils.lerp(rightEarRef.current.rotation.z, 0.15 - earTwitch, dt * 8)
      }

      // 3. Phản xạ cột sống (Spine Arch Wave): Lưng mèo gồ lên đón bàn tay vuốt qua (petCycle 0.2 -> 0.75)
      if (spineRef.current) {
        const spineWave = Math.sin(Math.max(0, Math.min(1, (petCycle - 0.15) / 0.55)) * Math.PI)
        const targetSpineY = spineWave * 0.038
        const targetSpineRotX = Math.sin(petCycle * Math.PI * 2) * 0.06
        spineRef.current.position.y = THREE.MathUtils.lerp(spineRef.current.position.y, targetSpineY, dt * 9)
        spineRef.current.rotation.x = THREE.MathUtils.lerp(spineRef.current.rotation.x, targetSpineRotX, dt * 8)
      }

      // 4. Đuôi mèo: Chuyển động sóng uốn lượn 3 tầng (Multi-harmonic serpentine wave)
      const tailWave1 = Math.sin(t * 4.5)
      const tailWave2 = Math.cos(t * 4.5)
      if (tailBaseRef.current) {
        tailBaseRef.current.rotation.y = THREE.MathUtils.lerp(tailBaseRef.current.rotation.y, tailWave1 * 0.45, dt * 10)
        tailBaseRef.current.rotation.x = THREE.MathUtils.lerp(tailBaseRef.current.rotation.x, -0.32 + tailWave2 * 0.12, dt * 8)
        tailBaseRef.current.rotation.z = THREE.MathUtils.lerp(tailBaseRef.current.rotation.z, 0, dt * 8)
      }
      if (tailMidRef.current) {
        tailMidRef.current.rotation.x = THREE.MathUtils.lerp(tailMidRef.current.rotation.x, 0, dt * 10)
        tailMidRef.current.rotation.y = THREE.MathUtils.lerp(tailMidRef.current.rotation.y, Math.sin(t * 4.5 + 0.8) * 0.5, dt * 12)
        tailMidRef.current.rotation.z = THREE.MathUtils.lerp(tailMidRef.current.rotation.z, Math.cos(t * 4.5) * 0.25, dt * 10)
      }
      if (tailTipRef.current) {
        tailTipRef.current.rotation.y = THREE.MathUtils.lerp(tailTipRef.current.rotation.y, Math.sin(t * 4.5 + 1.6) * 0.65, dt * 14)
      }

      // 5. Tiếng gừ gừ (Purring resonance): rung lồng ngực tần số cao biên độ cực nhỏ
      if (breathRef.current) {
        const purrVibe = Math.sin(t * 26.0) * 0.012
        breathRef.current.scale.y = 1 + purrVibe + Math.sin(t * 3.0) * 0.02
        breathRef.current.position.y = Math.sin(t * 26.0) * 0.002
      }

      // 6. Phát tiếng meow ngọt ngào chu kỳ ~5s
      const now = Date.now()
      if (now - lastMeowRef.current > 4800) {
        lastMeowRef.current = now
        playSound('meow')
      }
    } else if (isTrotting || isAwake) {
      // ─── TRẠNG THÁI ĐỨNG 4 CHÂN & CHẠY LŨN CŨN THEO CHÂN CHỦ NHÂN ───
      if (headRef.current) {
        headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, -0.06 + Math.sin(t * 3) * 0.03, dt * 6)
        headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, isHovered ? state.pointer.x * 0.35 : 0, dt * 6)
        headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, 0, dt * 6)
      }
      if (leftEarRef.current && rightEarRef.current) {
        leftEarRef.current.rotation.z = THREE.MathUtils.lerp(leftEarRef.current.rotation.z, -0.06, dt * 6)
        rightEarRef.current.rotation.z = THREE.MathUtils.lerp(rightEarRef.current.rotation.z, 0.06, dt * 6)
      }
      if (spineRef.current) {
        spineRef.current.position.y = THREE.MathUtils.lerp(spineRef.current.position.y, 0, dt * 8)
        spineRef.current.rotation.x = THREE.MathUtils.lerp(spineRef.current.rotation.x, 0, dt * 6)
      }
      if (tailBaseRef.current) {
        tailBaseRef.current.rotation.x = THREE.MathUtils.lerp(tailBaseRef.current.rotation.x, -1.05, dt * 7)
        tailBaseRef.current.rotation.y = THREE.MathUtils.lerp(tailBaseRef.current.rotation.y, Math.PI, dt * 8)
        tailBaseRef.current.rotation.z = THREE.MathUtils.lerp(tailBaseRef.current.rotation.z, Math.sin(t * 5.2) * 0.25, dt * 8)
      }
      if (tailMidRef.current) {
        tailMidRef.current.rotation.x = THREE.MathUtils.lerp(tailMidRef.current.rotation.x, -0.32, dt * 8)
        tailMidRef.current.rotation.y = THREE.MathUtils.lerp(tailMidRef.current.rotation.y, Math.sin(t * 5.2 + 0.7) * 0.18, dt * 8)
        tailMidRef.current.rotation.z = THREE.MathUtils.lerp(tailMidRef.current.rotation.z, 0, dt * 6)
      }
      if (tailTipRef.current) {
        tailTipRef.current.rotation.y = THREE.MathUtils.lerp(tailTipRef.current.rotation.y, Math.sin(t * 5.2 + 1.4) * 0.24, dt * 8)
      }
      if (breathRef.current) {
        breathRef.current.scale.y = 1 + Math.sin(t * 3.0) * 0.02
        breathRef.current.position.y = 0
      }
    } else {
      prevLaserRef.current.init = false
      laserSpeedRef.current = 0
      const isRainyRest = storeState.lightingPreset === 'rainy'
      const isMusicGrooving = Boolean(storeState.isRecordPlaying)

      // ─── TRẠNG THÁI NẰM NGỦ BÌNH YÊN / CUỘN TRÒN NGÀY MƯA / NHÚN NHẠC LO-FI ───
      if (headRef.current) {
        const musicBob = isMusicGrooving ? Math.sin(t * 5.6) * 0.055 : 0
        const targetHeadX = isHovered
          ? -0.16 - state.pointer.y * 0.18
          : (isRainyRest ? 0.19 : 0.08) + musicBob
        const targetHeadY = isHovered
          ? state.pointer.x * 0.45
          : isMusicGrooving
            ? Math.sin(t * 2.8) * 0.09
            : 0
        const targetHeadZ = isHovered ? -state.pointer.x * 0.12 : 0
        headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, targetHeadX, dt * 6)
        headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, targetHeadZ, dt * 5)
        headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, targetHeadY, dt * 5)
      }
      if (leftEarRef.current && rightEarRef.current) {
        const earTarget = isHovered
          ? -0.14
          : isMusicGrooving
            ? Math.sin(t * 5.6) * 0.06
            : 0
        leftEarRef.current.rotation.z = THREE.MathUtils.lerp(leftEarRef.current.rotation.z, earTarget, dt * 6)
        rightEarRef.current.rotation.z = THREE.MathUtils.lerp(rightEarRef.current.rotation.z, -earTarget, dt * 6)
      }
      if (spineRef.current) {
        spineRef.current.position.y = THREE.MathUtils.lerp(spineRef.current.position.y, 0, dt * 5)
        spineRef.current.rotation.x = THREE.MathUtils.lerp(spineRef.current.rotation.x, 0, dt * 5)
      }
      if (tailBaseRef.current) {
        const tailBaseTargetY = isRainyRest
          ? 0.34
          : isMusicGrooving
            ? Math.sin(t * 2.8) * 0.14
            : Math.sin(t * 1.0) * 0.08
        tailBaseRef.current.rotation.y = THREE.MathUtils.lerp(tailBaseRef.current.rotation.y, tailBaseTargetY, dt * 4)
        tailBaseRef.current.rotation.x = THREE.MathUtils.lerp(tailBaseRef.current.rotation.x, 0, dt * 4)
        tailBaseRef.current.rotation.z = THREE.MathUtils.lerp(tailBaseRef.current.rotation.z, 0, dt * 6)
      }
      if (tailMidRef.current) {
        tailMidRef.current.rotation.x = THREE.MathUtils.lerp(tailMidRef.current.rotation.x, 0, dt * 6)
        tailMidRef.current.rotation.y = THREE.MathUtils.lerp(
          tailMidRef.current.rotation.y,
          isRainyRest ? 0.42 : 0,
          dt * 4
        )
        tailMidRef.current.rotation.z = THREE.MathUtils.lerp(tailMidRef.current.rotation.z, 0, dt * 4)
      }
      if (tailTipRef.current) {
        tailTipRef.current.rotation.y = THREE.MathUtils.lerp(
          tailTipRef.current.rotation.y,
          isMusicGrooving ? Math.sin(t * 5.6) * 0.32 : 0,
          dt * 6
        )
      }
      if (breathRef.current) {
        const breathRate = isRainyRest ? 1.15 : 1.6
        const breathAmp = isRainyRest ? 0.045 : 0.035
        breathRef.current.scale.y = 1 + Math.sin(t * breathRate) * breathAmp
        breathRef.current.position.y = Math.sin(t * breathRate) * 0.004
      }
    }
  })

  return (
    <group ref={moverRef} {...props}>
      <group scale={catScale}>
        <group ref={breathRef}>
          {/* === 1. PHẦN THÂN (BODY) - Co giãn linh hoạt giữa nằm cuộn & đứng 4 chân === */}
          <group ref={bodyRef} position={[0, 0.12, -0.1]}>
            <group ref={spineRef}>
              {/* Lưng & Khung thân chính */}
              <CatVoxel position={[0, 0, 0]} args={[0.35, 0.22, 0.4]} material={materials.fur} />
              <group ref={loafHaunchRef} position={[0.18, -0.05, 0.1]}>
                <CatVoxel position={[0, 0, 0]} args={[0.1, 0.12, 0.2]} material={materials.fur} />
              </group>
              {/* Bụng trắng */}
              <CatVoxel position={[-0.05, -0.08, 0]} args={[0.25, 0.05, 0.3]} material={materials.white} />
            </group>
          </group>

          {/* === 2. PHẦN ĐẦU (HEAD) - Tương tác ngước lên dụi tay === */}
          <group ref={headRef} position={[0, 0.16, 0.22]} rotation={[0.08, 0, 0]}>
            <group ref={neckRef} position={[0, -0.08, -0.04]} visible={false}>
              <CatVoxel position={[0, 0, 0]} args={[0.14, 0.12, 0.12]} material={materials.fur} />
            </group>
            <CatVoxel position={[0, 0.05, 0]} args={[0.28, 0.24, 0.24]} material={materials.fur} />
            <CatVoxel position={[0, -0.04, 0.13]} args={[0.16, 0.08, 0.04]} material={materials.white} />
            <CatVoxel position={[0, -0.02, 0.155]} args={[0.04, 0.03, 0.02]} material={materials.nose} />

            {/* Mắt mèo: Cong hình cánh cung vui sướng khi được vuốt ve */}
            {isBeingPet ? (
              <>
                <CatVoxel position={[-0.07, 0.025, 0.126]} args={[0.055, 0.015, 0.01]} rotation={[0, 0, 0.25]} material={materials.happyEye} />
                <CatVoxel position={[0.07, 0.025, 0.126]} args={[0.055, 0.015, 0.01]} rotation={[0, 0, -0.25]} material={materials.happyEye} />
              </>
            ) : isHovered || isAwake ? (
              <>
                <CatVoxel position={[-0.07, 0.025, 0.126]} args={[0.04, 0.04, 0.01]} material={materials.eye} />
                <CatVoxel position={[0.07, 0.025, 0.126]} args={[0.04, 0.04, 0.01]} material={materials.eye} />
              </>
            ) : (
              <>
                <CatVoxel position={[-0.07, 0.02, 0.125]} args={[0.06, 0.01, 0.01]} rotation={[0, 0, 0.1]} material={materials.eye} />
                <CatVoxel position={[0.07, 0.02, 0.125]} args={[0.06, 0.01, 0.01]} rotation={[0, 0, -0.1]} material={materials.eye} />
              </>
            )}

            {/* Tai trái có khớp rung */}
            <group ref={leftEarRef} position={[-0.09, 0.18, 0]}>
              <CatVoxel position={[0, 0, 0]} args={[0.08, 0.08, 0.04]} material={materials.fur} />
              <CatVoxel position={[0, 0.06, 0]} args={[0.04, 0.04, 0.04]} material={materials.fur} />
              <CatVoxel position={[0, 0, 0.025]} args={[0.04, 0.04, 0.01]} material={materials.innerEar} />
            </group>

            {/* Tai phải có khớp rung */}
            <group ref={rightEarRef} position={[0.09, 0.18, 0]}>
              <CatVoxel position={[0, 0, 0]} args={[0.08, 0.08, 0.04]} material={materials.fur} />
              <CatVoxel position={[0, 0.06, 0]} args={[0.04, 0.04, 0.04]} material={materials.fur} />
              <CatVoxel position={[0, 0, 0.025]} args={[0.04, 0.04, 0.01]} material={materials.innerEar} />
            </group>
          </group>

          {/* === 3A. CHÂN NẰM CUỘN TRÒN (Loaf Paws - Thu lại khi mèo đứng dậy) === */}
          <group ref={loafPawsRef} position={[0, 0.05, 0.38]}>
            <CatVoxel position={[-0.06, 0, 0]} args={[0.1, 0.08, 0.12]} material={materials.white} />
            <CatVoxel position={[0.06, 0, 0]} args={[0.1, 0.08, 0.12]} material={materials.white} />
          </group>

          {/* === 3B. 4 CHÂN ĐỨNG KHỚP NỐI (Standing Quadruped Legs - Diagonal Trot Gait) === */}
          <group ref={standLegsRef} scale={[1, 0.001, 1]} visible={false}>
            <group ref={flLegRef} position={[-0.105, 0.22, 0.12]}>
              <CatVoxel position={[0, -0.08, 0]} args={[0.075, 0.16, 0.08]} material={materials.fur} />
              <CatVoxel position={[0, -0.185, 0.015]} args={[0.08, 0.07, 0.105]} material={materials.white} />
            </group>
            <group ref={frLegRef} position={[0.105, 0.22, 0.12]}>
              <CatVoxel position={[0, -0.08, 0]} args={[0.075, 0.16, 0.08]} material={materials.fur} />
              <CatVoxel position={[0, -0.185, 0.015]} args={[0.08, 0.07, 0.105]} material={materials.white} />
            </group>
            <group ref={blLegRef} position={[-0.105, 0.22, -0.19]}>
              <CatVoxel position={[0, -0.08, 0]} args={[0.075, 0.16, 0.08]} material={materials.fur} />
              <CatVoxel position={[0, -0.185, 0.015]} args={[0.08, 0.07, 0.105]} material={materials.white} />
            </group>
            <group ref={brLegRef} position={[0.105, 0.22, -0.19]}>
              <CatVoxel position={[0, -0.08, 0]} args={[0.075, 0.16, 0.08]} material={materials.fur} />
              <CatVoxel position={[0, -0.185, 0.015]} args={[0.08, 0.07, 0.105]} material={materials.white} />
            </group>
          </group>

          {/* === 4. ĐUÔI (TAIL) - Khớp nối 3 tầng uốn lượn mềm mại === */}
          <group ref={tailBaseRef} position={[0.2, 0.05, -0.1]}>
            <CatVoxel position={[0, 0, 0]} args={[0.06, 0.06, 0.14]} rotation={[0, 0.4, 0]} material={materials.fur} />
            <group ref={tailMidRef} position={[0.04, 0.01, 0.11]}>
              <CatVoxel position={[0, 0, 0]} args={[0.055, 0.055, 0.14]} rotation={[0, 0.8, 0]} material={materials.fur} />
              <group ref={tailTipRef} position={[0.03, 0.01, 0.10]}>
                <CatVoxel position={[0, 0, 0]} args={[0.05, 0.05, 0.09]} rotation={[0, 0.9, 0]} material={materials.white} />
              </group>
            </group>
          </group>
        </group>

        {/* === 5. HIỆU ỨNG TƯƠNG TÁC (Zzz khi ngủ sau khi vào phòng, Trái tim ♥ & Nốt nhạc ♪ khi được vuốt ve) === */}
        {isBeingPet ? (
          <group position={[0.05, 0.42, 0.2]}>
            <PurrFloatingEffects />
          </group>
        ) : hasEnteredRoom && !isHovered && !isAwake ? (
          <group position={[0.15, 0.35, 0.25]}>
            <ZzzBubble delay={0} basePosition={[0, 0, 0]} />
            <ZzzBubble delay={1} basePosition={[0.08, 0.05, 0]} />
            <ZzzBubble delay={2} basePosition={[0.16, 0.1, 0]} />
          </group>
        ) : null}
      </group>
    </group>
  )
}

// Hiệu ứng trái tim và nốt nhạc bay lên uyển chuyển khi được vuốt ve
function PurrFloatingEffects() {
  const pRef1 = useRef()
  const pRef2 = useRef()
  const pRef3 = useRef()

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (pRef1.current) {
      const c = (t * 0.75) % 2.0
      pRef1.current.position.y = c * 0.28
      pRef1.current.position.x = Math.sin(t * 2.8) * 0.05
      pRef1.current.material.opacity = c < 0.35 ? c * 2.8 : (2.0 - c) * 0.65
      const s = 0.05 + c * 0.025
      pRef1.current.scale.set(s, s, s)
    }
    if (pRef2.current) {
      const c = (t * 0.75 + 0.9) % 2.0
      pRef2.current.position.y = c * 0.28
      pRef2.current.position.x = -0.06 + Math.cos(t * 2.8) * 0.05
      pRef2.current.material.opacity = c < 0.35 ? c * 2.8 : (2.0 - c) * 0.65
      const s = 0.045 + c * 0.022
      pRef2.current.scale.set(s, s, s)
    }
    if (pRef3.current) {
      const c = (t * 0.75 + 1.45) % 2.0
      pRef3.current.position.y = c * 0.30
      pRef3.current.position.x = 0.04 + Math.sin(t * 3.2 + 1.0) * 0.04
      pRef3.current.material.opacity = c < 0.35 ? c * 2.8 : (2.0 - c) * 0.65
      const s = 0.04 + c * 0.02
      pRef3.current.scale.set(s, s, s)
    }
  })

  return (
    <>
      <Text ref={pRef1} fontSize={1} color="#f43f5e" anchorX="center" anchorY="middle" material-transparent material-opacity={0}>
        ♥
      </Text>
      <Text ref={pRef2} fontSize={1.1} color="#fb7185" anchorX="center" anchorY="middle" material-transparent material-opacity={0}>
        ♪
      </Text>
      <Text ref={pRef3} fontSize={0.9} color="#ec4899" anchorX="center" anchorY="middle" material-transparent material-opacity={0}>
        ♥
      </Text>
    </>
  )
}

export default React.memo(Cat)