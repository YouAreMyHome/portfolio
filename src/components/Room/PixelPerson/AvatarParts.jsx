import { memo } from 'react'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { C, FLANNEL_PALETTES } from './avatarConfig'
import { CoffeeMugHand, WaterBottleHand } from './AvatarProps'

// Flyweight material cache
const _voxelMatCache = new Map()
function getVoxelMaterial(color, roughness = 0.65, metalness = 0.04, transparent = false, opacity = 1) {
  const key = `${color}_${roughness}_${metalness}_${transparent}_${opacity}`
  let mat = _voxelMatCache.get(key)
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      transparent,
      opacity,
    })
    _voxelMatCache.set(key, mat)
  }
  return mat
}

// Flyweight BoxGeometry cache
const _voxelBoxGeoCache = new Map()
function getVoxelBoxGeo(args) {
  const w = args ? args[0] : 0.1
  const h = args ? args[1] : 0.1
  const d = args ? args[2] : 0.1
  const key = `${w}_${h}_${d}`
  let geo = _voxelBoxGeoCache.get(key)
  if (!geo) {
    geo = new THREE.BoxGeometry(w, h, d)
    _voxelBoxGeoCache.set(key, geo)
  }
  return geo
}

export const Voxel = memo(function Voxel({
  position = [0, 0, 0],
  args = [0.1, 0.1, 0.1],
  color = '#FFFFFF',
  rotation = [0, 0, 0],
  radius = 0.008,
  smoothness = 2,
  roughness = 0.65,
  metalness = 0.04,
  transparent = false,
  opacity = 1,
  castShadow = false,
  receiveShadow = false,
}) {
  const material = getVoxelMaterial(color, roughness, metalness, transparent, opacity)

  if (radius && radius > 0.02) {
    return (
      <RoundedBox
        position={position}
        args={args}
        rotation={rotation}
        radius={radius}
        smoothness={smoothness}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
        material={material}
      />
    )
  }

  return (
    <mesh
      position={position}
      rotation={rotation}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      material={material}
      geometry={getVoxelBoxGeo(args)}
    />
  )
})

