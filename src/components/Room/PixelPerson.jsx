import { useRef, useState, useCallback, useEffect, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Text, Billboard } from '@react-three/drei'
import * as THREE from 'three'
import { useSounds } from '../../utils/useSounds'
import useStore from '../../store/useStore'
import playerState from '../../utils/playerState'
import { usePlayerController } from './PixelPerson/usePlayerController'
import { texturePool } from './pools/TexturePool'

const _blobShadowGeo = new THREE.PlaneGeometry(0.44, 0.44)
const _blobShadowMat = new THREE.MeshBasicMaterial({
  map: texturePool.getBlobShadowTexture(),
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
})
const _greetScaleVec = new THREE.Vector3()

const FLANNEL_PALETTES = {
  navy: { primary: '#1E3A8A', secondary: '#2563EB', dark: '#172554' },
  sage: { primary: '#166534', secondary: '#15803D', dark: '#14532D' },
  terracotta: { primary: '#9A3412', secondary: '#C2410C', dark: '#7C2D12' },
  charcoal: { primary: '#334155', secondary: '#475569', dark: '#1E293B' },
  lavender: { primary: '#5B21B6', secondary: '#7C3AED', dark: '#4C1D95' },
}

// ─── Curated High-End Aesthetic Palette (Japandi / Streetwear Developer) ────────
const C = {
  // Hair & Brows – layered espresso & obsidian
  hairDeep:     '#18181B',
  hairBase:     '#24201D',
  hairMid:      '#362E28',
  hairLight:    '#4A3F37',

  // Skin tones – warm, healthy, glowing tone
  skin:         '#E5A377',
  skinSoft:     '#EDA97F',
  skinShadow:   '#CB885E',
  skinEar:      '#D68E63',
  lip:          '#C96B5B',
  blush:        '#FB7185',

  // Eyes – deep expressive sapphire anime aesthetic
  eyeWhite:     '#FDFEFE',
  eyeShadow:    '#E2E8F0',
  eyeRim:       '#0F172A',
  eyeIrisTop:   '#1E293B',
  eyeIrisMid:   '#2563EB',
  eyeIrisLight: '#38BDF8',
  eyeHighlight: '#FFFFFF',

  // Inner shirt – organic cotton off-white / oat milk
  shirtCream:   '#F8F6F0',
  shirtRib:     '#ECE6DA',
  shirtShadow:  '#DDD5C5',

  // Outer Flannel – Premium French Navy & Royal Indigo check
  flannelNavy:  '#1E3A8A',
  flannelBlue:  '#2563EB',
  flannelDark:  '#172554',
  flannelSlate: '#334155',
  flannelOat:   '#E2D9C8',
  buttonSilver: '#94A3B8',
  penSilver:    '#CBD5E1',

  // Pants – Selvedge indigo raw denim
  pantsDenim:   '#223249',
  pantsDark:    '#172230',
  pantsCuff:    '#4B5E76',
  beltLeather:  '#3E2723',
  beltBuckle:   '#D4AF37',

  // Retro High-Top Sneakers (Air Jordan 1 Chicago / Royal Aesthetic)
  shoeSoleWhite:'#FFFFFF',
  shoeMidsole:  '#F1F5F9',
  shoeBlack:    '#0F172A',
  shoeRed:      '#DC2626',
  shoeLace:     '#FFFFFF',
}

// ─── Scenario Configurations (Sáng, Chiều, Mưa, Đêm) ───────────────────────────
const SCENARIOS = {
  morning: {
    position: [0.75, 0.007, 0.65],
    rotationY: 0.15,
    sound: 'charHappy',
    expression: 'happy',
  },
  sunset: {
    position: [0.60, 0.007, 0.50],
    rotationY: -Math.PI * 0.50, // Crouched stance beside Cat at [0.3, 0.007, 0.5]
    sound: 'meow',
    expression: 'happy',
  },
  rainy: {
    position: [-0.85, 0.007, -2.15],
    rotationY: -Math.PI * 0.78, // Facing directly at Window at [-2, 1.8, -3.9] clear of desk
    sound: 'charPop',
    expression: 'neutral',
  },
  night: {
    bedsidePos: [-1.62, 0.007, 1.86],
    bedsideRotY: Math.PI * 0.5,
    bedSleepPos: [-2.585, 0.455, 1.86],
    bedSleepRot: [-Math.PI / 2, 0, Math.PI / 2],
    sound: 'charTired',
    expression: 'sleeping',
  },
}

// Cache vật liệu chia sẻ (Flyweight pattern)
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

// ─── BoxGeometry Flyweight Cache (Zero GPU duplication for identical voxel shapes) ───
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