function Eye({ side, expression, isBlinking }) {
  const x = side === 'left' ? -0.062 : 0.062
  const eyeWidth = 0.054
  const eyeHeight = 0.058
  const baseZ = 0.114

  if (isBlinking) {
    return (
      <group position={[x, 0.905, baseZ + 0.003]}>
        <Voxel args={[eyeWidth + 0.01, 0.014, 0.008]} color={C.eyeRim} radius={0.004} />
        <Voxel position={[0, -0.01, -0.002]} args={[eyeWidth, 0.024, 0.006]} color={C.skinShadow} radius={0.003} />
      </group>
    )
  }

  if (expression === 'sleeping') {
    return (
      <group position={[x, 0.900, baseZ + 0.003]}>
        <Voxel position={[0, 0.008, 0.002]} args={[eyeWidth + 0.008, 0.014, 0.008]} color={C.eyeRim} radius={0.005} />
        <Voxel
          position={[side === 'left' ? -0.024 : 0.024, 0.014, 0.002]}
          args={[0.012, 0.012, 0.008]}
          color={C.eyeRim}
          radius={0.004}
        />
        <Voxel position={[0, 0.022, 0.001]} args={[eyeWidth * 0.8, 0.008, 0.006]} color={C.skinShadow} radius={0.003} />
        <Voxel position={[0, -0.008, -0.001]} args={[eyeWidth, 0.016, 0.006]} color={C.skinShadow} opacity={0.4} transparent radius={0.003} />
        <Voxel position={[0, -0.018, -0.001]} args={[eyeWidth * 0.9, 0.014, 0.006]} color={C.blush} opacity={0.65} transparent radius={0.004} />
      </group>
    )
  }

  if (expression === 'happy') {
    return (
      <group position={[x, 0.905, baseZ + 0.003]}>
        <Voxel position={[0, 0.01, 0]} args={[eyeWidth + 0.008, 0.016, 0.008]} color={C.eyeRim} radius={0.005} />
        <Voxel position={[side === 'left' ? -0.024 : 0.024, 0.002, 0]} args={[0.012, 0.018, 0.008]} color={C.eyeRim} radius={0.004} />
        <Voxel position={[side === 'left' ? 0.024 : -0.024, 0.002, 0]} args={[0.012, 0.018, 0.008]} color={C.eyeRim} radius={0.004} />
        <Voxel position={[0, -0.012, -0.001]} args={[eyeWidth * 0.8, 0.014, 0.006]} color={C.blush} opacity={0.65} transparent radius={0.003} />
      </group>
    )
  }

  if (expression === 'tired') {
    return (
      <group position={[x, 0.903, baseZ]}>
        <Voxel position={[0, 0.014, 0.004]} args={[eyeWidth + 0.008, 0.026, 0.008]} color={C.skinShadow} radius={0.003} />
        <Voxel position={[0, 0.024, 0.005]} args={[eyeWidth + 0.01, 0.012, 0.008]} color={C.eyeRim} radius={0.004} />
        <Voxel position={[0, -0.008, 0.001]} args={[eyeWidth, 0.034, 0.006]} color={C.eyeWhite} radius={0.004} />
        <Voxel position={[0, -0.008, 0.003]} args={[0.032, 0.026, 0.006]} color={C.eyeIrisTop} radius={0.003} />
        <Voxel position={[side === 'left' ? 0.007 : -0.007, -0.006, 0.005]} args={[0.009, 0.009, 0.004]} color={C.eyeHighlight} radius={0.002} />
      </group>
    )
  }

  return (
    <group position={[x, 0.905, baseZ]}>
      <Voxel position={[0, 0.028, 0.003]} args={[eyeWidth + 0.006, 0.012, 0.007]} color={C.eyeRim} radius={0.004} />
      <Voxel position={[0, 0, 0.001]} args={[eyeWidth, eyeHeight, 0.006]} color={C.eyeWhite} radius={0.004} />
      <Voxel position={[0, 0.018, 0.002]} args={[eyeWidth, 0.012, 0.006]} color={C.eyeShadow} opacity={0.6} transparent radius={0.002} />
      <Voxel position={[0, -0.002, 0.003]} args={[0.036, 0.044, 0.006]} color={C.eyeIrisTop} radius={0.004} />
      <Voxel position={[0, -0.012, 0.004]} args={[0.032, 0.020, 0.006]} color={C.eyeIrisMid} radius={0.003} />
      <Voxel position={[0, -0.018, 0.004]} args={[0.022, 0.008, 0.006]} color={C.eyeIrisLight} radius={0.002} />
      <Voxel position={[-0.008, 0.009, 0.006]} args={[0.013, 0.013, 0.005]} color={C.eyeHighlight} radius={0.003} />
      <Voxel position={[0.009, -0.013, 0.006]} args={[0.007, 0.007, 0.004]} color={C.eyeHighlight} radius={0.002} />
    </group>
  )
}

function Eyebrow({ side, expression }) {
  const x = side === 'left' ? -0.062 : 0.062
  const z = 0.116
  let y = 0.948
  let rotZ = 0
  const width = 0.052

  if (expression === 'happy') {
    y = 0.954
    rotZ = side === 'left' ? -0.08 : 0.08
  } else if (expression === 'tired') {
    y = 0.944
    rotZ = side === 'left' ? -0.18 : 0.18
  } else if (expression === 'sleeping') {
    y = 0.942
    rotZ = side === 'left' ? 0.02 : -0.02
  }

  return (
    <group position={[x, y, z]} rotation={[0, 0, rotZ]}>
      <Voxel args={[width, 0.013, 0.007]} color={C.hairDeep} radius={0.004} />
      <Voxel
        position={[side === 'left' ? -0.018 : 0.018, 0.003, 0]}
        args={[0.018, 0.011, 0.007]}
        color={C.hairDeep}
        radius={0.003}
      />
    </group>
  )
}

function MouthAndFeatures({ expression }) {
  const z = 0.116

  if (expression === 'sleeping') {
    return (
      <group>
        <Voxel position={[-0.096, 0.875, z - 0.001]} args={[0.046, 0.022, 0.005]} color={C.blush} opacity={0.65} transparent radius={0.006} />
        <Voxel position={[0.096, 0.875, z - 0.001]} args={[0.046, 0.022, 0.005]} color={C.blush} opacity={0.65} transparent radius={0.006} />
        <Voxel position={[0, 0.838, z]} args={[0.042, 0.010, 0.006]} color={C.lip} radius={0.003} />
      </group>
    )
  }

  if (expression === 'happy') {
    return (
      <group>
        <Voxel position={[-0.096, 0.884, z - 0.001]} args={[0.046, 0.024, 0.005]} color={C.blush} opacity={0.75} transparent radius={0.006} />
        <Voxel position={[0.096, 0.884, z - 0.001]} args={[0.046, 0.024, 0.005]} color={C.blush} opacity={0.75} transparent radius={0.006} />
        <Voxel position={[0, 0.842, z]} args={[0.064, 0.024, 0.007]} color={C.eyeRim} radius={0.005} />
        <Voxel position={[0, 0.849, z + 0.002]} args={[0.048, 0.009, 0.005]} color="#FFFFFF" radius={0.003} />
        <Voxel position={[0, 0.837, z + 0.002]} args={[0.040, 0.010, 0.005]} color={C.lip} radius={0.003} />
      </group>
    )
  }

  if (expression === 'tired') {
    return (
      <group>
        <Voxel position={[0, 0.842, z]} args={[0.048, 0.012, 0.006]} color={C.skinShadow} radius={0.004} />
        <Voxel position={[-0.022, 0.838, z]} args={[0.012, 0.014, 0.006]} color={C.skinShadow} radius={0.003} />
        <Voxel position={[0.105, 0.942, z]} args={[0.018, 0.028, 0.007]} color="#38BDF8" opacity={0.85} transparent radius={0.005} />
      </group>
    )
  }

  return (
    <group>
      <Voxel position={[-0.094, 0.880, z - 0.001]} args={[0.040, 0.020, 0.005]} color={C.blush} opacity={0.45} transparent radius={0.005} />
      <Voxel position={[0.094, 0.880, z - 0.001]} args={[0.040, 0.020, 0.005]} color={C.blush} opacity={0.45} transparent radius={0.005} />
      <Voxel position={[0.004, 0.842, z]} args={[0.052, 0.013, 0.006]} color={C.lip} radius={0.004} />
      <Voxel position={[0.028, 0.846, z]} args={[0.012, 0.016, 0.006]} color={C.lip} radius={0.003} />
    </group>
  )
}

const NoseAndEars = memo(function NoseAndEars() {
  return (
    <group>
      <Voxel position={[0, 0.874, 0.117]} args={[0.022, 0.028, 0.014]} color={C.skinShadow} radius={0.005} />
      <Voxel position={[0, 0.866, 0.121]} args={[0.026, 0.018, 0.016]} color={C.skin} radius={0.005} />

      <group position={[-0.122, 0.898, 0.006]}>
        <Voxel args={[0.024, 0.068, 0.052]} color={C.skin} radius={0.006} />
        <Voxel position={[-0.004, 0.002, 0.004]} args={[0.018, 0.044, 0.032]} color={C.skinEar} radius={0.004} />
      </group>

      <group position={[0.122, 0.898, 0.006]}>
        <Voxel args={[0.024, 0.068, 0.052]} color={C.skin} radius={0.006} />
        <Voxel position={[0.004, 0.002, 0.004]} args={[0.018, 0.044, 0.032]} color={C.skinEar} radius={0.004} />
      </group>
    </group>
  )
})

export function Head({ expression = 'neutral', isBlinking = false }) {
  return (
    <group>
      <Voxel position={[0, 0.895, 0.006]} args={[0.224, 0.222, 0.212]} color={C.skin} radius={0.022} />
      <Voxel position={[0, 0.804, 0.024]} args={[0.165, 0.045, 0.155]} color={C.skin} radius={0.014} />
      <Voxel position={[0, 0.758, 0.008]} args={[0.095, 0.068, 0.095]} color={C.skinShadow} radius={0.012} />

      <NoseAndEars />
      <Eye side="left" expression={expression} isBlinking={isBlinking} />
      <Eye side="right" expression={expression} isBlinking={isBlinking} />
      <Eyebrow side="left" expression={expression} />
      <Eyebrow side="right" expression={expression} />
      <MouthAndFeatures expression={expression} />
    </group>
  )
}