// ─── Reusable Optimized Voxel Helper ──────────────────────────────────────────
const Voxel = memo(function Voxel({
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

// ─── Refined Eyes with Catchlight Speculars ─────────────────────────────────────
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
        {/* Vòng cung lông mi nhắm mắt ngủ bình yên */}
        <Voxel position={[0, 0.008, 0.002]} args={[eyeWidth + 0.008, 0.014, 0.008]} color={C.eyeRim} radius={0.005} />
        {/* Đuôi mí mắt uốn cong thanh thoát */}
        <Voxel
          position={[side === 'left' ? -0.024 : 0.024, 0.014, 0.002]}
          args={[0.012, 0.012, 0.008]}
          color={C.eyeRim}
          radius={0.004}
        />
        {/* Nếp gấp mí mắt ngủ êm đềm */}
        <Voxel position={[0, 0.022, 0.001]} args={[eyeWidth * 0.8, 0.008, 0.006]} color={C.skinShadow} radius={0.003} />
        {/* Bóng mờ mắt thư giãn */}
        <Voxel position={[0, -0.008, -0.001]} args={[eyeWidth, 0.016, 0.006]} color={C.skinShadow} opacity={0.4} transparent radius={0.003} />
        {/* Má ửng hồng ngủ say ấm áp */}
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

// ─── Eyebrows ──────────────────────────────────────────────────────────────────
function Eyebrow({ side, expression }) {
  const x = side === 'left' ? -0.062 : 0.062
  const z = 0.116
  let y = 0.948
  let rotZ = 0
  let width = 0.052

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

// ─── Mouth & Facial Extras (Blush, Smile) ──────────────────────────────────────
function MouthAndFeatures({ expression }) {
  const z = 0.116

  if (expression === 'sleeping') {
    return (
      <group>
        <Voxel position={[-0.096, 0.875, z - 0.001]} args={[0.046, 0.022, 0.005]} color={C.blush} opacity={0.65} transparent radius={0.006} />
        <Voxel position={[ 0.096, 0.875, z - 0.001]} args={[0.046, 0.022, 0.005]} color={C.blush} opacity={0.65} transparent radius={0.006} />
        <Voxel position={[0, 0.838, z]} args={[0.042, 0.010, 0.006]} color={C.lip} radius={0.003} />
      </group>
    )
  }

  if (expression === 'happy') {
    return (
      <group>
        <Voxel position={[-0.096, 0.884, z - 0.001]} args={[0.046, 0.024, 0.005]} color={C.blush} opacity={0.75} transparent radius={0.006} />
        <Voxel position={[ 0.096, 0.884, z - 0.001]} args={[0.046, 0.024, 0.005]} color={C.blush} opacity={0.75} transparent radius={0.006} />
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
      <Voxel position={[ 0.094, 0.880, z - 0.001]} args={[0.040, 0.020, 0.005]} color={C.blush} opacity={0.45} transparent radius={0.005} />
      <Voxel position={[0.004, 0.842, z]} args={[0.052, 0.013, 0.006]} color={C.lip} radius={0.004} />
      <Voxel position={[0.028, 0.846, z]} args={[0.012, 0.016, 0.006]} color={C.lip} radius={0.003} />
    </group>
  )
}

// ─── Nose & 3D Ears ────────────────────────────────────────────────────────────
const NoseAndEars = memo(function NoseAndEars() {
  return (
    <group>
      <Voxel position={[0, 0.874, 0.117]} args={[0.022, 0.028, 0.014]} color={C.skinShadow} radius={0.005} />
      <Voxel position={[0, 0.866, 0.121]} args={[0.026, 0.018, 0.016]} color={C.skin} radius={0.005} />

      {/* Left Ear */}
      <group position={[-0.122, 0.898, 0.006]}>
        <Voxel args={[0.024, 0.068, 0.052]} color={C.skin} radius={0.006} />
        <Voxel position={[-0.004, 0.002, 0.004]} args={[0.018, 0.044, 0.032]} color={C.skinEar} radius={0.004} />
      </group>

      {/* Right Ear */}
      <group position={[0.122, 0.898, 0.006]}>
        <Voxel args={[0.024, 0.068, 0.052]} color={C.skin} radius={0.006} />
        <Voxel position={[0.004, 0.002, 0.004]} args={[0.018, 0.044, 0.032]} color={C.skinEar} radius={0.004} />
      </group>
    </group>
  )
})

// ─── Head Component ────────────────────────────────────────────────────────────
function Head({ expression = 'neutral', isBlinking = false }) {
  return (
    <group>
      <Voxel position={[0, 0.895, 0.006]} args={[0.224, 0.222, 0.212]} color={C.skin} radius={0.022} />
      <Voxel position={[0, 0.804, 0.024]} args={[0.165, 0.045, 0.155]} color={C.skin} radius={0.014} />
      <Voxel position={[0, 0.758, 0.008]} args={[0.095, 0.068, 0.095]} color={C.skinShadow} radius={0.012} />

      <NoseAndEars />
      <Eye side="left"  expression={expression} isBlinking={isBlinking} />
      <Eye side="right" expression={expression} isBlinking={isBlinking} />
      <Eyebrow side="left"  expression={expression} />
      <Eyebrow side="right" expression={expression} />
      <MouthAndFeatures expression={expression} />
    </group>
  )
}

// ─── Layered Aesthetic Haircut ─────────────────────────────────────────────────
const Hair = memo(function Hair() {
  return (
    <group>
      <Voxel position={[0, 1.012, 0.008]} args={[0.234, 0.068, 0.220]} color={C.hairDeep} radius={0.02} />
      <Voxel position={[-0.01, 1.036, 0.046]} args={[0.208, 0.054, 0.142]} color={C.hairBase} radius={0.018} />
      <Voxel position={[-0.04, 1.054, 0.058]} args={[0.132, 0.038, 0.108]} color={C.hairMid} radius={0.016} />
      <Voxel position={[-0.02, 1.066, 0.064]} args={[0.078, 0.024, 0.068]} color={C.hairLight} radius={0.012} />

      <Voxel position={[-0.064, 0.978, 0.106]} args={[0.076, 0.052, 0.032]} color={C.hairDeep} radius={0.01} />
      <Voxel position={[ 0.012, 0.984, 0.108]} args={[0.086, 0.044, 0.030]} color={C.hairBase} radius={0.01} />
      <Voxel position={[ 0.076, 0.990, 0.104]} args={[0.054, 0.036, 0.028]} color={C.hairDeep} radius={0.01} />
      <Voxel position={[-0.032, 0.962, 0.114]} args={[0.036, 0.028, 0.018]} color={C.hairMid} radius={0.008} />

      <Voxel position={[-0.118, 0.966, 0.008]} args={[0.034, 0.115, 0.205]} color={C.hairDeep} radius={0.012} />
      <Voxel position={[-0.120, 0.925, 0.032]} args={[0.022, 0.054, 0.048]} color={C.hairBase} radius={0.008} />
      <Voxel position={[ 0.118, 0.966, 0.008]} args={[0.034, 0.115, 0.205]} color={C.hairDeep} radius={0.012} />
      <Voxel position={[ 0.120, 0.925, 0.032]} args={[0.022, 0.054, 0.048]} color={C.hairBase} radius={0.008} />

      <Voxel position={[0, 0.952, -0.104]} args={[0.222, 0.145, 0.034]} color={C.hairDeep} radius={0.014} />
      <Voxel position={[0, 0.875, -0.098]} args={[0.182, 0.065, 0.028]} color={C.hairBase} radius={0.01} />
    </group>
  )
})

// ─── Torso (Layered Flannel Overshirt + Ribbed Tee + Lapel Collar) ──────────────
const Torso = memo(function Torso({ chestRef, flannel = FLANNEL_PALETTES.navy }) {
  return (
    <group ref={chestRef}>
      <Voxel position={[0, 0.582, 0.002]} args={[0.198, 0.245, 0.134]} color={C.shirtCream} radius={0.012} />
      <Voxel position={[0, 0.708, 0.015]} args={[0.125, 0.028, 0.105]} color={C.shirtRib} radius={0.008} />

      <Voxel position={[-0.088, 0.578, 0.012]} args={[0.058, 0.248, 0.136]} color={flannel.primary} radius={0.014} />
      <Voxel position={[-0.088, 0.635, 0.014]} args={[0.059, 0.026, 0.138]} color={flannel.dark} radius={0.008} />
      <Voxel position={[-0.088, 0.525, 0.014]} args={[0.059, 0.026, 0.138]} color={flannel.dark} radius={0.008} />
      <Voxel position={[-0.088, 0.580, 0.015]} args={[0.059, 0.009, 0.138]} color={C.flannelOat} opacity={0.8} transparent radius={0.004} />

      <Voxel position={[ 0.088, 0.578, 0.012]} args={[0.058, 0.248, 0.136]} color={flannel.secondary} radius={0.014} />
      <Voxel position={[ 0.088, 0.635, 0.014]} args={[0.059, 0.026, 0.138]} color={flannel.dark} radius={0.008} />
      <Voxel position={[ 0.088, 0.525, 0.014]} args={[0.059, 0.026, 0.138]} color={flannel.dark} radius={0.008} />
      <Voxel position={[ 0.088, 0.580, 0.015]} args={[0.059, 0.009, 0.138]} color={C.flannelOat} opacity={0.8} transparent radius={0.004} />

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
        position={[ 0.068, 0.704, 0.052]}
        args={[0.058, 0.046, 0.085]}
        color={flannel.primary}
        rotation={[0.28, -0.18, -0.12]}
        radius={0.008}
      />

      <Voxel position={[-0.085, 0.605, 0.082]} args={[0.042, 0.048, 0.010]} color={flannel.dark} radius={0.004} />
      <Voxel position={[-0.082, 0.622, 0.088]} args={[0.008, 0.028, 0.006]} color={C.penSilver} metalness={0.85} roughness={0.2} radius={0.002} />

      <Voxel position={[0, 0.448, 0.002]} args={[0.218, 0.038, 0.136]} color={C.beltLeather} radius={0.006} />
      <Voxel position={[0, 0.448, 0.071]} args={[0.042, 0.032, 0.008]} color={C.beltBuckle} metalness={0.8} roughness={0.25} radius={0.004} />

      {/* Selvedge Denim Pelvis / Hips (Đũng & hông quần jeans liền mạch) */}
      <Voxel position={[0, 0.412, 0.002]} args={[0.212, 0.046, 0.134]} color={C.pantsDenim} radius={0.010} />
      <Voxel position={[0, 0.386, 0.002]} args={[0.188, 0.032, 0.124]} color={C.pantsDark} radius={0.008} />
    </group>
  )
})

// ─── Head Accessories (Flyweight Cosmetics) ────────────────────────────────────
const PixelGlasses = memo(function PixelGlasses() {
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

const StudioHeadphones = memo(function StudioHeadphones() {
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

const PixelBeanie = memo(function PixelBeanie() {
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

// ─── Crown Material (Reward Cosmetic) ──────────────────────────────────────────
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

const PixelCrown = memo(function PixelCrown() {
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

// ─── Arms with Shoulder Joints, Articulated Elbows & Rolled Cuffs ─────────────
function Arm({ side, activePreset, showProps = true, forearmRef, flannel = FLANNEL_PALETTES.navy }) {
  const isLeft = side === 'left'
  const x = isLeft ? -0.158 : 0.158
  const baseColor = isLeft ? flannel.primary : flannel.secondary

  return (
    <group position={[x, 0, 0]}>
      {/* Shoulder Cap Pivot at Y = 0.672 */}
      <Voxel position={[0, 0.672, 0]} args={[0.074, 0.068, 0.118]} color={baseColor} radius={0.016} />

      {/* Upper Arm Sleeve */}
      <Voxel position={[0, 0.585, 0]} args={[0.068, 0.138, 0.108]} color={baseColor} radius={0.014} />
      <Voxel position={[0, 0.612, 0]} args={[0.070, 0.022, 0.110]} color={flannel.dark} radius={0.006} />

      {/* Forearm & Hand with Articulated Elbow Joint at Y = 0.516 */}
      <group ref={forearmRef} position={[0, 0.516, 0]}>
        <group position={[0, -0.516, 0]}>
          {/* Forearm (Rolled-up Sleeve) */}
          <Voxel position={[0, 0.472, 0]} args={[0.064, 0.115, 0.098]} color={baseColor} radius={0.012} />
          <Voxel position={[0, 0.418, 0]} args={[0.072, 0.032, 0.106]} color={C.flannelOat} radius={0.006} />

          {/* Exposed Wrist Skin */}
          <Voxel position={[0, 0.384, 0]} args={[0.054, 0.042, 0.082]} color={C.skin} radius={0.008} />

          {/* Detailed Hand with Relaxed Finger Curl & Thumb */}
          <Voxel position={[0, 0.328, 0.006]} args={[0.056, 0.082, 0.076]} color={C.skin} radius={0.012} />
          <Voxel
            position={[isLeft ? 0.026 : -0.026, 0.338, 0.030]}
            args={[0.018, 0.042, 0.026]}
            color={C.skin}
            rotation={[0.2, 0, isLeft ? -0.2 : 0.2]}
            radius={0.006}
          />

          {/* Hand Props (Solidly positioned inside hand coordinates) */}
          {showProps && !isLeft && activePreset === 'rainy' && <CoffeeMugHand />}
          {showProps && isLeft && activePreset === 'morning' && <WaterBottleHand />}
        </group>
      </group>
    </group>
  )
}

// ─── Articulated Upper Leg (Thigh: Hip to Knee Joint) ─────────────────────────
const Thigh = memo(function Thigh() {
  return (
    <group position={[0, 0, 0]}>
      {/* Upper Thigh Denim - seamlessly connects with Torso pelvis */}
      <Voxel position={[0, -0.073, 0]} args={[0.096, 0.145, 0.118]} color={C.pantsDenim} radius={0.014} />
    </group>
  )
})

// ─── Articulated Lower Leg (Knee Joint Pivot: Calf, Rolled Cuff & Retro High-Tops) ──
const CalfAndShoe = memo(function CalfAndShoe({ side }) {
  const isLeft = side === 'left'

  return (
    <group position={[0, 0, 0]}>
      {/* Lower Leg Denim */}
      <Voxel position={[0, -0.066, 0]} args={[0.088, 0.148, 0.110]} color={C.pantsDenim} radius={0.012} />
      {/* Selvedge Rolled Pinroll Cuff */}
      <Voxel position={[0, -0.148, 0]} args={[0.094, 0.036, 0.116]} color={C.pantsCuff} radius={0.006} />

      {/* Iconic Retro High-Top Sneakers (Air Jordan 1 Voxel Style) */}
      {/* 1. Black Outsole Grip */}
      <Voxel position={[0, -0.280, 0.010]} args={[0.108, 0.020, 0.222]} color={C.shoeBlack} radius={0.006} />

      {/* 2. Sculpted White Midsole */}
      <Voxel position={[0, -0.258, 0.010]} args={[0.106, 0.028, 0.220]} color={C.shoeSoleWhite} radius={0.008} />

      {/* 3. Toe Box Base (White Leather) */}
      <Voxel position={[0, -0.232, 0.074]} args={[0.094, 0.038, 0.084]} color={C.shoeSoleWhite} radius={0.008} />
      <Voxel position={[0, -0.238, 0.102]} args={[0.098, 0.028, 0.034]} color={C.shoeBlack} radius={0.006} />

      {/* 4. Ankle Collar High-Top (Iconic Crimson Red) */}
      <Voxel position={[0, -0.186, -0.040]} args={[0.098, 0.095, 0.114]} color={C.shoeRed} radius={0.012} />
      <Voxel position={[0, -0.152, -0.040]} args={[0.102, 0.026, 0.104]} color={C.shoeBlack} radius={0.006} />

      {/* 5. Side Quarter & Swoosh Accent */}
      <Voxel position={[0, -0.226, -0.006]} args={[0.098, 0.048, 0.096]} color={C.shoeSoleWhite} radius={0.008} />
      <Voxel
        position={[isLeft ? -0.051 : 0.051, -0.218, -0.014]}
        args={[0.006, 0.026, 0.108]}
        color={C.shoeBlack}
        radius={0.003}
      />

      {/* 6. Tongue & Clean White Criss-Cross Laces */}
      <Voxel position={[0, -0.206, 0.030]} args={[0.072, 0.065, 0.036]} color={C.shoeSoleWhite} radius={0.006} />
      <Voxel position={[0, -0.218, 0.046]} args={[0.068, 0.010, 0.014]} color={C.shoeLace} radius={0.003} />
      <Voxel position={[0, -0.198, 0.040]} args={[0.064, 0.010, 0.014]} color={C.shoeLace} radius={0.003} />
    </group>
  )
})

// ─── Scenario Hand Props ────────────────────────────────────────────────────────
function CoffeeMugHand() {
  const steamRef = useRef()

  useFrame((state) => {
    if (steamRef.current) {
      const t = state.clock.elapsedTime
      steamRef.current.children.forEach((puff, idx) => {
        const cycle = (t * 0.85 + idx * 0.32) % 1.4
        puff.position.y = 0.048 + cycle * 0.12
        // Fluid turbulent curl noise
        puff.position.x = Math.sin(t * 2.4 + idx * 1.6) * 0.014 + Math.cos(t * 1.5 + idx) * 0.006
        puff.position.z = Math.cos(t * 2.0 + idx * 1.4) * 0.008
        const s = 0.007 + cycle * 0.015
        puff.scale.set(s, s * 1.25, s)
        puff.material.opacity = Math.max(0, (1 - cycle / 1.4) * 0.42)
      })
    }
  })

  return (
    <group position={[0, 0.32, 0.07]}>
      {/* Ceramic Mug Body - Warm Speckled Terracotta */}
      <mesh position={[0, 0, 0]} castShadow>
        <cylinderGeometry args={[0.027, 0.023, 0.062, 16]} />
        <meshStandardMaterial color="#c26344" roughness={0.55} metalness={0.08} />
      </mesh>
      {/* Cream Glaze Rim Strip */}
      <mesh position={[0, 0.029, 0]}>
        <cylinderGeometry args={[0.0275, 0.0275, 0.006, 16]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.4} />
      </mesh>
      {/* Dark Espresso Liquid with Golden Crema Ring */}
      <mesh position={[0, 0.025, 0]}>
        <cylinderGeometry args={[0.024, 0.024, 0.006, 16]} />
        <meshStandardMaterial color="#221510" roughness={0.2} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.026, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.021, 0.002, 6, 16]} />
        <meshStandardMaterial color="#92400e" roughness={0.3} />
      </mesh>
      {/* Handle */}
      <mesh position={[0.030, 0.002, 0]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.014, 0.038, 0.011]} />
        <meshStandardMaterial color="#c26344" roughness={0.55} />
      </mesh>
      {/* 4 Multi-stage Fluid Steam Puffs */}
      <group ref={steamRef}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, 0.045, 0]}>
            <sphereGeometry args={[1, 7, 7]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.35} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function WaterBottleHand() {
  return (
    <group position={[0, 0.32, 0.06]}>
      {/* Frosted Translucent Bottle Body */}
      <mesh position={[0, 0, 0]} castShadow>
        <cylinderGeometry args={[0.023, 0.023, 0.078, 16]} />
        <meshStandardMaterial
          color="#38bdf8"
          transparent
          opacity={0.78}
          roughness={0.25}
          metalness={0.1}
        />
      </mesh>
      {/* Liquid core inside */}
      <mesh position={[0, -0.008, 0]}>
        <cylinderGeometry args={[0.020, 0.020, 0.055, 12]} />
        <meshStandardMaterial color="#0284c7" transparent opacity={0.65} roughness={0.15} />
      </mesh>
      {/* Stainless Sport Cap & Loop */}
      <mesh position={[0, 0.046, 0]}>
        <cylinderGeometry args={[0.016, 0.018, 0.016, 14]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0.057, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.008, 0.0025, 6, 12]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} />
      </mesh>
    </group>
  )
}

// ─── Floating Scenario Visual Effects (Billboard Upright in 3D Space) ───────────
function FloatingHearts() {
  const hRef1 = useRef()
  const hRef2 = useRef()

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (hRef1.current) {
      const c1 = (t * 0.7) % 2.2
      hRef1.current.position.y = 0.5 + c1 * 0.2
      hRef1.current.position.x = Math.sin(t * 2) * 0.03
      hRef1.current.material.opacity = c1 < 0.4 ? c1 * 2 : (2.2 - c1) * 0.6
      const s1 = 0.04 + c1 * 0.015
      hRef1.current.scale.set(s1, s1, s1)
    }
    if (hRef2.current) {
      const c2 = (t * 0.7 + 1.1) % 2.2
      hRef2.current.position.y = 0.5 + c2 * 0.2
      hRef2.current.position.x = -0.06 + Math.cos(t * 2) * 0.03
      hRef2.current.material.opacity = c2 < 0.4 ? c2 * 2 : (2.2 - c2) * 0.6
      const s2 = 0.035 + c2 * 0.012
      hRef2.current.scale.set(s2, s2, s2)
    }
  })

  // Anchored in space between character and cat
  return (
    <Billboard position={[0.3, 0.2, 0.5]} follow={true}>
      <Text ref={hRef1} fontSize={1} color="#f43f5e" anchorX="center" anchorY="middle" material-transparent material-opacity={0}>
        ♥
      </Text>
      <Text ref={hRef2} fontSize={1.1} color="#fb7185" anchorX="center" anchorY="middle" material-transparent material-opacity={0}>
        ♥
      </Text>
    </Billboard>
  )
}

function FloatingZzz({ headPosRef }) {
  const zRef1 = useRef()
  const zRef2 = useRef()
  const billRef = useRef()

  useFrame((state) => {
    const t = state.clock.elapsedTime
    if (billRef.current && headPosRef?.current) {
      billRef.current.position.copy(headPosRef.current)
      billRef.current.position.y += 0.25
    }

    if (zRef1.current) {
      const c1 = (t * 0.6) % 2.5
      zRef1.current.position.y = c1 * 0.22
      zRef1.current.position.x = 0.08 + Math.sin(t * 1.5) * 0.03
      zRef1.current.material.opacity = c1 < 0.4 ? c1 * 2 : (2.5 - c1) * 0.5
      const s1 = 0.045 + c1 * 0.015
      zRef1.current.scale.set(s1, s1, s1)
    }
    if (zRef2.current) {
      const c2 = (t * 0.6 + 1.25) % 2.5
      zRef2.current.position.y = c2 * 0.22
      zRef2.current.position.x = -0.06 + Math.cos(t * 1.5) * 0.03
      zRef2.current.material.opacity = c2 < 0.4 ? c2 * 2 : (2.5 - c2) * 0.5
      const s2 = 0.04 + c2 * 0.015
      zRef2.current.scale.set(s2, s2, s2)
    }
  })

  return (
    <Billboard ref={billRef} follow={true}>
      <Text ref={zRef1} fontSize={1} color="#c084fc" anchorX="center" anchorY="middle" material-transparent material-opacity={0}>
        z
      </Text>
      <Text ref={zRef2} fontSize={1.2} color="#a855f7" anchorX="center" anchorY="middle" material-transparent material-opacity={0}>
        Z
      </Text>
    </Billboard>
  )
}

// ─── Floating Greeting Speech Bubble (Xuất hiện khi người dùng click vào nhân vật) ───
function FloatingGreeting({ active, headPosRef }) {
  const billRef = useRef()
  const textRef = useRef()

  useFrame((state) => {
    if (billRef.current && headPosRef?.current) {
      billRef.current.position.copy(headPosRef.current)
      billRef.current.position.y += 0.35 + Math.sin(state.clock.elapsedTime * 4) * 0.02
    }
    if (textRef.current) {
      const targetScale = active ? 0.048 : 0
      _greetScaleVec.set(targetScale, targetScale, targetScale)
      textRef.current.scale.lerp(_greetScaleVec, 0.25)
      textRef.current.material.opacity = THREE.MathUtils.lerp(textRef.current.material.opacity, active ? 0.95 : 0, 0.2)
    }
  })

  return (
    <Billboard ref={billRef} follow={true}>
      <Text
        ref={textRef}
        fontSize={1}
        color="#fbbf24"
        anchorX="center"
        anchorY="middle"
        material-transparent
        material-opacity={0}
      >
        Hello! (づ｡◕‿‿◕｡)づ ✨
      </Text>
    </Billboard>
  )
}

// ─── Room Obstacle-Free Waypoint Navigation Graph ──────────────────────────────
const ROOM_WAYPOINTS = {
  bedSleep:    [-2.585, 0.455, 1.86],
  bedside:     [-1.62, 0.007, 1.86],
  hallwayWest: [-1.15, 0.007, 0.70], // Safe corridor between bed corner & desk
  centerRug:   [ 0.15, 0.007, 0.60], // Central living area on rug
  morning:     [ 0.75, 0.007, 0.65], // Sunny morning spot
  sunset:      [ 0.60, 0.007, 0.50], // Sunset spot beside cat on rug
  windowHall:  [-0.45, 0.007, -0.90],// Corridor between desk & record player to window
  rainy:       [-0.85, 0.007, -2.15],// Standing by window
}

function computeNavPath(startPos, targetKey) {
  const targetPos = ROOM_WAYPOINTS[targetKey] || ROOM_WAYPOINTS.morning
  const dist2D = (p1, p2) => Math.hypot(p1[0] - p2[0], p1[2] - p2[2])

  // Find nearest start waypoint node
  const nodes = ['bedside', 'hallwayWest', 'centerRug', 'morning', 'sunset', 'windowHall', 'rainy']
  let nearestStart = 'centerRug'
  let minDist = 9999
  for (const n of nodes) {
    const d = dist2D(startPos, ROOM_WAYPOINTS[n])
    if (d < minDist) {
      minDist = d
      nearestStart = n
    }
  }

  if (nearestStart === targetKey) {
    return [new THREE.Vector3(...targetPos)]
  }

  // Pre-mapped collision-free paths in room
  const graph = {
    bedside:     ['hallwayWest'],
    hallwayWest: ['bedside', 'centerRug', 'windowHall'],
    centerRug:   ['hallwayWest', 'morning', 'sunset', 'windowHall'],
    morning:     ['centerRug', 'sunset'],
    sunset:      ['centerRug', 'morning'],
    windowHall:  ['hallwayWest', 'centerRug', 'rainy'],
    rainy:       ['windowHall'],
  }

  // BFS search
  const queue = [[nearestStart]]
  const visited = new Set([nearestStart])
  let found = null

  while (queue.length > 0) {
    const path = queue.shift()
    const tail = path[path.length - 1]
    if (tail === targetKey) {
      found = path
      break
    }
    for (const nxt of (graph[tail] || [])) {
      if (!visited.has(nxt)) {
        visited.add(nxt)
        queue.push([...path, nxt])
      }
    }
  }

  const res = []
  if (found) {
    for (let i = 1; i < found.length; i++) {
      res.push(new THREE.Vector3(...ROOM_WAYPOINTS[found[i]]))
    }
  } else {
    res.push(new THREE.Vector3(...targetPos))
  }
  return res
}

// ─── Pre-computed Quaternions for Seamless Bed Transitions (No Gimbal Lock) ──
const _qSitBed = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI * 0.5, 0, 'XYZ'))
const _qSleep  = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI / 2, 'XYZ'))
const _qTemp   = new THREE.Quaternion()

// ─── Main PixelPerson Component (Systematized Locomotion & Bed State Machine) ──
function PixelPerson({ scale = 1, ...props }) {
  const groupRef       = useRef()
  const upperBodyRef   = useRef()
  const chestRef       = useRef()
  const headGroupRef   = useRef()
  const leftArmRef     = useRef()
  const leftForearmRef = useRef()
  const rightArmRef    = useRef()
  const rightForearmRef= useRef()
  const leftLegRef     = useRef()
  const leftKneeRef    = useRef()
  const rightLegRef    = useRef()
  const rightKneeRef   = useRef()
  const blobShadowRef  = useRef()
  const headWorldPos   = useRef(new THREE.Vector3())
  const scaleSync      = useRef(typeof scale === 'number' ? scale : 1)

  // Store connections
  const lightingPreset = useStore((state) => state.lightingPreset)
  const isNightMode = useStore((state) => state.isNightMode)
  const setLightingPreset = useStore((state) => state.setLightingPreset)
  const setCharacterAction = useStore((state) => state.setCharacterAction)
  const setIsCharacterSleeping = useStore((state) => state.setIsCharacterSleeping)
  const setBedStage = useStore((state) => state.setBedStage)
  const wakeUpTrigger = useStore((state) => state.wakeUpTrigger)
  const gameMode = useStore((state) => state.gameMode)
  const crownEquipped = useStore((state) => state.crownEquipped)
  const crownUnlocked = useStore((state) => state.crownUnlocked)
  const avatarFlannel = useStore((state) => state.avatarFlannel)
  const avatarAccessory = useStore((state) => state.avatarAccessory)
  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const flannelPalette = FLANNEL_PALETTES[avatarFlannel] || FLANNEL_PALETTES.navy
  const activeAccessory =
    avatarAccessory && avatarAccessory !== 'none'
      ? avatarAccessory === 'crown' && !crownUnlocked
        ? 'none'
        : avatarAccessory
      : crownEquipped && crownUnlocked
        ? 'crown'
        : 'none'
  const { stepPlayer } = usePlayerController()

  const [expression, setExpression] = useState('happy')
  const [isBlinking, setIsBlinking] = useState(false)
  const [isWaving, setIsWaving] = useState(false)
  const wavingTimerRef = useRef(0)

  // Cached state tracking to eliminate 60 FPS Zustand/React re-render overhead in useFrame
  const curActionRef = useRef(useStore.getState().characterAction)
  const curSleepingRef = useRef(useStore.getState().isCharacterSleeping)
  const curBedStageRef = useRef(useStore.getState().bedStage)
  const curExpressionRef = useRef('happy')

  const safeSetCharacterAction = useCallback((act) => {
    if (curActionRef.current !== act) {
      curActionRef.current = act
      setCharacterAction(act)
    }
  }, [setCharacterAction])

  const safeSetIsCharacterSleeping = useCallback((sleeping) => {
    if (curSleepingRef.current !== sleeping) {
      curSleepingRef.current = sleeping
      setIsCharacterSleeping(sleeping)
    }
  }, [setIsCharacterSleeping])

  const safeSetBedStage = useCallback((stage) => {
    if (curBedStageRef.current !== stage) {
      curBedStageRef.current = stage
      setBedStage(stage)
    }
  }, [setBedStage])

  const safeSetExpression = useCallback((exp) => {
    if (curExpressionRef.current !== exp) {
      curExpressionRef.current = exp
      setExpression(exp)
    }
  }, [])

  // Motion & Systematized Waypoint State Machine
  const currentPresetRef    = useRef(activePreset)
  const navQueueRef         = useRef([])
  const targetRotYRef       = useRef(SCENARIOS[activePreset]?.rotationY || 0.15)
  const isMovingRef         = useRef(false)
  const gaitPhaseRef        = useRef(0)

  // Night State Sub-stages: 'idle' | 'night_yawn' | 'walk_to_bed' | 'settle_at_bedside' | 'sit_at_bed' | 'swing_legs_in' | 'recline_to_pillow' | 'sleeping'
  const nightStageRef       = useRef(activePreset === 'night' ? 'sleeping' : 'idle')
  const nightTimerRef       = useRef(0)
  const isLyingInBedRef     = useRef(activePreset === 'night')

  // Wake Up Sub-stages: 'idle' | 'wake_stir' | 'wake_sit' | 'wake_swing_legs' | 'wake_stand'
  const wakeTimerRef        = useRef(0)

  const blinkTimer          = useRef(null)

  const { playSound } = useSounds()

  // Initialize position on mount
  useEffect(() => {
    const isNight = activePreset === 'night'
    const cfg = SCENARIOS[activePreset] || SCENARIOS.morning
    const isDiorama = useStore.getState().gameMode === 'diorama'

    if (groupRef.current) {
      if (isDiorama && isNight) {
        groupRef.current.position.set(...cfg.bedSleepPos)
        groupRef.current.rotation.set(...cfg.bedSleepRot)
        nightStageRef.current = 'sleeping'
        isLyingInBedRef.current = true
        setIsCharacterSleeping(true)
        setCharacterAction('sleeping')
        setBedStage('sleeping')
      } else {
        const startPos = isDiorama ? cfg.position : [0.95, 0.007, 1.35]
        const startRotY = isDiorama ? cfg.rotationY : 0.15
        groupRef.current.position.set(...startPos)
        groupRef.current.rotation.set(0, startRotY, 0)
        playerState.position.set(...startPos)
        playerState.rotationY = startRotY
        playerState.targetRotationY = startRotY
        isLyingInBedRef.current = false
        setIsCharacterSleeping(false)
        setCharacterAction(isDiorama ? 'walking' : 'idle')
        setBedStage('none')
      }
    }

    if (isDiorama && isNight) {
      targetRotYRef.current = 0
    } else {
      targetRotYRef.current = cfg.rotationY
    }

    setExpression(isDiorama ? cfg.expression : 'happy')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Re-sync Diorama AI path when switching back from Explore/Tour to Diorama
  const prevGameModeRef = useRef(gameMode)
  useEffect(() => {
    if (prevGameModeRef.current !== gameMode) {
      const prevMode = prevGameModeRef.current
      prevGameModeRef.current = gameMode
      if (gameMode === 'diorama' && prevMode !== 'diorama' && groupRef.current) {
        const cfg = SCENARIOS[activePreset] || SCENARIOS.morning
        if (activePreset === 'night') {
          nightStageRef.current = 'walk_to_bed'
          nightTimerRef.current = 0
          targetRotYRef.current = cfg.bedsideRotY
        } else {
          targetRotYRef.current = cfg.rotationY
          const curPos = groupRef.current.position
          navQueueRef.current = computeNavPath([curPos.x, curPos.y, curPos.z], activePreset)
        }
      }
    }
  }, [gameMode, activePreset])

  // Wake-up trigger from Sleep HUD or User Action
  const prevWakeUpTrigger = useRef(wakeUpTrigger)
  useEffect(() => {
    if (wakeUpTrigger > prevWakeUpTrigger.current) {
      prevWakeUpTrigger.current = wakeUpTrigger
      setIsCharacterSleeping(false)
      setExpression('happy')
      if (activePreset === 'night') {
        setLightingPreset('morning')
      }
    }
  }, [wakeUpTrigger, activePreset, setIsCharacterSleeping, setLightingPreset])

  // Watch for lightingPreset / time of day changes -> Trigger systematized transitions
  useEffect(() => {
    if (currentPresetRef.current !== activePreset) {
      currentPresetRef.current = activePreset
      const isNight = activePreset === 'night'
      const cfg = SCENARIOS[activePreset] || SCENARIOS.morning

      if (isNight) {
        // Start night sequence: start with yawn, then plan path to bedside
        nightStageRef.current = 'night_yawn'
        nightTimerRef.current = 0
        targetRotYRef.current = cfg.bedsideRotY
        setIsCharacterSleeping(false)
        setBedStage('none')
      } else {
        // Daytime / Evening target
        targetRotYRef.current = cfg.rotationY
        setIsCharacterSleeping(false)

        // If not lying in bed, plan path immediately
        if (!isLyingInBedRef.current && groupRef.current) {
          const curPos = groupRef.current.position
          navQueueRef.current = computeNavPath([curPos.x, curPos.y, curPos.z], activePreset)
          setBedStage('none')
        }
      }

      if (cfg.sound) playSound(cfg.sound)
    }
  }, [activePreset, playSound, setIsCharacterSleeping, setBedStage])

  // Periodic natural blink
  useEffect(() => {
    let active = true
    const scheduleNextBlink = () => {
      const delay = 3200 + Math.random() * 2600
      blinkTimer.current = setTimeout(() => {
        if (!active) return
        setIsBlinking(true)
        setTimeout(() => {
          if (!active) return
          setIsBlinking(false)
          scheduleNextBlink()
        }, 110)
      }, delay)
    }
    scheduleNextBlink()

    return () => {
      active = false
      if (blinkTimer.current) clearTimeout(blinkTimer.current)
    }
  }, [])

  // Click handler: Kích hoạt vẫy tay chào người dùng, âm thanh vui tươi và bong bóng cảm xúc
  const handleClick = useCallback((e) => {
    if (e && e.stopPropagation) e.stopPropagation()
    const cfg = SCENARIOS[activePreset] || SCENARIOS.morning

    // Phát âm thanh thân thiện
    playSound('charHappy')

    // Kích hoạt vẫy tay chào người dùng (Waving Animation)
    wavingTimerRef.current = 2.2
    setIsWaving(true)
    safeSetExpression('happy')
    setIsBlinking(true)
    setTimeout(() => setIsBlinking(false), 120)
    setTimeout(() => {
      setIsWaving(false)
      safeSetExpression(cfg.expression)
    }, 2200)
  }, [activePreset, playSound, safeSetExpression])

  // Cursor Hover Feedback
  const handlePointerOver = useCallback((e) => {
    if (e && e.stopPropagation) e.stopPropagation()
    document.body.style.cursor = 'pointer'
  }, [])

  const handlePointerOut = useCallback((e) => {
    if (e && e.stopPropagation) e.stopPropagation()
    document.body.style.cursor = 'auto'
  }, [])

  // ─── Systematized Motion State Machine in Frame Loop ────────────────────────
  useFrame((state, delta) => {
    if (!groupRef.current) return
    const curPos = groupRef.current.position
    const clockTime = state.clock.elapsedTime
    const currentMode = useStore.getState().gameMode

    // Track head world position for decoupled floating VFX
    if (headGroupRef.current) {
      headGroupRef.current.getWorldPosition(headWorldPos.current)
    }

    // Update grounded blob shadow disc directly on floor (works on mobile even with real-time shadows disabled)
    if (blobShadowRef.current) {
      const lying = isLyingInBedRef.current
      const activePose = currentMode !== 'diorama' ? useStore.getState().explorePose : 'none'
      const isSitting = activePose === 'sit_chair' || activePose === 'sit_bed'
      blobShadowRef.current.visible = !lying && !isSitting
      if (!lying && !isSitting) {
        blobShadowRef.current.position.set(curPos.x, 0.011, curPos.z)
        const jumpScale = 1 - Math.min(0.45, playerState.jumpY * 0.45)
        blobShadowRef.current.scale.setScalar(jumpScale)
        _blobShadowMat.opacity = Math.max(0.25, 0.9 - playerState.jumpY * 0.5)
      }
    }

    // ── EXPLORE / GUIDED TOUR PLAYER CONTROLLER ──
    if (currentMode !== 'diorama') {
      if (isLyingInBedRef.current) {
        isLyingInBedRef.current = false
        nightStageRef.current = 'idle'
        curPos.set(-1.4, 0.007, 1.5)
        groupRef.current.rotation.set(0, Math.PI * 0.5, 0)
        playerState.rotationY = Math.PI * 0.5
        safeSetBedStage('none')
        safeSetIsCharacterSleeping(false)
        safeSetExpression('happy')
      }
      if (leftLegRef.current) leftLegRef.current.visible = true
      if (rightLegRef.current) rightLegRef.current.visible = true

      const moved = stepPlayer(delta, state.camera, groupRef, gaitPhaseRef)
      isMovingRef.current = moved

      if (moved) {
        safeSetCharacterAction('walking')
        safeSetExpression('happy')
        const phi = gaitPhaseRef.current

        const computeLeg = (phase) => {
          const sinP = Math.sin(phase)
          if (sinP > 0) {
            const kneeCushion = Math.sin(sinP * Math.PI) * 0.09
            return { rotX: sinP * 0.42, kneeX: kneeCushion, rotZ: 0.01 }
          } else {
            const swingT = -sinP
            const kneeLift = Math.sin(swingT * Math.PI) * 0.60
            return { rotX: -swingT * 0.44, kneeX: kneeLift, rotZ: -0.02 }
          }
        }

        const leftLegKine = computeLeg(phi)
        const rightLegKine = computeLeg((phi + Math.PI) % (Math.PI * 2))

        if (leftLegRef.current) {
          leftLegRef.current.rotation.x = playerState.isJumping ? -0.35 : leftLegKine.rotX
          leftLegRef.current.rotation.z = leftLegKine.rotZ
        }
        if (rightLegRef.current) {
          rightLegRef.current.rotation.x = playerState.isJumping ? 0.28 : rightLegKine.rotX
          rightLegRef.current.rotation.z = -rightLegKine.rotZ
        }
        if (leftKneeRef.current) leftKneeRef.current.rotation.x = playerState.isJumping ? 0.55 : leftLegKine.kneeX
        if (rightKneeRef.current) rightKneeRef.current.rotation.x = playerState.isJumping ? 0.45 : rightLegKine.kneeX

        if (upperBodyRef.current) {
          upperBodyRef.current.position.x = Math.sin(phi) * 0.012
          upperBodyRef.current.rotation.y = -Math.sin(phi) * 0.085
          upperBodyRef.current.rotation.z = Math.sin(phi) * 0.022
          upperBodyRef.current.rotation.x = playerState.isRunning ? 0.08 : 0.02
          const squashY = playerState.isJumping ? 1.04 : 1
          upperBodyRef.current.scale.set(1, squashY, 1)
        }
        if (leftArmRef.current) {
          leftArmRef.current.rotation.x = playerState.isJumping ? -0.65 : -Math.sin(phi) * 0.36
          leftArmRef.current.rotation.z = 0.08
        }
        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = playerState.isJumping ? -0.65 : Math.sin(phi) * 0.36
          rightArmRef.current.rotation.z = -0.08
          rightArmRef.current.rotation.y = 0
        }
        if (leftForearmRef.current) {
          leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(
            leftForearmRef.current.rotation.x,
            -0.2 - Math.max(0, Math.sin(phi)) * 0.25,
            delta * 8
          )
          leftForearmRef.current.rotation.z = THREE.MathUtils.lerp(leftForearmRef.current.rotation.z, 0, delta * 8)
        }
        if (rightForearmRef.current) {
          rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(
            rightForearmRef.current.rotation.x,
            -0.2 - Math.max(0, -Math.sin(phi)) * 0.25,
            delta * 8
          )
          rightForearmRef.current.rotation.z = THREE.MathUtils.lerp(rightForearmRef.current.rotation.z, 0, delta * 8)
        }
        if (headGroupRef.current) {
          headGroupRef.current.rotation.x = 0.03 + Math.abs(Math.sin(phi)) * 0.015
          headGroupRef.current.rotation.z = -Math.sin(phi) * 0.018
          headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, 0, delta * 6)
        }
      } else {
        const activePose = useStore.getState().explorePose
        const idleRate = Math.min(1, delta * 8)

        if (activePose === 'sit_chair') {
          safeSetCharacterAction('idle')
          safeSetExpression('happy')
          curPos.x = THREE.MathUtils.lerp(curPos.x, -1.78, idleRate)
          curPos.y = THREE.MathUtils.lerp(curPos.y, 0.14, idleRate)
          curPos.z = THREE.MathUtils.lerp(curPos.z, -1.18, idleRate)
          playerState.position.copy(curPos)

          const targetChairAngle = Math.PI / 4 + 0.2
          let angleDiff = (targetChairAngle - groupRef.current.rotation.y) % (Math.PI * 2)
          if (angleDiff > Math.PI) angleDiff -= Math.PI * 2
          if (angleDiff < -Math.PI) angleDiff += Math.PI * 2
          groupRef.current.rotation.y += angleDiff * idleRate
          playerState.rotationY = groupRef.current.rotation.y
          playerState.targetRotationY = targetChairAngle

          if (leftLegRef.current) {
            leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, -1.42, idleRate)
            leftLegRef.current.rotation.z = THREE.MathUtils.lerp(leftLegRef.current.rotation.z, -0.04, idleRate)
          }
          if (rightLegRef.current) {
            rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -1.42, idleRate)
            rightLegRef.current.rotation.z = THREE.MathUtils.lerp(rightLegRef.current.rotation.z, 0.04, idleRate)
          }
          if (leftKneeRef.current) leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftKneeRef.current.rotation.x, 1.45, idleRate)
          if (rightKneeRef.current) rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightKneeRef.current.rotation.x, 1.45, idleRate)
          if (upperBodyRef.current) {
            upperBodyRef.current.position.x = THREE.MathUtils.lerp(upperBodyRef.current.position.x, 0, idleRate)
            upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(upperBodyRef.current.rotation.x, -0.05, idleRate)
            upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(upperBodyRef.current.rotation.y, 0, idleRate)
            upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(upperBodyRef.current.rotation.z, 0, idleRate)
            upperBodyRef.current.scale.set(1, 1, 1)
          }
          if (leftArmRef.current) {
            leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -0.48 + Math.sin(clockTime * 6) * 0.04, idleRate)
            leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.14, idleRate)
          }
          if (rightArmRef.current) {
            rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.48 + Math.cos(clockTime * 6) * 0.04, idleRate)
            rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.14, idleRate)
          }
          if (leftForearmRef.current) leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, -0.72, idleRate)
          if (rightForearmRef.current) rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, -0.72, idleRate)
        } else if (activePose === 'sit_bed') {
          safeSetCharacterAction('idle')
          safeSetExpression('happy')
          curPos.x = THREE.MathUtils.lerp(curPos.x, -1.74, idleRate)
          curPos.y = THREE.MathUtils.lerp(curPos.y, 0.04, idleRate)
          curPos.z = THREE.MathUtils.lerp(curPos.z, 1.55, idleRate)
          playerState.position.copy(curPos)

          const targetBedAngle = Math.PI * 0.5
          let angleDiff = (targetBedAngle - groupRef.current.rotation.y) % (Math.PI * 2)
          if (angleDiff > Math.PI) angleDiff -= Math.PI * 2
          if (angleDiff < -Math.PI) angleDiff += Math.PI * 2
          groupRef.current.rotation.y += angleDiff * idleRate
          playerState.rotationY = groupRef.current.rotation.y
          playerState.targetRotationY = targetBedAngle

          if (leftLegRef.current) {
            leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, -1.35, idleRate)
            leftLegRef.current.rotation.z = THREE.MathUtils.lerp(leftLegRef.current.rotation.z, -0.05, idleRate)
          }
          if (rightLegRef.current) {
            rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -1.35, idleRate)
            rightLegRef.current.rotation.z = THREE.MathUtils.lerp(rightLegRef.current.rotation.z, 0.05, idleRate)
          }
          if (leftKneeRef.current) leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftKneeRef.current.rotation.x, 1.35 + Math.sin(clockTime * 1.8) * 0.08, idleRate)
          if (rightKneeRef.current) rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightKneeRef.current.rotation.x, 1.35 - Math.sin(clockTime * 1.8) * 0.08, idleRate)
          if (upperBodyRef.current) {
            upperBodyRef.current.position.x = THREE.MathUtils.lerp(upperBodyRef.current.position.x, 0, idleRate)
            upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(upperBodyRef.current.rotation.x, -0.06, idleRate)
            upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(upperBodyRef.current.rotation.y, 0, idleRate)
            upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(upperBodyRef.current.rotation.z, 0, idleRate)
            upperBodyRef.current.scale.set(1, 1, 1)
          }
          if (leftArmRef.current) {
            leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0.12, idleRate)
            leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.16, idleRate)
          }
          if (rightArmRef.current) {
            rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0.12, idleRate)
            rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.16, idleRate)
          }
          if (leftForearmRef.current) leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, -0.25, idleRate)
          if (rightForearmRef.current) rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, -0.25, idleRate)
        } else if (activePose === 'pet_cat') {
          safeSetCharacterAction('petting_cat')
          safeSetExpression('happy')
          const cx = playerState.catPos.x
          const cz = playerState.catPos.z
          const crouchX = Math.max(-3.1, Math.min(3.1, cx + 0.36))
          const crouchZ = Math.max(-3.1, Math.min(3.1, cz + 0.16))
          curPos.x = THREE.MathUtils.lerp(curPos.x, crouchX, idleRate)
          curPos.y = THREE.MathUtils.lerp(curPos.y, 0.007, idleRate)
          curPos.z = THREE.MathUtils.lerp(curPos.z, crouchZ, idleRate)
          playerState.position.copy(curPos)

          const targetPetAngle = Math.atan2(cx - curPos.x, cz - curPos.z)
          let angleDiff = (targetPetAngle - groupRef.current.rotation.y) % (Math.PI * 2)
          if (angleDiff > Math.PI) angleDiff -= Math.PI * 2
          if (angleDiff < -Math.PI) angleDiff += Math.PI * 2
          groupRef.current.rotation.y += angleDiff * idleRate
          playerState.rotationY = groupRef.current.rotation.y
          playerState.targetRotationY = targetPetAngle

          if (leftLegRef.current) {
            leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, -0.14, idleRate)
            leftLegRef.current.rotation.z = THREE.MathUtils.lerp(leftLegRef.current.rotation.z, -0.03, idleRate)
          }
          if (rightLegRef.current) {
            rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0.08, idleRate)
            rightLegRef.current.rotation.z = THREE.MathUtils.lerp(rightLegRef.current.rotation.z, 0.03, idleRate)
          }
          if (leftKneeRef.current) leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftKneeRef.current.rotation.x, 0.18, idleRate)
          if (rightKneeRef.current) rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightKneeRef.current.rotation.x, 0.08, idleRate)
          if (upperBodyRef.current) {
            upperBodyRef.current.position.x = THREE.MathUtils.lerp(upperBodyRef.current.position.x, 0, idleRate)
            upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(upperBodyRef.current.rotation.x, 0.30, idleRate)
            upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(upperBodyRef.current.rotation.y, 0.08, idleRate)
            upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(upperBodyRef.current.rotation.z, -0.02, idleRate)
            upperBodyRef.current.scale.set(1, 1, 1)
          }
          if (leftArmRef.current) {
            leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -0.36, idleRate)
            leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.12, idleRate)
          }
          if (leftForearmRef.current) leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, -0.45, idleRate)
          const petCycle = (clockTime * 0.416) % 1.0
          const strokeWave = Math.sin(petCycle * Math.PI * 2)
          if (rightArmRef.current) {
            rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -1.04 - strokeWave * 0.08, delta * 8)
            rightArmRef.current.rotation.y = THREE.MathUtils.lerp(rightArmRef.current.rotation.y, 0.12, delta * 6)
            rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.06, delta * 6)
          }
          if (rightForearmRef.current) {
            rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, -0.42 + strokeWave * 0.08, delta * 8)
          }
        } else {
          safeSetCharacterAction('idle')
          if (leftLegRef.current) {
            leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, playerState.isJumping ? -0.25 : 0, idleRate)
            leftLegRef.current.rotation.z = THREE.MathUtils.lerp(leftLegRef.current.rotation.z, -0.025, idleRate)
          }
          if (rightLegRef.current) {
            rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, playerState.isJumping ? 0.2 : 0, idleRate)
            rightLegRef.current.rotation.z = THREE.MathUtils.lerp(rightLegRef.current.rotation.z, 0.025, idleRate)
          }
          if (leftKneeRef.current) leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftKneeRef.current.rotation.x, playerState.isJumping ? 0.45 : 0.02, idleRate)
          if (rightKneeRef.current) rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightKneeRef.current.rotation.x, playerState.isJumping ? 0.45 : 0.02, idleRate)

          if (upperBodyRef.current) {
            upperBodyRef.current.position.x = THREE.MathUtils.lerp(upperBodyRef.current.position.x, 0, idleRate)
            upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(upperBodyRef.current.rotation.x, 0, idleRate)
            upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(upperBodyRef.current.rotation.y, 0, idleRate)
            upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(upperBodyRef.current.rotation.z, 0, idleRate)
            upperBodyRef.current.scale.set(1, 1, 1)
          }

          if (wavingTimerRef.current > 0) {
            wavingTimerRef.current -= delta
            safeSetExpression('happy')
            if (rightArmRef.current) {
              rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -1.75, delta * 8)
              rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.52, delta * 8)
              rightArmRef.current.rotation.y = 0.16
            }
            if (rightForearmRef.current) {
              rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, -0.38 + Math.cos(clockTime * 8.5) * 0.12, delta * 12)
              rightForearmRef.current.rotation.z = THREE.MathUtils.lerp(rightForearmRef.current.rotation.z, -0.35 + Math.sin(clockTime * 8.5) * 0.22, delta * 12)
            }
          } else {
            if (leftArmRef.current) {
              leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0.04, idleRate)
              leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.08, idleRate)
            }
            if (rightArmRef.current) {
              rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0.04, idleRate)
              rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.08, idleRate)
              rightArmRef.current.rotation.y = THREE.MathUtils.lerp(rightArmRef.current.rotation.y, 0, idleRate)
            }
            if (leftForearmRef.current) {
              leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, -0.22, idleRate)
              leftForearmRef.current.rotation.z = THREE.MathUtils.lerp(leftForearmRef.current.rotation.z, 0, idleRate)
            }
            if (rightForearmRef.current) {
              rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, -0.22, idleRate)
              rightForearmRef.current.rotation.z = THREE.MathUtils.lerp(rightForearmRef.current.rotation.z, 0, idleRate)
            }
          }
        }

        if (chestRef.current) {
          const breathCycle = Math.sin(clockTime * 1.5) * 0.024
          chestRef.current.scale.z = 1 + breathCycle
          chestRef.current.scale.x = 1 + breathCycle * 0.35
          chestRef.current.scale.y = 1
        }
        if (headGroupRef.current) {
          const targetHeadRotY = activePose === 'pet_cat' ? -0.1 : THREE.MathUtils.clamp(state.pointer.x * 0.26, -0.38, 0.38)
          const targetHeadRotX = activePose === 'pet_cat' ? 0.28 : THREE.MathUtils.clamp(-state.pointer.y * 0.16, -0.20, 0.20)
          const targetHeadRotZ = activePose === 'pet_cat' ? 0.04 : 0
          headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, targetHeadRotY, delta * 4)
          headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, targetHeadRotX, delta * 4)
          headGroupRef.current.rotation.z = THREE.MathUtils.lerp(headGroupRef.current.rotation.z, targetHeadRotZ, delta * 4)
        }
      }
      return
    }

    // Keep playerState synced during Diorama mode as well for Minimap tracking
    playerState.position.copy(curPos)
    playerState.rotationY = groupRef.current.rotation.y

    // ── CASE A: WAKING UP FROM BED (Smooth 4-Stage Biomechanical Awakening) ──
    if (isLyingInBedRef.current && activePreset !== 'night') {
      isMovingRef.current = false
      safeSetIsCharacterSleeping(false)
      wakeTimerRef.current += delta
      const wt = wakeTimerRef.current
      safeSetCharacterAction('sitting_bed')

      if (wt < 0.8) {
        // Giai đoạn 1: Cựa mình mở mắt, mỉm cười chào ngày mới
        safeSetBedStage('wake_stir')
        safeSetExpression('happy')
        if (headGroupRef.current) {
          headGroupRef.current.rotation.x = 0.08 + Math.sin(wt * 6) * 0.04
        }
      } else if (wt < 2.4) {
        // Giai đoạn 2: Nâng người ngồi dậy trên nệm (Quaternions slerp mượt mà từ nằm -> ngồi thẳng)
        safeSetBedStage('wake_sit')
        const p = Math.min(1, (wt - 0.8) / 1.6)
        const s = p * p * (3 - 2 * p)

        curPos.x = -2.585
        curPos.y = THREE.MathUtils.lerp(0.455, 0.007, s)
        curPos.z = 1.86

        _qTemp.slerpQuaternions(_qSleep, _qSitBed, s)
        groupRef.current.quaternion.copy(_qTemp)

        // Hông gập từ 0 -> -1.45 đồng bộ khi thân người ngồi dậy, chân duỗi thẳng trên nệm
        const hipAngle = THREE.MathUtils.lerp(0, -1.45, s)
        if (leftLegRef.current) leftLegRef.current.rotation.x = hipAngle
        if (rightLegRef.current) rightLegRef.current.rotation.x = hipAngle
        if (leftKneeRef.current) leftKneeRef.current.rotation.x = 0
        if (rightKneeRef.current) rightKneeRef.current.rotation.x = 0

        // Hai tay chống xuống mặt nệm bên cạnh hông để đẩy người dậy
        const armAngle = THREE.MathUtils.lerp(-0.15, 0.22, s)
        const forearmAngle = THREE.MathUtils.lerp(-0.78, 0, s)
        if (leftArmRef.current) leftArmRef.current.rotation.x = armAngle
        if (rightArmRef.current) rightArmRef.current.rotation.x = armAngle
        if (leftForearmRef.current) leftForearmRef.current.rotation.x = forearmAngle
        if (rightForearmRef.current) rightForearmRef.current.rotation.x = forearmAngle
      } else if (wt < 4.0) {
        // Giai đoạn 3: Trượt ra mép giường và đung đưa chân qua mép nệm (ngồi thõng chân bên mép giường)
        safeSetBedStage('wake_swing_legs')
        const p = Math.min(1, (wt - 2.4) / 1.6)
        const s = p * p * (3 - 2 * p)

        curPos.x = THREE.MathUtils.lerp(-2.585, -2.12, s)
        curPos.y = 0.007
        curPos.z = 1.86
        groupRef.current.rotation.set(0, Math.PI * 0.5, 0)

        // Hai chân thõng nhẹ nhàng qua mép nệm: đầu gối gập 0 -> 1.45
        const kneeAngle = THREE.MathUtils.lerp(0, 1.45, s)
        if (leftLegRef.current) leftLegRef.current.rotation.x = -1.45
        if (rightLegRef.current) rightLegRef.current.rotation.x = -1.45
        if (leftKneeRef.current) leftKneeRef.current.rotation.x = kneeAngle
        if (rightKneeRef.current) rightKneeRef.current.rotation.x = kneeAngle

        // Hai tay chuyển về đặt lên đùi
        const armAngle = THREE.MathUtils.lerp(0.22, -0.35, s)
        const forearmAngle = THREE.MathUtils.lerp(0, -0.28, s)
        if (leftArmRef.current) leftArmRef.current.rotation.x = armAngle
        if (rightArmRef.current) rightArmRef.current.rotation.x = armAngle
        if (leftForearmRef.current) leftForearmRef.current.rotation.x = forearmAngle
        if (rightForearmRef.current) rightForearmRef.current.rotation.x = forearmAngle
      } else if (wt < 5.2) {
        // Giai đoạn 4: Chống tay, dồn trọng tâm đứng vững xuống sàn gỗ ngay trước giường
        safeSetBedStage('wake_stand')
        const p = Math.min(1, (wt - 4.0) / 1.2)
        const s = p * p * (3 - 2 * p)

        curPos.x = THREE.MathUtils.lerp(-2.12, -1.62, s)
        curPos.y = 0.007
        curPos.z = 1.86

        const rotY = THREE.MathUtils.lerp(Math.PI * 0.5, 0.15, s)
        groupRef.current.rotation.set(0, rotY, 0)

        // Hông và đầu gối duỗi thẳng đứng vững
        const hipAngle = THREE.MathUtils.lerp(-1.45, 0, s)
        const kneeAngle = THREE.MathUtils.lerp(1.45, 0, s)
        if (leftLegRef.current) leftLegRef.current.rotation.x = hipAngle
        if (rightLegRef.current) rightLegRef.current.rotation.x = hipAngle
        if (leftKneeRef.current) leftKneeRef.current.rotation.x = kneeAngle
        if (rightKneeRef.current) rightKneeRef.current.rotation.x = kneeAngle

        const armAngle = THREE.MathUtils.lerp(-0.35, 0, s)
        const forearmAngle = THREE.MathUtils.lerp(-0.28, 0, s)
        if (leftArmRef.current) leftArmRef.current.rotation.x = armAngle
        if (rightArmRef.current) rightArmRef.current.rotation.x = armAngle
        if (leftForearmRef.current) leftForearmRef.current.rotation.x = forearmAngle
        if (rightForearmRef.current) rightForearmRef.current.rotation.x = forearmAngle
      } else {
        // Đã đứng vững trên sàn phòng
        safeSetBedStage('none')
        isLyingInBedRef.current = false
        wakeTimerRef.current = 0
        groupRef.current.rotation.set(0, 0.15, 0)
        curPos.y = 0.007
        if (leftLegRef.current) leftLegRef.current.rotation.x = 0
        if (rightLegRef.current) rightLegRef.current.rotation.x = 0
        if (leftKneeRef.current) leftKneeRef.current.rotation.x = 0
        if (rightKneeRef.current) rightKneeRef.current.rotation.x = 0

        // Tạo lộ trình tránh vật cản tới điểm kịch bản ban ngày
        navQueueRef.current = computeNavPath([curPos.x, curPos.y, curPos.z], activePreset)
      }
      return
    }

    // ── CASE B: NIGHT SEQUENCE (Yawn -> Walk -> Settle -> Sit -> Swing Legs -> Recline -> Sleeping) ──
    if (activePreset === 'night') {
      const stage = nightStageRef.current

      if (stage === 'night_yawn') {
        nightTimerRef.current += delta
        safeSetCharacterAction('idle')
        safeSetExpression('tired')

        // Ngáp dài mệt mỏi — tay phải đưa lên miệng, đầu ngửa ra sau
        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -1.25, delta * 6)
          rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.42, delta * 6)
        }
        if (rightForearmRef.current) {
          rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, -1.55, delta * 6)
        }
        // Tay trái buông lơi tự nhiên
        if (leftArmRef.current) {
          leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0.05, delta * 4)
          leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.04, delta * 4)
          leftArmRef.current.rotation.y = THREE.MathUtils.lerp(leftArmRef.current.rotation.y, 0, delta * 4)
        }
        if (leftForearmRef.current) {
          leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, 0, delta * 4)
          leftForearmRef.current.rotation.z = THREE.MathUtils.lerp(leftForearmRef.current.rotation.z, 0, delta * 4)
        }
        if (headGroupRef.current) {
          headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, 0.18, delta * 4)
          headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, 0, delta * 4)
          headGroupRef.current.rotation.z = THREE.MathUtils.lerp(headGroupRef.current.rotation.z, 0, delta * 4)
        }
        // Thân trên thả lỏng
        if (upperBodyRef.current) {
          upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(upperBodyRef.current.rotation.x, 0.04, delta * 4)
          upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(upperBodyRef.current.rotation.y, 0, delta * 4)
          upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(upperBodyRef.current.rotation.z, 0, delta * 4)
          upperBodyRef.current.position.x = THREE.MathUtils.lerp(upperBodyRef.current.position.x, 0, delta * 4)
          upperBodyRef.current.position.y = THREE.MathUtils.lerp(upperBodyRef.current.position.y, 0, delta * 4)
        }

        if (nightTimerRef.current > 1.8) {
          nightStageRef.current = 'walk_to_bed'
          nightTimerRef.current = 0
          navQueueRef.current = computeNavPath([curPos.x, curPos.y, curPos.z], 'bedside')
        }
        return
      }

      if (stage === 'walk_to_bed') {
        safeSetCharacterAction('walking')
        safeSetIsCharacterSleeping(false)

        if (navQueueRef.current.length > 0) {
          const currentWaypoint = navQueueRef.current[0]
          const dx = currentWaypoint.x - curPos.x
          const dz = currentWaypoint.z - curPos.z
          const dist = Math.hypot(dx, dz)

          if (dist > 0.08) {
            isMovingRef.current = true
            // Tốc độ giảm dần khi gần đích — mô phỏng bước chân ngái ngủ chậm lại tự nhiên
            const proximityFactor = Math.min(1, dist / 0.5)
            const moveSpeed = 1.25 * (0.5 + 0.5 * proximityFactor)
            const stepDist = Math.min(dist, moveSpeed * delta)
            curPos.x += (dx / dist) * stepDist
            curPos.z += (dz / dist) * stepDist

            const moveAngle = Math.atan2(dx, dz)
            let angleDiff = (moveAngle - groupRef.current.rotation.y) % (Math.PI * 2)
            if (angleDiff > Math.PI) angleDiff -= Math.PI * 2
            if (angleDiff < -Math.PI) angleDiff += Math.PI * 2
            groupRef.current.rotation.y += angleDiff * Math.min(1, delta * 12)

            const strideLength = 0.54
            // Biên độ bước chân giảm khi gần đích
            const gaitAmp = 0.5 + 0.5 * proximityFactor
            gaitPhaseRef.current = (gaitPhaseRef.current + (stepDist / strideLength) * Math.PI * 2) % (Math.PI * 2)
            const phi = gaitPhaseRef.current

            // Natural Biomechanical Leg Kinematics with Stance Cushioning & Parabolic Swing Arc
            const computeLeg = (phase) => {
              const sinP = Math.sin(phase)
              if (sinP > 0) {
                // Stance phase: tiếp đất hấp thụ xung lực rồi đẩy người về sau
                const kneeCushion = Math.sin(sinP * Math.PI) * 0.08 * gaitAmp
                return { rotX: sinP * 0.38 * gaitAmp, kneeX: kneeCushion, rotZ: 0.01 }
              } else {
                // Swing phase: nhấc gối lướt chân qua phía trước
                const swingT = -sinP
                const kneeLift = Math.sin(swingT * Math.PI) * 0.55 * gaitAmp
                return { rotX: -swingT * 0.40 * gaitAmp, kneeX: kneeLift, rotZ: -0.02 }
              }
            }

            const leftLegKine = computeLeg(phi)
            const rightLegKine = computeLeg((phi + Math.PI) % (Math.PI * 2))

            if (leftLegRef.current) {
              leftLegRef.current.rotation.x = leftLegKine.rotX
              leftLegRef.current.rotation.z = leftLegKine.rotZ
            }
            if (rightLegRef.current) {
              rightLegRef.current.rotation.x = rightLegKine.rotX
              rightLegRef.current.rotation.z = -rightLegKine.rotZ
            }
            if (leftKneeRef.current) leftKneeRef.current.rotation.x = leftLegKine.kneeX
            if (rightKneeRef.current) rightKneeRef.current.rotation.x = rightLegKine.kneeX

            // Pelvis Gentle Bounce (1.4cm êm dịu, không giật nảy)
            curPos.y = 0.007 + Math.abs(Math.sin(phi)) * 0.014 * gaitAmp
            if (upperBodyRef.current) {
              upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(upperBodyRef.current.rotation.x, 0.06, delta * 4)
              // Pelvis lateral sway & spine counter-rotation
              upperBodyRef.current.position.x = Math.sin(phi) * 0.010 * gaitAmp
              upperBodyRef.current.rotation.y = -Math.sin(phi) * 0.075 * gaitAmp
              upperBodyRef.current.rotation.z = Math.sin(phi) * 0.018 * gaitAmp
            }
            if (headGroupRef.current) {
              headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, 0.10 + Math.abs(Math.sin(phi)) * 0.015, delta * 6)
            }

            // Tay ngáp dần hạ xuống mượt mà khi đi, vung tay mềm mại có quán tính cẳng tay
            const armSwingAmp = 0.28 * gaitAmp
            if (rightArmRef.current) {
              rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, Math.sin(phi) * armSwingAmp, delta * 5)
              rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.04, delta * 5)
            }
            if (rightForearmRef.current) {
              const targetRightForearmX = -0.15 - Math.max(0, -Math.sin(phi)) * 0.22 * gaitAmp
              rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, targetRightForearmX, delta * 5)
            }
            if (leftArmRef.current) {
              leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -Math.sin(phi) * armSwingAmp, delta * 5)
              leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.04, delta * 5)
            }
            if (leftForearmRef.current) {
              const targetLeftForearmX = -0.15 - Math.max(0, Math.sin(phi)) * 0.22 * gaitAmp
              leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, targetLeftForearmX, delta * 5)
            }
          } else {
            navQueueRef.current.shift()
          }
        } else {
          // Đến cạnh giường -> Chuyển sang giai đoạn dừng lại ổn định trước khi ngồi
          nightStageRef.current = 'settle_at_bedside'
          nightTimerRef.current = 0
          isMovingRef.current = false
        }
        return
      }

      // ── GIAI ĐOẠN 3: Dừng lại ổn định bên cạnh đuôi giường (0.8s) ──
      // Nhân vật dừng tại điểm [-1.62, 0.007, 1.86] trên sàn gỗ ngay trước giường (không clip nệm/khung giường)
      if (stage === 'settle_at_bedside') {
        safeSetCharacterAction('idle')
        safeSetIsCharacterSleeping(false)
        safeSetBedStage('settle_bedside')
        nightTimerRef.current += delta
        // Ổn định vị trí tại điểm bedside trên sàn phòng, căn thẳng trục nằm Z = 1.86
        curPos.x = THREE.MathUtils.lerp(curPos.x, -1.62, delta * 8)
        curPos.y = THREE.MathUtils.lerp(curPos.y, 0.007, delta * 10)
        curPos.z = THREE.MathUtils.lerp(curPos.z, 1.86, delta * 8)

        // Xoay người từ từ hướng ra ngoài phòng (+X), lưng hướng về đầu giường
        const targetRotY = Math.PI * 0.5
        let rotDiff = (targetRotY - groupRef.current.rotation.y) % (Math.PI * 2)
        if (rotDiff > Math.PI) rotDiff -= Math.PI * 2
        if (rotDiff < -Math.PI) rotDiff += Math.PI * 2
        groupRef.current.rotation.y += rotDiff * Math.min(1, delta * 6)

        // Chân duỗi thẳng đứng vững trên sàn phòng
        if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, delta * 6)
        if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, delta * 6)
        if (leftKneeRef.current) leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftKneeRef.current.rotation.x, 0, delta * 6)
        if (rightKneeRef.current) rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightKneeRef.current.rotation.x, 0, delta * 6)

        // Thân trên ổn định, thở nhẹ nhõm
        if (upperBodyRef.current) {
          upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(upperBodyRef.current.rotation.x, 0.03, delta * 5)
          upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(upperBodyRef.current.rotation.y, 0, delta * 5)
          upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(upperBodyRef.current.rotation.z, 0, delta * 5)
          upperBodyRef.current.position.x = THREE.MathUtils.lerp(upperBodyRef.current.position.x, 0, delta * 6)
          upperBodyRef.current.position.y = THREE.MathUtils.lerp(upperBodyRef.current.position.y, 0, delta * 6)
        }

        // Tay buông tự nhiên hai bên hông
        if (leftArmRef.current) {
          leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0.03, delta * 5)
          leftArmRef.current.rotation.y = THREE.MathUtils.lerp(leftArmRef.current.rotation.y, 0, delta * 5)
          leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.04, delta * 5)
        }
        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0.03, delta * 5)
          rightArmRef.current.rotation.y = THREE.MathUtils.lerp(rightArmRef.current.rotation.y, 0, delta * 5)
          rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.04, delta * 5)
        }
        if (leftForearmRef.current) {
          leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, 0, delta * 5)
          leftForearmRef.current.rotation.z = THREE.MathUtils.lerp(leftForearmRef.current.rotation.z, 0, delta * 5)
        }
        if (rightForearmRef.current) {
          rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, 0, delta * 5)
          rightForearmRef.current.rotation.z = THREE.MathUtils.lerp(rightForearmRef.current.rotation.z, 0, delta * 5)
        }

        // Đầu nhìn hơi cúi mệt mỏi
        if (headGroupRef.current) {
          headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, 0.10, delta * 5)
          headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, 0, delta * 5)
          headGroupRef.current.rotation.z = THREE.MathUtils.lerp(headGroupRef.current.rotation.z, 0, delta * 5)
        }

        safeSetExpression('tired')

        if (nightTimerRef.current > 0.8) {
          nightStageRef.current = 'sit_at_bed'
          nightTimerRef.current = 0
          isLyingInBedRef.current = true
          playSound('charTired')
        }
        return
      }

      // ── GIAI ĐOẠN 4: Ngồi xuống mép nệm & Tay chống mặt nệm (sit_at_bed — 2.0s) ──
      if (stage === 'sit_at_bed') {
        isLyingInBedRef.current = true
        safeSetCharacterAction('sitting_bed')
        safeSetIsCharacterSleeping(false)
        safeSetBedStage('sit_at_bed')
        nightTimerRef.current += delta
        const p = Math.min(1, nightTimerRef.current / 2.0)
        const s = p * p * (3 - 2 * p) // Hermite smoothstep

        // Trượt hông từ vị trí đứng sàn [-1.62] vào mép nệm [-2.12], giữ trục Z = 1.86 chuẩn
        curPos.x = THREE.MathUtils.lerp(-1.62, -2.12, s)
        curPos.z = 1.86
        // Khi hông chạm nệm (s > 0.45): nệm nhún nhẹ sitBounce
        const sitBounce = s < 0.45 ? 0 : Math.sin((s - 0.45) / 0.55 * Math.PI) * 0.010
        curPos.y = THREE.MathUtils.lerp(0.007, 0.007 - sitBounce, 1)

        const targetSitRotY = Math.PI * 0.5
        groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetSitRotY, delta * 5)
        groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, 0, delta * 5)
        groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, 0, delta * 5)

        // Hông gập -1.45 (đùi phẳng trên mặt nệm), đầu gối gập +1.45 (bắp chân thõng xuống mép giường)
        const hipEase = Math.min(1, s * 1.35)
        const kneeEase = Math.max(0, (s - 0.12) / 0.88)
        const hipS = hipEase * hipEase * (3 - 2 * hipEase)
        const kneeS = kneeEase * kneeEase * (3 - 2 * kneeEase)

        if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, -1.45 * hipS, delta * 6)
        if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -1.45 * hipS, delta * 6)
        if (leftKneeRef.current) leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftKneeRef.current.rotation.x, 1.45 * kneeS, delta * 6)
        if (rightKneeRef.current) rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightKneeRef.current.rotation.x, 1.45 * kneeS, delta * 6)

        // Hai tay hạ xuống và CHỐNG TRỰC TIẾP LÊN MẶT NỆM bên cạnh hông (Y = 0.378 mặt nệm lò xo)
        const handContactEase = Math.max(0, (s - 0.3) / 0.7)
        const hcS = handContactEase * handContactEase * (3 - 2 * handContactEase)
        const targetArmX = THREE.MathUtils.lerp(0.03, -0.25, hcS)
        const targetArmZ = THREE.MathUtils.lerp(0.04, 0.12, hcS)
        const targetForearmX = THREE.MathUtils.lerp(0, -0.38, hcS)

        if (leftArmRef.current) {
          leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, targetArmX, delta * 5)
          leftArmRef.current.rotation.y = THREE.MathUtils.lerp(leftArmRef.current.rotation.y, 0, delta * 5)
          leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, targetArmZ, delta * 5)
        }
        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, targetArmX, delta * 5)
          rightArmRef.current.rotation.y = THREE.MathUtils.lerp(rightArmRef.current.rotation.y, 0, delta * 5)
          rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -targetArmZ, delta * 5)
        }
        if (leftForearmRef.current) {
          leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, targetForearmX, delta * 5)
          leftForearmRef.current.rotation.z = THREE.MathUtils.lerp(leftForearmRef.current.rotation.z, 0, delta * 5)
        }
        if (rightForearmRef.current) {
          rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, targetForearmX, delta * 5)
          rightForearmRef.current.rotation.z = THREE.MathUtils.lerp(rightForearmRef.current.rotation.z, 0, delta * 5)
        }

        // Thân trên ngả nhẹ về trước với micro-sway thở ngái ngủ
        if (upperBodyRef.current) {
          const breathSway = Math.sin(clockTime * 1.2) * 0.008
          upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(upperBodyRef.current.rotation.x, 0.10 + breathSway, delta * 4)
          upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(upperBodyRef.current.rotation.y, 0, delta * 4)
          upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(upperBodyRef.current.rotation.z, 0, delta * 4)
          upperBodyRef.current.position.x = THREE.MathUtils.lerp(upperBodyRef.current.position.x, 0, delta * 5)
          upperBodyRef.current.position.y = THREE.MathUtils.lerp(upperBodyRef.current.position.y, 0, delta * 5)
        }

        // Đầu gật nhẹ — ngái ngủ
        if (headGroupRef.current) {
          const headNod = Math.sin(clockTime * 1.5) * 0.04
          const headSway = Math.sin(clockTime * 0.8) * 0.02
          headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, 0.16 + headNod, delta * 4)
          headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, headSway, delta * 3)
          headGroupRef.current.rotation.z = THREE.MathUtils.lerp(headGroupRef.current.rotation.z, 0, delta * 4)
        }
        safeSetExpression('tired')

        if (nightTimerRef.current > 2.0) {
          nightStageRef.current = 'swing_legs_in'
          nightTimerRef.current = 0
        }
        return
      }

      // ── GIAI ĐOẠN 5: Đưa hai chân lên nệm & Với tay tới mép chăn (swing_legs_in — 2.2s) ──
      if (stage === 'swing_legs_in') {
        isLyingInBedRef.current = true
        safeSetCharacterAction('sitting_bed')
        safeSetBedStage('swing_legs_in')
        nightTimerRef.current += delta
        const p = Math.min(1, nightTimerRef.current / 2.2)
        const s = p * p * (3 - 2 * p)

        // Hông dịch chuyển từ mép nệm [-2.12] về vị trí nằm ngửa [-2.585]
        curPos.x = THREE.MathUtils.lerp(-2.12, -2.585, s)
        curPos.y = 0.007
        curPos.z = 1.86

        groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, 0, delta * 6)
        groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, Math.PI * 0.5, delta * 6)
        groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, 0, delta * 6)

        // Hai chân duỗi thẳng ra nệm: đầu gối mở từ 1.45 -> 0.0 (gót và bắp chân tiếp xúc phẳng mặt nệm)
        // Chân trái nâng lên trước, chân phải nối tiếp tạo bất đối xứng tự nhiên
        const leftKneeEase = Math.min(1, s * 1.2)
        const rightKneeEase = Math.min(1, Math.max(0, (s - 0.10) * 1.25))
        const lkS = leftKneeEase * leftKneeEase * (3 - 2 * leftKneeEase)
        const rkS = rightKneeEase * rightKneeEase * (3 - 2 * rightKneeEase)

        if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, -1.45, delta * 5)
        if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -1.45, delta * 5)
        if (leftKneeRef.current) leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(1.45, 0, lkS)
        if (rightKneeRef.current) rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(1.45, 0, rkS)

        // Tay: Nửa đầu chống mặt nệm đẩy hông lùi; Nửa sau với tay về phía trước nắm mép chăn gập
        let targetArmX, targetArmZ, targetForearmX
        if (s < 0.55) {
          // Chống tay xuống nệm bên cạnh/phía sau hông để tạo đòn bẩy
          const pushPhase = s / 0.55
          targetArmX = THREE.MathUtils.lerp(-0.25, 0.18, pushPhase)
          targetArmZ = THREE.MathUtils.lerp(0.12, 0.15, pushPhase)
          targetForearmX = THREE.MathUtils.lerp(-0.38, -0.15, pushPhase)
        } else {
          // Nhấc tay khỏi nệm và vươn tay về phía trước mép chăn bông
          const reachPhase = (s - 0.55) / 0.45
          const reachS = reachPhase * reachPhase * (3 - 2 * reachPhase)
          targetArmX = THREE.MathUtils.lerp(0.18, -0.55, reachS)
          targetArmZ = THREE.MathUtils.lerp(0.15, 0.08, reachS)
          targetForearmX = THREE.MathUtils.lerp(-0.15, -0.40, reachS)
        }

        if (leftArmRef.current) {
          leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, targetArmX, delta * 5)
          leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, targetArmZ, delta * 5)
          leftArmRef.current.rotation.y = THREE.MathUtils.lerp(leftArmRef.current.rotation.y, 0, delta * 5)
        }
        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, targetArmX, delta * 5)
          rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -targetArmZ, delta * 5)
          rightArmRef.current.rotation.y = THREE.MathUtils.lerp(rightArmRef.current.rotation.y, 0, delta * 5)
        }
        if (leftForearmRef.current) {
          leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, targetForearmX, delta * 5)
          leftForearmRef.current.rotation.z = THREE.MathUtils.lerp(leftForearmRef.current.rotation.z, 0, delta * 5)
        }
        if (rightForearmRef.current) {
          rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, targetForearmX, delta * 5)
          rightForearmRef.current.rotation.z = THREE.MathUtils.lerp(rightForearmRef.current.rotation.z, 0, delta * 5)
        }

        // Thân trên ngả nhẹ ra sau cân bằng trọng tâm khi chân nhấc lên (lean-back)
        if (upperBodyRef.current) {
          const leanBack = Math.sin(s * Math.PI) * 0.10
          upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(upperBodyRef.current.rotation.x, 0.08 - leanBack, delta * 4)
          upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(upperBodyRef.current.rotation.y, 0, delta * 4)
          upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(upperBodyRef.current.rotation.z, 0, delta * 4)
          upperBodyRef.current.position.x = THREE.MathUtils.lerp(upperBodyRef.current.position.x, 0, delta * 5)
          upperBodyRef.current.position.y = THREE.MathUtils.lerp(upperBodyRef.current.position.y, 0, delta * 5)
        }

        // Đầu nhìn xuống theo dõi chân và tay với mép chăn
        if (headGroupRef.current) {
          headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, 0.14, delta * 4)
          headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, 0, delta * 4)
          headGroupRef.current.rotation.z = THREE.MathUtils.lerp(headGroupRef.current.rotation.z, 0, delta * 4)
        }

        if (nightTimerRef.current > 2.2) {
          nightStageRef.current = 'recline_to_pillow'
          nightTimerRef.current = 0
        }
        return
      }

      // ── GIAI ĐOẠN 6: Ngả lưng xuống gối & Kéo chăn bông phủ kín ngực (recline_to_pillow — 3.0s) ──
      if (stage === 'recline_to_pillow') {
        isLyingInBedRef.current = true
        safeSetBedStage('recline_to_pillow')
        nightTimerRef.current += delta
        const p = Math.min(1, nightTimerRef.current / 3.0)
        const s = p * p * (3 - 2 * p)

        curPos.x = -2.585
        curPos.z = 1.86
        curPos.y = THREE.MathUtils.lerp(0.007, 0.455, s)

        // Slerp Quaternion ngả lưng êm ái từ ngồi -> nằm ngửa
        _qTemp.slerpQuaternions(_qSitBed, _qSleep, s)
        groupRef.current.quaternion.copy(_qTemp)

        // Khớp hông mở từ -1.45 -> 0.0 đồng tốc với độ ngả lưng: hai chân giữ nguyên trên mặt nệm
        const hipAngle = -1.45 * (1 - s)
        if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, hipAngle, delta * 5)
        if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, hipAngle, delta * 5)
        if (leftKneeRef.current) leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftKneeRef.current.rotation.x, 0, delta * 5)
        if (rightKneeRef.current) rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightKneeRef.current.rotation.x, 0, delta * 5)

        // Hai tay giữ mép chăn bông kéo lên qua ngực, rồi buông nhẹ lên dải lụa gập
        const armAngle = THREE.MathUtils.lerp(-0.55, -0.15, s)
        const forearmAngle = THREE.MathUtils.lerp(-0.40, -0.78, s)
        if (leftArmRef.current) {
          leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, armAngle, delta * 4)
          leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, THREE.MathUtils.lerp(0.08, 0.25, s), delta * 3.5)
          leftArmRef.current.rotation.y = THREE.MathUtils.lerp(leftArmRef.current.rotation.y, THREE.MathUtils.lerp(0, 0.08, s), delta * 3.5)
        }
        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, armAngle * 0.96, delta * 3.8)
          rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, THREE.MathUtils.lerp(-0.08, -0.25, s), delta * 3.5)
          rightArmRef.current.rotation.y = THREE.MathUtils.lerp(rightArmRef.current.rotation.y, THREE.MathUtils.lerp(0, -0.08, s), delta * 3.5)
        }
        if (leftForearmRef.current) {
          leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, forearmAngle, delta * 3.5)
          leftForearmRef.current.rotation.z = THREE.MathUtils.lerp(leftForearmRef.current.rotation.z, THREE.MathUtils.lerp(0, 0.15, s), delta * 3)
        }
        if (rightForearmRef.current) {
          rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, forearmAngle * 0.96, delta * 3.5)
          rightForearmRef.current.rotation.z = THREE.MathUtils.lerp(rightForearmRef.current.rotation.z, THREE.MathUtils.lerp(0, -0.15, s), delta * 3)
        }

        // Thân trên duỗi phẳng dần
        if (upperBodyRef.current) {
          upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(upperBodyRef.current.rotation.x, THREE.MathUtils.lerp(0.08, 0, s), delta * 3.5)
          upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(upperBodyRef.current.rotation.y, 0, delta * 4)
          upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(upperBodyRef.current.rotation.z, 0, delta * 4)
          upperBodyRef.current.position.x = THREE.MathUtils.lerp(upperBodyRef.current.position.x, 0, delta * 5)
          upperBodyRef.current.position.y = THREE.MathUtils.lerp(upperBodyRef.current.position.y, 0, delta * 5)
        }

        // Đầu tiếp xúc với gối ngủ — nghiêng nhẹ sang má, thư giãn
        if (headGroupRef.current) {
          headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, THREE.MathUtils.lerp(0.14, 0.08, s), delta * 3.5)
          headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, THREE.MathUtils.lerp(0, 0.06, s), delta * 3)
          headGroupRef.current.rotation.z = THREE.MathUtils.lerp(headGroupRef.current.rotation.z, THREE.MathUtils.lerp(0, 0.03, s), delta * 2.5)
        }

        // Kích hoạt chăn kéo lên và gối nén lún khi đầu và thân hạ xuống
        if (s > 0.25) {
          safeSetIsCharacterSleeping(true)
        }
        // Mắt nhắm dần chuyển sang sleeping
        if (s > 0.55) {
          safeSetExpression('sleeping')
        }

        if (nightTimerRef.current > 3.0) {
          nightStageRef.current = 'sleeping'
        }
        return
      }

      // ── GIAI ĐOẠN 7: Giấc ngủ sâu bình yên & Nhịp thở đồng bộ với chăn (sleeping) ──
      if (stage === 'sleeping') {
        isLyingInBedRef.current = true
        safeSetBedStage('sleeping')
        curPos.x = -2.585
        curPos.y = 0.455 + Math.sin(clockTime * 1.4) * 0.005 // Nhịp thở êm ái cùng chăn bông Bed.jsx
        curPos.z = 1.86
        groupRef.current.quaternion.copy(_qSleep)

        if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, delta * 4)
        if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, delta * 4)
        if (leftKneeRef.current) leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftKneeRef.current.rotation.x, 0, delta * 4)
        if (rightKneeRef.current) rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightKneeRef.current.rotation.x, 0, delta * 4)

        // Hai tay buông lơi tự nhiên, đặt êm trên mép chăn gập ngược
        if (leftArmRef.current) {
          leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -0.15, delta * 3)
          leftArmRef.current.rotation.y = THREE.MathUtils.lerp(leftArmRef.current.rotation.y, 0.08, delta * 3)
          leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.25, delta * 3)
        }
        if (leftForearmRef.current) {
          leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, -0.78, delta * 3)
          leftForearmRef.current.rotation.z = THREE.MathUtils.lerp(leftForearmRef.current.rotation.z, 0.15, delta * 3)
        }
        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.15, delta * 3)
          rightArmRef.current.rotation.y = THREE.MathUtils.lerp(rightArmRef.current.rotation.y, -0.08, delta * 3)
          rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.25, delta * 3)
        }
        if (rightForearmRef.current) {
          rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, -0.78, delta * 3)
          rightForearmRef.current.rotation.z = THREE.MathUtils.lerp(rightForearmRef.current.rotation.z, -0.15, delta * 3)
        }

        // Thân trên phẳng, nhịp thở nhẹ nhàng
        if (upperBodyRef.current) {
          upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(upperBodyRef.current.rotation.x, 0, delta * 3)
          upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(upperBodyRef.current.rotation.y, 0, delta * 3)
          upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(upperBodyRef.current.rotation.z, 0, delta * 3)
          upperBodyRef.current.position.x = THREE.MathUtils.lerp(upperBodyRef.current.position.x, 0, delta * 3)
          upperBodyRef.current.position.y = THREE.MathUtils.lerp(upperBodyRef.current.position.y, 0, delta * 3)
        }

        // Đầu nghiêng nhẹ bình yên trên gối êm
        if (headGroupRef.current) {
          headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, 0.08, delta * 3)
          headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, 0.06, delta * 3)
          headGroupRef.current.rotation.z = THREE.MathUtils.lerp(headGroupRef.current.rotation.z, 0.03, delta * 3)
        }

        safeSetIsCharacterSleeping(true)
        safeSetCharacterAction('sleeping')
        safeSetExpression('sleeping')
        return
      }
    }

    // ── CASE C: DAYTIME / EVENING / RAINY WAYPOINT NAVIGATION & ACTIONS ──
    if (navQueueRef.current.length > 0) {
      // ── Traversing Waypoints ──
      const nextWaypoint = navQueueRef.current[0]
      const dx = nextWaypoint.x - curPos.x
      const dz = nextWaypoint.z - curPos.z
      const dist = Math.hypot(dx, dz)

      if (dist > 0.08) {
        isMovingRef.current = true
        safeSetCharacterAction('walking')
        safeSetIsCharacterSleeping(false)
        if (leftLegRef.current) leftLegRef.current.visible = true
        if (rightLegRef.current) rightLegRef.current.visible = true

        const moveSpeed = 1.55 // Active daytime walking pace
        const stepDist = Math.min(dist, moveSpeed * delta)
        curPos.x += (dx / dist) * stepDist
        curPos.z += (dz / dist) * stepDist

        // Heading alignment with exponential damping
        const moveAngle = Math.atan2(dx, dz)
        let angleDiff = (moveAngle - groupRef.current.rotation.y) % (Math.PI * 2)
        if (angleDiff > Math.PI) angleDiff -= Math.PI * 2
        if (angleDiff < -Math.PI) angleDiff += Math.PI * 2
        groupRef.current.rotation.y += angleDiff * Math.min(1, delta * 12)

        // Stride-synced phase accumulation (ZERO foot sliding!)
        const strideLength = 0.54
        gaitPhaseRef.current = (gaitPhaseRef.current + (stepDist / strideLength) * Math.PI * 2) % (Math.PI * 2)
        const phi = gaitPhaseRef.current

        // Dual-phase kinematics: stance pushes backward on floor with cushioning, swing lifts in parabolic clearance arc
        const computeLeg = (phase) => {
          const sinP = Math.sin(phase)
          if (sinP > 0) {
            // Stance phase: tiếp đất hấp thụ xung lực nhẹ rồi đẩy người về sau
            const kneeCushion = Math.sin(sinP * Math.PI) * 0.09
            return { rotX: sinP * 0.40, kneeX: kneeCushion, rotZ: 0.01 }
          } else {
            // Swing phase: nhấc gối uốn lượn parabolic nâng chân qua mặt sàn
            const swingT = -sinP
            const kneeLift = Math.sin(swingT * Math.PI) * 0.58
            return { rotX: -swingT * 0.42, kneeX: kneeLift, rotZ: -0.02 }
          }
        }

        const leftLegKine = computeLeg(phi)
        const rightLegKine = computeLeg((phi + Math.PI) % (Math.PI * 2))

        if (leftLegRef.current) {
          leftLegRef.current.rotation.x = leftLegKine.rotX
          leftLegRef.current.rotation.z = leftLegKine.rotZ
        }
        if (rightLegRef.current) {
          rightLegRef.current.rotation.x = rightLegKine.rotX
          rightLegRef.current.rotation.z = -rightLegKine.rotZ
        }
        if (leftKneeRef.current) leftKneeRef.current.rotation.x = leftLegKine.kneeX
        if (rightKneeRef.current) rightKneeRef.current.rotation.x = rightLegKine.kneeX

        // Pelvis Bounding: 2 bounces per walk cycle (Đứng dậy mượt mà nếu đang ngồi bệt, 1.5cm êm dịu)
        const targetWalkY = 0.007 + Math.abs(Math.sin(phi)) * 0.015
        curPos.y = THREE.MathUtils.lerp(curPos.y, targetWalkY, delta * 8)

        // Pelvis lateral sway & spine counter-rotation (Xoay vai đối xứng bước chân)
        const sway = Math.sin(phi) * 0.012
        if (upperBodyRef.current) {
          upperBodyRef.current.position.x = sway
          upperBodyRef.current.rotation.y = -Math.sin(phi) * 0.085
          upperBodyRef.current.rotation.z = Math.sin(phi) * 0.022
        }

        // Arm counter-swinging with prop stabilization & natural forearm follow-through
        const leftArmAmp = (activePreset === 'morning') ? 0.20 : 0.85
        const rightArmAmp = (activePreset === 'rainy') ? 0.20 : 0.85

        if (leftArmRef.current) {
          leftArmRef.current.rotation.x = -Math.sin(phi) * 0.38 * leftArmAmp
          leftArmRef.current.rotation.z = 0.06
        }
        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = Math.sin(phi) * 0.38 * rightArmAmp
          rightArmRef.current.rotation.z = -0.06
        }

        // Forearm follow-through kinematics: gập khuỷu khi vung tới, duỗi nhẹ khi vung lui
        if (leftForearmRef.current) {
          const defaultLeftForearmX = activePreset === 'morning' ? -0.45 : -0.15
          const dynamicForearmFlex = Math.max(0, Math.sin(phi)) * 0.25 * leftArmAmp
          leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(
            leftForearmRef.current.rotation.x,
            defaultLeftForearmX - dynamicForearmFlex,
            delta * 6
          )
        }
        if (rightForearmRef.current) {
          const defaultRightForearmX = activePreset === 'rainy' ? -0.65 : -0.15
          const dynamicForearmFlex = Math.max(0, -Math.sin(phi)) * 0.25 * rightArmAmp
          rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(
            rightForearmRef.current.rotation.x,
            defaultRightForearmX - dynamicForearmFlex,
            delta * 6
          )
        }

        // Head bobbing with slight inertial lag
        if (headGroupRef.current) {
          headGroupRef.current.rotation.x = 0.03 + Math.abs(Math.sin(phi)) * 0.015
          headGroupRef.current.rotation.z = -Math.sin(phi) * 0.018
        }
      } else {
        // Reached this waypoint -> advance to next
        navQueueRef.current.shift()
      }
    } else {
      // ── Arrived at Destination: Scenario Actions ──
      if (isMovingRef.current) {
        isMovingRef.current = false
      }

      // Smoothly orient to final scenario heading
      let rotDiff = (targetRotYRef.current - groupRef.current.rotation.y) % (Math.PI * 2)
      if (rotDiff > Math.PI) rotDiff -= Math.PI * 2
      if (rotDiff < -Math.PI) rotDiff += Math.PI * 2
      groupRef.current.rotation.y += rotDiff * Math.min(1, delta * 6)

      // ── SCENARIO 1: CHIỀU (Sunset - Athletic Crouched Stance & Petting Cat) ──
      if (activePreset === 'sunset') {
        safeSetCharacterAction('petting_cat')
        safeSetExpression('happy')

        // 1. Chân đứng vững chãi 100% trên mặt thảm, loại bỏ hoàn toàn lỗi gãy chân & chìm xuống sàn
        groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, 0.007, delta * 6)

        // Chân trái (Chân trước): hơi đưa tới, đầu gối chùng nhẹ 10° tự nhiên
        if (leftLegRef.current) {
          leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, -0.12, delta * 5)
          leftLegRef.current.rotation.z = THREE.MathUtils.lerp(leftLegRef.current.rotation.z, -0.03, delta * 5)
          leftLegRef.current.rotation.y = THREE.MathUtils.lerp(leftLegRef.current.rotation.y, 0, delta * 5)
        }
        if (leftKneeRef.current) {
          leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftKneeRef.current.rotation.x, 0.16, delta * 5)
        }

        // Chân phải (Chân sau): hơi lùi làm trụ chịu lực vững vàng
        if (rightLegRef.current) {
          rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0.08, delta * 5)
          rightLegRef.current.rotation.z = THREE.MathUtils.lerp(rightLegRef.current.rotation.z, 0.03, delta * 5)
          rightLegRef.current.rotation.y = THREE.MathUtils.lerp(rightLegRef.current.rotation.y, 0, delta * 5)
        }
        if (rightKneeRef.current) {
          rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightKneeRef.current.rotation.x, 0.06, delta * 5)
        }

        // 2. Thân trên cúi nhẹ 17° quanh khớp thắt lưng (Waist Pivot Y=0.435 dính chặt 100% vào hông)
        if (upperBodyRef.current) {
          upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(upperBodyRef.current.rotation.x, 0.30, delta * 4)
          upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(upperBodyRef.current.rotation.y, 0.10, delta * 4)
          upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(upperBodyRef.current.rotation.z, -0.02, delta * 4)
          upperBodyRef.current.position.y = 0
          upperBodyRef.current.position.x = 0
        }

        // 3. Đầu cúi xuống nhìn âu yếm trực diện vào chú mèo
        if (headGroupRef.current) {
          headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, 0.32, delta * 4)
          headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, -0.14, delta * 4)
          headGroupRef.current.rotation.z = THREE.MathUtils.lerp(headGroupRef.current.rotation.z, 0.04, delta * 4)
        }

        // 4. Tay trái chống lên đùi trái làm điểm tựa sinh học khi cúi người
        if (leftArmRef.current) {
          leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -0.36, delta * 4)
          leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.12, delta * 4)
          leftArmRef.current.rotation.y = THREE.MathUtils.lerp(leftArmRef.current.rotation.y, -0.05, delta * 4)
        }
        if (leftForearmRef.current) {
          leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, -0.45, delta * 4)
          leftForearmRef.current.rotation.z = THREE.MathUtils.lerp(leftForearmRef.current.rotation.z, 0.05, delta * 4)
        }

        // 5. Tay phải vươn xuống vuốt ve nhịp nhàng 3 pha chuẩn xác tiếp xúc lông mèo (Đồng bộ Cat.jsx T = 2.4s)
        const petCycle = (clockTime * 0.416) % 1.0 // 0 -> 1

        let targetArmX = -0.98
        let targetArmY = 0.14
        let targetArmZ = -0.08
        let targetForearmX = -0.38
        let targetForearmZ = 0

        if (petCycle < 0.28) {
          // Pha 1: Bàn tay xoa nhẹ nhàng đỉnh đầu và sau tai khi đầu mèo ngước lên đón tay
          const headRubP = petCycle / 0.28
          targetArmX = -0.98 + Math.sin(headRubP * Math.PI * 2) * 0.03
          targetArmY = 0.14
          targetArmZ = -0.08
          targetForearmX = -0.38 + Math.cos(headRubP * Math.PI * 2) * 0.02
          targetForearmZ = -0.02
        } else if (petCycle < 0.68) {
          // Pha 2: Bàn tay lướt êm dịu dọc theo sống lưng gồ lên của chú mèo
          const strokeProgress = (petCycle - 0.28) / 0.40 // 0 -> 1
          targetArmX = -0.98 - strokeProgress * 0.16
          targetArmY = 0.14 - strokeProgress * 0.04
          targetArmZ = -0.08 + strokeProgress * 0.03
          targetForearmX = -0.38 - Math.sin(strokeProgress * Math.PI) * 0.12
          targetForearmZ = (strokeProgress - 0.5) * 0.06
        } else {
          // Pha 3: Bàn tay nhấc lên nhẹ nhàng hình vòng cung thanh thoát đưa về lại vùng đầu
          const recoveryProgress = (petCycle - 0.68) / 0.32 // 0 -> 1
          const liftArc = Math.sin(recoveryProgress * Math.PI) * 0.12
          targetArmX = -1.14 + recoveryProgress * 0.16 - liftArc * 0.4
          targetArmY = 0.12 + liftArc * 0.06
          targetArmZ = -0.05 - recoveryProgress * 0.03
          targetForearmX = -0.38 - liftArc * 0.6
          targetForearmZ = 0.03 * (1 - recoveryProgress)
        }

        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, targetArmX, delta * 8)
          rightArmRef.current.rotation.y = THREE.MathUtils.lerp(rightArmRef.current.rotation.y, targetArmY, delta * 6)
          rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, targetArmZ, delta * 6)
        }
        if (rightForearmRef.current) {
          rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, targetForearmX, delta * 8)
          rightForearmRef.current.rotation.z = THREE.MathUtils.lerp(rightForearmRef.current.rotation.z, targetForearmZ, delta * 6)
        }

        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, targetArmX, delta * 8)
          rightArmRef.current.rotation.y = THREE.MathUtils.lerp(rightArmRef.current.rotation.y, targetArmY, delta * 6)
          rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, targetArmZ, delta * 6)
        }
        if (rightForearmRef.current) {
          rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, targetForearmX, delta * 8)
          rightForearmRef.current.rotation.z = THREE.MathUtils.lerp(rightForearmRef.current.rotation.z, targetForearmZ, delta * 6)
        }

      // ── SCENARIO 2: MƯA (Rainy - 5-Phase Coffee Ritual by the Window) ──
      } else if (activePreset === 'rainy') {
        safeSetCharacterAction('drinking_coffee')

        // Dáng đứng Contrapposto thanh lịch bên cửa sổ ngắm mưa
        groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, 0.007, delta * 6)
        if (leftLegRef.current) {
          leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, -0.015, delta * 6)
          leftLegRef.current.rotation.z = THREE.MathUtils.lerp(leftLegRef.current.rotation.z, -0.025, delta * 6)
        }
        if (rightLegRef.current) {
          rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0.055, delta * 6)
          rightLegRef.current.rotation.z = THREE.MathUtils.lerp(rightLegRef.current.rotation.z, 0.065, delta * 6)
        }
        if (leftKneeRef.current) leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftKneeRef.current.rotation.x, 0.02, delta * 6)
        if (rightKneeRef.current) rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightKneeRef.current.rotation.x, 0.12, delta * 6)

        if (upperBodyRef.current) {
          upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(upperBodyRef.current.rotation.x, 0, delta * 4)
          upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(upperBodyRef.current.rotation.y, 0, delta * 4)
          upperBodyRef.current.position.y = 0
          upperBodyRef.current.position.x = THREE.MathUtils.lerp(upperBodyRef.current.position.x, -0.010, delta * 4)
          upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(upperBodyRef.current.rotation.z, 0.022, delta * 4)
        }

        // 5-Phase Interactive Coffee Ritual (T = 12s)
        const cycle = clockTime % 12.0

        if (cycle < 3.2) {
          // Phase 1: Nhìn ra mưa, giữ cốc trước ngực thoải mái
          safeSetExpression('neutral')
          if (headGroupRef.current) {
            headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, -0.22, delta * 4)
            headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, -0.06, delta * 4)
            headGroupRef.current.rotation.z = THREE.MathUtils.lerp(headGroupRef.current.rotation.z, 0, delta * 4)
          }
          if (rightArmRef.current) {
            rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.35, delta * 5)
            rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.15, delta * 5)
            rightArmRef.current.rotation.y = THREE.MathUtils.lerp(rightArmRef.current.rotation.y, 0.15, delta * 5)
          }
          if (rightForearmRef.current) {
            rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, -0.85, delta * 5)
          }
          if (leftArmRef.current) {
            leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0.05, delta * 4)
            leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.08, delta * 4)
          }
          if (leftForearmRef.current) {
            leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, -0.25, delta * 4)
          }
        } else if (cycle < 4.8) {
          // Phase 2: Hít hà mùi hương cà phê, nâng cốc tới dưới mũi, đầu cúi nhẹ
          if (headGroupRef.current) {
            headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, 0.12, delta * 5)
            headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, -0.10, delta * 5)
          }
          if (rightArmRef.current) {
            rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.52, delta * 6)
          }
          if (rightForearmRef.current) {
            rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, -1.20, delta * 6)
          }
        } else if (cycle < 7.5) {
          // Phase 3: Nâng cốc nhấp ngụm, ngửa nhẹ đầu, mắt nhắm lại thưởng thức
          if (headGroupRef.current) {
            headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, -0.22, delta * 5)
            headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, -0.05, delta * 5)
          }
          if (rightArmRef.current) {
            rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.65, delta * 6)
            rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.12, delta * 6)
          }
          if (rightForearmRef.current) {
            rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, -1.48, delta * 6)
          }
        } else if (cycle < 9.2) {
          // Phase 4: Hạ cốc, thở ra nhẹ nhõm, mỉm cười sảng khoái
          safeSetExpression('happy')
          if (headGroupRef.current) {
            headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, 0.02, delta * 4)
            headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, -0.15, delta * 4)
          }
          if (rightArmRef.current) {
            rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -0.25, delta * 4)
          }
          if (rightForearmRef.current) {
            rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, -0.70, delta * 4)
          }
        } else {
          // Phase 5: Tay trái đưa lên chạm nhẹ khung cửa sổ ngắm hạt mưa lăn
          if (leftArmRef.current) {
            leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -0.62, delta * 5)
            leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.16, delta * 5)
          }
          if (leftForearmRef.current) {
            leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, -0.42, delta * 5)
          }
        }

      // ── SCENARIO 3: SÁNG (Morning - Organic Contrapposto Stance with Weight-Shift Cycle) ──
      } else {
        safeSetCharacterAction('stretching')
        safeSetExpression('happy')
        groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, 0.007, delta * 6)

        // ── Organic Contrapposto Weight-Shift Cycle (T = 18.0s) ──
        // Nhẹ nhàng chuyển trọng tâm giữa chân trái và chân phải theo thời gian thực
        const stanceCycle = clockTime % 18.0
        let stanceFactor = -1.0 // Mặc định dồn chân trái (-1.0)
        if (stanceCycle < 7.5) {
          stanceFactor = -1.0
        } else if (stanceCycle < 9.5) {
          // Chuyển mềm từ chân trái sang chân phải (2.0s Hermite smooth)
          const p = (stanceCycle - 7.5) / 2.0
          const s = p * p * (3 - 2 * p)
          stanceFactor = -1.0 + s * 2.0
        } else if (stanceCycle < 16.0) {
          stanceFactor = 1.0 // Dồn chân phải (+1.0)
        } else {
          // Chuyển mềm từ chân phải về chân trái (2.0s Hermite smooth)
          const p = (stanceCycle - 16.0) / 2.0
          const s = p * p * (3 - 2 * p)
          stanceFactor = 1.0 - s * 2.0
        }

        // Tính toán các góc khớp Contrapposto sinh học
        // Khi stanceFactor = -1: Chân trái chịu lực (thẳng vững), chân phải nghỉ (mở rộng, hơi chùng gối)
        // Khi stanceFactor = +1: Chân phải chịu lực, chân trái nghỉ
        const leftLegRotX = THREE.MathUtils.lerp(-0.015, 0.055, (stanceFactor + 1) * 0.5)
        const leftLegRotZ = THREE.MathUtils.lerp(-0.025, -0.065, (stanceFactor + 1) * 0.5)
        const leftKneeRotX = THREE.MathUtils.lerp(0.02, 0.12, (stanceFactor + 1) * 0.5)

        const rightLegRotX = THREE.MathUtils.lerp(0.055, -0.015, (stanceFactor + 1) * 0.5)
        const rightLegRotZ = THREE.MathUtils.lerp(0.065, 0.025, (stanceFactor + 1) * 0.5)
        const rightKneeRotX = THREE.MathUtils.lerp(0.12, 0.02, (stanceFactor + 1) * 0.5)

        if (leftLegRef.current) {
          leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, leftLegRotX, delta * 5)
          leftLegRef.current.rotation.z = THREE.MathUtils.lerp(leftLegRef.current.rotation.z, leftLegRotZ, delta * 5)
        }
        if (rightLegRef.current) {
          rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, rightLegRotX, delta * 5)
          rightLegRef.current.rotation.z = THREE.MathUtils.lerp(rightLegRef.current.rotation.z, rightLegRotZ, delta * 5)
        }
        if (leftKneeRef.current) leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftKneeRef.current.rotation.x, leftKneeRotX, delta * 5)
        if (rightKneeRef.current) rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightKneeRef.current.rotation.x, rightKneeRotX, delta * 5)

        // Khung chậu & cột sống nghiêng bù trừ (Spine Counter-Curve)
        const targetPelvisX = -0.012 * stanceFactor
        const targetPelvisRotZ = 0.026 * stanceFactor
        if (upperBodyRef.current) {
          upperBodyRef.current.position.x = THREE.MathUtils.lerp(upperBodyRef.current.position.x, targetPelvisX, delta * 4)
          upperBodyRef.current.rotation.z = THREE.MathUtils.lerp(upperBodyRef.current.rotation.z, targetPelvisRotZ, delta * 4)
          upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(upperBodyRef.current.rotation.y, 0.06, delta * 4)
          upperBodyRef.current.rotation.x = THREE.MathUtils.lerp(upperBodyRef.current.rotation.x, 0, delta * 4)
        }

        // Cánh tay ở tư thế tự nhiên phong cách Casual Developer:
        // Tay trái cầm bình nước: Khuỷu tay gập góc thư thái ~45 độ
        // Thỉnh thoảng có micro-sip gesture (sau mỗi 16s)
        const sipCycle = clockTime % 16.0
        let leftArmTargetX = 0.08
        let leftForearmTargetX = -0.42
        if (sipCycle > 12.5 && sipCycle < 15.0) {
          // Nâng nhẹ bình nước
          const sipProgress = Math.sin((sipCycle - 12.5) / 2.5 * Math.PI)
          leftArmTargetX = 0.08 - sipProgress * 0.35
          leftForearmTargetX = -0.42 - sipProgress * 0.45
        }

        if (leftArmRef.current) {
          leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, leftArmTargetX, delta * 5)
          leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.08, delta * 5)
        }
        if (leftForearmRef.current) {
          leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, leftForearmTargetX, delta * 5)
          leftForearmRef.current.rotation.z = THREE.MathUtils.lerp(leftForearmRef.current.rotation.z, 0.08, delta * 5)
        }

        // Tay phải buông lơi tự nhiên, khuỷu tay hơi cong thư thái (không duỗi thẳng đơ)
        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0.05, delta * 5)
          rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.08, delta * 5)
        }
        if (rightForearmRef.current) {
          rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, -0.24, delta * 5)
          rightForearmRef.current.rotation.z = THREE.MathUtils.lerp(rightForearmRef.current.rotation.z, -0.04, delta * 5)
        }
      }

      // ─── 7. INTERACTIVE WAVING GREETING OVERRIDE (Khi người dùng click vào nhân vật) ───
      if (wavingTimerRef.current > 0 && !isLyingInBedRef.current) {
        wavingTimerRef.current -= delta
        safeSetExpression('happy')

        // Thân người hơi xoay về phía người xem, nhún chào thân thiện
        if (upperBodyRef.current) {
          upperBodyRef.current.rotation.y = THREE.MathUtils.lerp(upperBodyRef.current.rotation.y, 0.28, delta * 6)
          upperBodyRef.current.position.y = 0
          upperBodyRef.current.scale.set(1, 1, 1)
        }
        if (headGroupRef.current) {
          headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, -0.05, delta * 6)
          headGroupRef.current.rotation.z = THREE.MathUtils.lerp(headGroupRef.current.rotation.z, 0.09, delta * 6)
          headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, 0.15, delta * 6)
        }
        // Tay phải giơ lên chào góc tự nhiên
        if (rightArmRef.current) {
          rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, -1.75, delta * 8)
          rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, -0.52, delta * 8)
          rightArmRef.current.rotation.y = 0.16
        }
        // Cổ tay & cẳng tay vẫy hình sóng sin kép (Figure-8 waving) cực kỳ mềm mại
        if (rightForearmRef.current) {
          const waveX = -0.38 + Math.cos(clockTime * 8.5) * 0.12
          const waveZ = -0.35 + Math.sin(clockTime * 8.5) * 0.22
          rightForearmRef.current.rotation.x = THREE.MathUtils.lerp(rightForearmRef.current.rotation.x, waveX, delta * 12)
          rightForearmRef.current.rotation.z = THREE.MathUtils.lerp(rightForearmRef.current.rotation.z, waveZ, delta * 12)
        }
        if (leftArmRef.current) {
          leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0.06, delta * 6)
          leftArmRef.current.rotation.z = THREE.MathUtils.lerp(leftArmRef.current.rotation.z, 0.08, delta * 6)
        }
        if (leftForearmRef.current) {
          leftForearmRef.current.rotation.x = THREE.MathUtils.lerp(leftForearmRef.current.rotation.x, -0.35, delta * 6)
        }
      } else if (!isMovingRef.current && !isLyingInBedRef.current) {
        // ─── 8. BIOMECHANICAL IDLE BREATHING (Chỉ phồng nở lồng ngực trục Z/X, thân người đứng yên vững chãi 100%) ───
        if (upperBodyRef.current) {
          upperBodyRef.current.position.y = 0
          upperBodyRef.current.scale.set(1, 1, 1)
        }
        if (chestRef.current) {
          const breathCycle = Math.sin(clockTime * 1.5) * 0.024
          chestRef.current.scale.z = 1 + breathCycle
          chestRef.current.scale.x = 1 + breathCycle * 0.35
          chestRef.current.scale.y = 1
        }
        // Đầu dõi theo con trỏ chuột mượt mà có quán tính sinh học
        if (headGroupRef.current) {
          const targetHeadRotY = THREE.MathUtils.clamp(state.pointer.x * 0.26, -0.38, 0.38)
          const targetHeadRotX = THREE.MathUtils.clamp(-state.pointer.y * 0.16, -0.20, 0.20)
          headGroupRef.current.rotation.y = THREE.MathUtils.lerp(headGroupRef.current.rotation.y, targetHeadRotY, delta * 3.5)
          headGroupRef.current.rotation.x = THREE.MathUtils.lerp(headGroupRef.current.rotation.x, targetHeadRotX, delta * 3.5)
        }
      }
    }
  })

  return (
    <>
      <group
        ref={groupRef}
        scale={scaleSync.current}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        {...props}
      >
        {/* ── 1. Raycast Hit-Box ── */}
        <mesh position={[0, 0.65, 0.02]}>
          <cylinderGeometry args={[0.26, 0.28, 1.35, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* ── 2. Articulated Legs (Hips + Knees + Retro High-Tops) ── */}
        <group ref={leftLegRef} position={[-0.068, 0.435, 0.002]}>
          <Thigh side="left" />
          <group ref={leftKneeRef} position={[0, -0.145, 0]}>
            <CalfAndShoe side="left" />
          </group>
        </group>

        <group ref={rightLegRef} position={[0.068, 0.435, 0.002]}>
          <Thigh side="right" />
          <group ref={rightKneeRef} position={[0, -0.145, 0]}>
            <CalfAndShoe side="right" />
          </group>
        </group>

        {/* ── 3. Upper Body (Container Offset Waist Pivot tại Y = 0.435 – Giữ thân trên luôn gắn chặt 100% vào chân khi cúi người) ── */}
        <group position={[0, 0.435, 0]}>
          <group ref={upperBodyRef}>
            <group position={[0, -0.435, 0]}>
              {/* Layered Flannel & Tee Torso với chestRef thở sinh học */}
              <Torso chestRef={chestRef} flannel={flannelPalette} />

              {/* Articulated Arms with Elbow Pivots (Container Offset Shoulder Pivots) */}
              <group ref={leftArmRef} position={[-0.158, 0.672, 0]}>
                <group position={[0.158, -0.672, 0]}>
                  <Arm side="left" activePreset={activePreset} showProps={gameMode === 'diorama'} forearmRef={leftForearmRef} flannel={flannelPalette} />
                </group>
              </group>
              <group ref={rightArmRef} position={[0.158, 0.672, 0]}>
                <group position={[-0.158, -0.672, 0]}>
                  <Arm side="right" activePreset={activePreset} showProps={gameMode === 'diorama'} forearmRef={rightForearmRef} flannel={flannelPalette} />
                </group>
              </group>

              {/* Head & Hair (Container Offset Neck Pivot) */}
              <group ref={headGroupRef} position={[0, 0.758, 0.008]}>
                <group position={[0, -0.758, -0.008]}>
                  <Head expression={expression} isBlinking={isBlinking} />
                  <Hair />
                  {activeAccessory === 'glasses' && <PixelGlasses />}
                  {activeAccessory === 'headphones' && <StudioHeadphones />}
                  {activeAccessory === 'beanie' && <PixelBeanie />}
                  {activeAccessory === 'crown' && <PixelCrown />}
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>

      {/* ── 6. World-Space Decoupled Visual Effects ── */}
      <mesh
        ref={blobShadowRef}
        position={[0.95, 0.011, 1.35]}
        rotation={[-Math.PI / 2, 0, 0]}
        geometry={_blobShadowGeo}
        material={_blobShadowMat}
      />
      {gameMode === 'diorama' && activePreset === 'sunset' && <FloatingHearts />}
      {gameMode === 'diorama' && activePreset === 'night' && <FloatingZzz headPosRef={headWorldPos} />}
      <FloatingGreeting active={isWaving} headPosRef={headWorldPos} />
    </>
  )
}

export default memo(PixelPerson)