export const Hair = memo(function Hair() {
  return (
    <group>
      <Voxel position={[0, 1.012, 0.008]} args={[0.234, 0.068, 0.220]} color={C.hairDeep} radius={0.02} />
      <Voxel position={[-0.01, 1.036, 0.046]} args={[0.208, 0.054, 0.142]} color={C.hairBase} radius={0.018} />
      <Voxel position={[-0.04, 1.054, 0.058]} args={[0.132, 0.038, 0.108]} color={C.hairMid} radius={0.016} />
      <Voxel position={[-0.02, 1.066, 0.064]} args={[0.078, 0.024, 0.068]} color={C.hairLight} radius={0.012} />

      <Voxel position={[-0.064, 0.978, 0.106]} args={[0.076, 0.052, 0.032]} color={C.hairDeep} radius={0.01} />
      <Voxel position={[0.012, 0.984, 0.108]} args={[0.086, 0.044, 0.030]} color={C.hairBase} radius={0.01} />
      <Voxel position={[0.076, 0.990, 0.104]} args={[0.054, 0.036, 0.028]} color={C.hairDeep} radius={0.01} />
      <Voxel position={[-0.032, 0.962, 0.114]} args={[0.036, 0.028, 0.018]} color={C.hairMid} radius={0.008} />

      <Voxel position={[-0.118, 0.966, 0.008]} args={[0.034, 0.115, 0.205]} color={C.hairDeep} radius={0.012} />
      <Voxel position={[-0.120, 0.925, 0.032]} args={[0.022, 0.054, 0.048]} color={C.hairBase} radius={0.008} />
      <Voxel position={[0.118, 0.966, 0.008]} args={[0.034, 0.115, 0.205]} color={C.hairDeep} radius={0.012} />
      <Voxel position={[0.120, 0.925, 0.032]} args={[0.022, 0.054, 0.048]} color={C.hairBase} radius={0.008} />

      <Voxel position={[0, 0.952, -0.104]} args={[0.222, 0.145, 0.034]} color={C.hairDeep} radius={0.014} />
      <Voxel position={[0, 0.875, -0.098]} args={[0.182, 0.065, 0.028]} color={C.hairBase} radius={0.01} />
    </group>
  )
})

export const Torso = memo(function Torso({ chestRef, flannel = FLANNEL_PALETTES.navy }) {
  return (
    <group ref={chestRef}>
      <Voxel position={[0, 0.582, 0.002]} args={[0.198, 0.245, 0.134]} color={C.shirtCream} radius={0.012} />
      <Voxel position={[0, 0.708, 0.015]} args={[0.125, 0.028, 0.105]} color={C.shirtRib} radius={0.008} />

      <Voxel position={[-0.088, 0.578, 0.012]} args={[0.058, 0.248, 0.136]} color={flannel.primary} radius={0.014} />
      <Voxel position={[-0.088, 0.635, 0.014]} args={[0.059, 0.026, 0.138]} color={flannel.dark} radius={0.008} />
      <Voxel position={[-0.088, 0.525, 0.014]} args={[0.059, 0.026, 0.138]} color={flannel.dark} radius={0.008} />
      <Voxel position={[-0.088, 0.580, 0.015]} args={[0.059, 0.009, 0.138]} color={C.flannelOat} opacity={0.8} transparent radius={0.004} />

      <Voxel position={[0.088, 0.578, 0.012]} args={[0.058, 0.248, 0.136]} color={flannel.secondary} radius={0.014} />
      <Voxel position={[0.088, 0.635, 0.014]} args={[0.059, 0.026, 0.138]} color={flannel.dark} radius={0.008} />
      <Voxel position={[0.088, 0.525, 0.014]} args={[0.059, 0.026, 0.138]} color={flannel.dark} radius={0.008} />
      <Voxel position={[0.088, 0.580, 0.015]} args={[0.059, 0.009, 0.138]} color={C.flannelOat} opacity={0.8} transparent radius={0.004} />

      <Voxel position={[0, 0.578, -0.068]} args={[0.226, 0.248, 0.024]} color={flannel.primary} radius={0.012} />
      <Voxel position={[0, 0.635, -0.069]} args={[0.227, 0.026, 0.025]} color={flannel.dark} radius={0.008} />
      <Voxel position={[0, 0.525, -0.069]} args={[0.227, 0.026, 0.025]} color={flannel.dark} radius={0.008} />

      <Voxel
        position={[-0.068, 0.704, 0.052]}
        args={[0.058, 0.046, 0.085]}
        color={flannel.primary}
        rotation={[0.28, 0.18, 0.12]}
        radius={0.008}
      />
      <Voxel
        position={[0.068, 0.704, 0.052]}
        args={[0.058, 0.046, 0.085]}
        color={flannel.primary}
        rotation={[0.28, -0.18, -0.12]}
        radius={0.008}
      />

      <Voxel position={[-0.085, 0.605, 0.082]} args={[0.042, 0.048, 0.010]} color={flannel.dark} radius={0.004} />
      <Voxel position={[-0.082, 0.622, 0.088]} args={[0.008, 0.028, 0.006]} color={C.penSilver} metalness={0.85} roughness={0.2} radius={0.002} />

      <Voxel position={[0, 0.448, 0.002]} args={[0.218, 0.038, 0.136]} color={C.beltLeather} radius={0.006} />
      <Voxel position={[0, 0.448, 0.071]} args={[0.042, 0.032, 0.008]} color={C.beltBuckle} metalness={0.8} roughness={0.25} radius={0.004} />

      <Voxel position={[0, 0.412, 0.002]} args={[0.212, 0.046, 0.134]} color={C.pantsDenim} radius={0.010} />
      <Voxel position={[0, 0.386, 0.002]} args={[0.188, 0.032, 0.124]} color={C.pantsDark} radius={0.008} />
    </group>
  )
})

export const PixelGlasses = memo(function PixelGlasses() {
  const frameMat = getVoxelMaterial('#1e293b', 0.35, 0.25)
  const lensMat = getVoxelMaterial('#38bdf8', 0.12, 0.1, true, 0.32)
  return (
    <group>
      {[-0.062, 0.062].map((gx, i) => (
        <group key={i} position={[gx, 0.905, 0.126]}>
          <mesh position={[0, 0.03, 0]} geometry={getVoxelBoxGeo([0.078, 0.01, 0.01])} material={frameMat} />
          <mesh position={[0, -0.03, 0]} geometry={getVoxelBoxGeo([0.078, 0.01, 0.01])} material={frameMat} />
          <mesh position={[-0.035, 0, 0]} geometry={getVoxelBoxGeo([0.01, 0.06, 0.01])} material={frameMat} />
          <mesh position={[0.035, 0, 0]} geometry={getVoxelBoxGeo([0.01, 0.06, 0.01])} material={frameMat} />
          <mesh position={[0, 0, -0.001]} geometry={getVoxelBoxGeo([0.062, 0.052, 0.006])} material={lensMat} />
        </group>
      ))}
      <mesh position={[0, 0.916, 0.126]} geometry={getVoxelBoxGeo([0.048, 0.01, 0.01])} material={frameMat} />
      <mesh position={[-0.116, 0.914, 0.06]} geometry={getVoxelBoxGeo([0.008, 0.012, 0.14])} material={frameMat} />
      <mesh position={[0.116, 0.914, 0.06]} geometry={getVoxelBoxGeo([0.008, 0.012, 0.14])} material={frameMat} />
    </group>
  )
})

export const StudioHeadphones = memo(function StudioHeadphones() {
  const bandMat = getVoxelMaterial('#1e293b', 0.4, 0.25)
  const cupMat = getVoxelMaterial('#0f172a', 0.45, 0.2)
  const padMat = getVoxelMaterial('#334155', 0.85, 0.05)
  const accentMat = getVoxelMaterial('#6366f1', 0.3, 0.45)
  return (
    <group>
      <mesh position={[0, 1.088, 0.01]} geometry={getVoxelBoxGeo([0.268, 0.022, 0.044])} material={bandMat} />
      <mesh position={[0, 1.074, 0.01]} geometry={getVoxelBoxGeo([0.18, 0.012, 0.036])} material={padMat} />
      <mesh position={[-0.136, 0.996, 0.01]} geometry={getVoxelBoxGeo([0.018, 0.18, 0.026])} material={bandMat} />
      <mesh position={[0.136, 0.996, 0.01]} geometry={getVoxelBoxGeo([0.018, 0.18, 0.026])} material={bandMat} />
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.146, 0.902, 0.008]}>
          <mesh geometry={getVoxelBoxGeo([0.032, 0.088, 0.088])} material={cupMat} />
          <mesh position={[-side * 0.018, 0, 0]} geometry={getVoxelBoxGeo([0.016, 0.076, 0.076])} material={padMat} />
          <mesh position={[side * 0.018, 0, 0]} geometry={getVoxelBoxGeo([0.008, 0.042, 0.042])} material={accentMat} />
        </group>
      ))}
    </group>
  )
})

export const PixelBeanie = memo(function PixelBeanie() {
  const cuffMat = getVoxelMaterial('#9a3412', 0.88, 0.02)
  const knitMat = getVoxelMaterial('#c2410c', 0.85, 0.02)
  const topMat = getVoxelMaterial('#ea580c', 0.85, 0.02)
  const pomMat = getVoxelMaterial('#fed7aa', 0.92, 0.02)
  return (
    <group>
      <mesh position={[0, 1.028, 0.008]} geometry={getVoxelBoxGeo([0.252, 0.044, 0.236])} material={cuffMat} />
      <mesh position={[0, 1.068, 0.006]} geometry={getVoxelBoxGeo([0.236, 0.046, 0.218])} material={knitMat} />
      <mesh position={[0, 1.098, 0.004]} geometry={getVoxelBoxGeo([0.165, 0.028, 0.155])} material={topMat} />
      <mesh position={[0, 1.124, 0.004]} geometry={getVoxelBoxGeo([0.056, 0.042, 0.056])} material={pomMat} />
    </group>
  )
})

const _crownGoldMat = new THREE.MeshStandardMaterial({
  color: '#fbbf24',
  emissive: '#f59e0b',
  emissiveIntensity: 1.25,
  roughness: 0.2,
  metalness: 0.85,
})
const _crownGemMat = new THREE.MeshStandardMaterial({
  color: '#38bdf8',
  emissive: '#38bdf8',
  emissiveIntensity: 1.4,
  roughness: 0.15,
  metalness: 0.3,
})

export const PixelCrown = memo(function PixelCrown() {
  return (
    <group position={[0, 1.078, 0.02]}>
      <mesh position={[0, 0, 0]} geometry={getVoxelBoxGeo([0.13, 0.026, 0.12])} material={_crownGoldMat} />
      <mesh position={[-0.048, 0.024, 0.044]} geometry={getVoxelBoxGeo([0.024, 0.028, 0.024])} material={_crownGoldMat} />
      <mesh position={[0, 0.028, 0.044]} geometry={getVoxelBoxGeo([0.028, 0.036, 0.024])} material={_crownGoldMat} />
      <mesh position={[0.048, 0.024, 0.044]} geometry={getVoxelBoxGeo([0.024, 0.028, 0.024])} material={_crownGoldMat} />
      <mesh position={[0, 0.004, 0.062]} geometry={getVoxelBoxGeo([0.024, 0.02, 0.01])} material={_crownGemMat} />
    </group>
  )
})

export function Arm({ side, activePreset, showProps = true, forearmRef, flannel = FLANNEL_PALETTES.navy }) {
  const isLeft = side === 'left'
  const x = isLeft ? -0.158 : 0.158
  const baseColor = isLeft ? flannel.primary : flannel.secondary

  return (
    <group position={[x, 0, 0]}>
      <Voxel position={[0, 0.672, 0]} args={[0.074, 0.068, 0.118]} color={baseColor} radius={0.016} />
      <Voxel position={[0, 0.585, 0]} args={[0.068, 0.138, 0.108]} color={baseColor} radius={0.014} />
      <Voxel position={[0, 0.612, 0]} args={[0.070, 0.022, 0.110]} color={flannel.dark} radius={0.006} />

      <group ref={forearmRef} position={[0, 0.516, 0]}>
        <group position={[0, -0.516, 0]}>
          <Voxel position={[0, 0.472, 0]} args={[0.064, 0.115, 0.098]} color={baseColor} radius={0.012} />
          <Voxel position={[0, 0.418, 0]} args={[0.072, 0.032, 0.106]} color={C.flannelOat} radius={0.006} />
          <Voxel position={[0, 0.384, 0]} args={[0.054, 0.042, 0.082]} color={C.skin} radius={0.008} />
          <Voxel position={[0, 0.328, 0.006]} args={[0.056, 0.082, 0.076]} color={C.skin} radius={0.012} />
          <Voxel
            position={[isLeft ? 0.026 : -0.026, 0.338, 0.030]}
            args={[0.018, 0.042, 0.026]}
            color={C.skin}
            rotation={[0.2, 0, isLeft ? -0.2 : 0.2]}
            radius={0.006}
          />
          {showProps && !isLeft && activePreset === 'rainy' && <CoffeeMugHand />}
          {showProps && isLeft && activePreset === 'morning' && <WaterBottleHand />}
        </group>
      </group>
    </group>
  )
}

export const Thigh = memo(function Thigh() {
  return (
    <group position={[0, 0, 0]}>
      <Voxel position={[0, -0.073, 0]} args={[0.096, 0.145, 0.118]} color={C.pantsDenim} radius={0.014} />
    </group>
  )
})

export const CalfAndShoe = memo(function CalfAndShoe({ side }) {
  const isLeft = side === 'left'

  return (
    <group position={[0, 0, 0]}>
      <Voxel position={[0, -0.066, 0]} args={[0.088, 0.148, 0.110]} color={C.pantsDenim} radius={0.012} />
      <Voxel position={[0, -0.148, 0]} args={[0.094, 0.036, 0.116]} color={C.pantsCuff} radius={0.006} />

      <Voxel position={[0, -0.280, 0.010]} args={[0.108, 0.020, 0.222]} color={C.shoeBlack} radius={0.006} />
      <Voxel position={[0, -0.258, 0.010]} args={[0.106, 0.028, 0.220]} color={C.shoeSoleWhite} radius={0.008} />
      <Voxel position={[0, -0.232, 0.074]} args={[0.094, 0.038, 0.084]} color={C.shoeSoleWhite} radius={0.008} />
      <Voxel position={[0, -0.238, 0.102]} args={[0.098, 0.028, 0.034]} color={C.shoeBlack} radius={0.006} />
      <Voxel position={[0, -0.186, -0.040]} args={[0.098, 0.095, 0.114]} color={C.shoeRed} radius={0.012} />
      <Voxel position={[0, -0.152, -0.040]} args={[0.102, 0.026, 0.104]} color={C.shoeBlack} radius={0.006} />
      <Voxel position={[0, -0.226, -0.006]} args={[0.098, 0.048, 0.096]} color={C.shoeSoleWhite} radius={0.008} />
      <Voxel
        position={[isLeft ? -0.051 : 0.051, -0.218, -0.014]}
        args={[0.006, 0.026, 0.108]}
        color={C.shoeBlack}
        radius={0.003}
      />
      <Voxel position={[0, -0.206, 0.030]} args={[0.072, 0.065, 0.036]} color={C.shoeSoleWhite} radius={0.006} />
      <Voxel position={[0, -0.218, 0.046]} args={[0.068, 0.010, 0.014]} color={C.shoeLace} radius={0.003} />
      <Voxel position={[0, -0.198, 0.040]} args={[0.064, 0.010, 0.014]} color={C.shoeLace} radius={0.003} />
    </group>
  )
})
