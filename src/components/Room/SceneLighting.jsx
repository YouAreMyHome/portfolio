import React, { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import useStore from '../../store/useStore'
import { useMobile } from '../../utils/useMobile'

// Shared temporary math objects (Zero Allocation - GC-free)
const _tempColor = new THREE.Color()
const _tempVec3 = new THREE.Vector3()
const colorDiff = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b)

/**
 * SceneLighting - Consolidated 6-Light Architectural Lighting Suite
 *
 * Reduced from 11+ lights to 6 high-impact architectural lights + pre-baked IBL (resolution=64, frames=1)
 * with idle-throttling in useFrame so steady-state lighting consumes 0% CPU.
 */
const PRESET_CONFIGS = {
  morning: {
    ambient: { intensity: 0.42, color: '#fbf6ef' },
    directional: {
      intensity: 1.12,
      color: '#fff1d6',
      pos: [-2.6, 6.8, -6.8],
      target: [-0.6, 0.3, -0.6],
      shadowRadius: 2.2,
      shadowBias: -0.00012,
      shadowNormalBias: 0.028,
    },
    deskArea: { intensity: 0.25, color: '#fef3c7' },
    bedArea: { intensity: 0.22, color: '#fef08a' },
    roomBounce: { intensity: 0.24, color: '#fed7aa' },
    artWall: { intensity: 0.2, color: '#fef3c7' },
  },
  sunset: {
    ambient: { intensity: 0.44, color: '#fed7aa' },
    directional: {
      intensity: 1.15,
      color: '#fb923c',
      pos: [-3.6, 3.8, -7.5],
      target: [0.0, 0.2, 0.3],
      shadowRadius: 3.0,
      shadowBias: -0.0001,
      shadowNormalBias: 0.032,
    },
    deskArea: { intensity: 0.65, color: '#818cf8' },
    bedArea: { intensity: 0.9, color: '#fde68a' },
    roomBounce: { intensity: 0.38, color: '#fdba74' },
    artWall: { intensity: 0.68, color: '#fef08a' },
  },
  rainy: {
    ambient: { intensity: 0.56, color: '#68778d' },
    directional: {
      intensity: 0.42,
      color: '#94a3b8',
      pos: [-2.5, 7.5, -6.5],
      target: [-0.5, 0.4, -0.5],
      shadowRadius: 5.5,
      shadowBias: -0.0001,
      shadowNormalBias: 0.025,
    },
    deskArea: { intensity: 0.72, color: '#38bdf8' },
    bedArea: { intensity: 0.78, color: '#fde68a' },
    roomBounce: { intensity: 0.3, color: '#93c5fd' },
    artWall: { intensity: 0.58, color: '#fef08a' },
  },
  night: {
    ambient: { intensity: 0.66, color: '#252844' },
    directional: {
      intensity: 0.42,
      color: '#93c5fd',
      pos: [-2.6, 6.5, -6.8],
      target: [-0.6, 0.3, -0.6],
      shadowRadius: 4.5,
      shadowBias: -0.0001,
      shadowNormalBias: 0.032,
    },
    deskArea: { intensity: 0.85, color: '#38bdf8' },
    bedArea: { intensity: 0.8, color: '#f59e0b' },
    roomBounce: { intensity: 0.46, color: '#fed7aa' },
    artWall: { intensity: 0.42, color: '#fbbf24' },
  },
  aurora: {
    ambient: { intensity: 0.62, color: '#3b2d68' },
    directional: {
      intensity: 0.68,
      color: '#a5f3fc',
      pos: [-2.8, 5.8, -6.8],
      target: [-0.4, 0.3, -0.4],
      shadowRadius: 4.0,
      shadowBias: -0.0001,
      shadowNormalBias: 0.03,
    },
    deskArea: { intensity: 0.85, color: '#38bdf8' },
    bedArea: { intensity: 0.82, color: '#f59e0b' },
    roomBounce: { intensity: 0.52, color: '#c084fc' },
    artWall: { intensity: 0.68, color: '#fde047' },
  },
}

function SceneLighting() {
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const deskLampOn = useStore((state) => state.deskLampOn)
  const stringLightsOn = useStore((state) => state.stringLightsOn)
  const bedLampOn = useStore((state) => state.bedLampOn)
  const graphicsMode = useStore((state) => state.graphicsMode)
  const { isMobile } = useMobile()

  const ambientRef = useRef()
  const directionalRef = useRef()
  const targetRef = useRef()
  const deskAreaRef = useRef()
  const bedAreaRef = useRef()
  const roomBounceRef = useRef()
  const artWallRef = useRef()
  const settledRef = useRef(false)

  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const isNight = activePreset === 'night'
  const targetConfig = PRESET_CONFIGS[activePreset] || PRESET_CONFIGS.morning

  // Reset idle-throttle flag whenever lighting inputs change
  useEffect(() => {
    settledRef.current = false
  }, [activePreset, deskLampOn, stringLightsOn, bedLampOn])

  useEffect(() => {
    if (directionalRef.current && targetRef.current) {
      directionalRef.current.target = targetRef.current
      targetRef.current.position.set(-0.8, 0.3, -0.5)
      targetRef.current.updateMatrixWorld()
    }
  }, [])

  useFrame((_, delta) => {
    if (settledRef.current) return

    const dt = Math.min(delta, 0.05)
    const factor = 1 - Math.exp(-3.2 * dt)
    const lampFactor = 1 - Math.exp(-6.5 * dt)
    let maxDiff = 0

    if (ambientRef.current) {
      const diff = Math.abs(ambientRef.current.intensity - targetConfig.ambient.intensity)
      _tempColor.set(targetConfig.ambient.color)
      maxDiff = Math.max(maxDiff, diff, colorDiff(ambientRef.current.color, _tempColor))
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        ambientRef.current.intensity,
        targetConfig.ambient.intensity,
        factor
      )
      ambientRef.current.color.lerp(_tempColor, factor)
    }

    if (directionalRef.current) {
      const diff = Math.abs(directionalRef.current.intensity - targetConfig.directional.intensity)
      _tempColor.set(targetConfig.directional.color)
      maxDiff = Math.max(maxDiff, diff, colorDiff(directionalRef.current.color, _tempColor))
      directionalRef.current.intensity = THREE.MathUtils.lerp(
        directionalRef.current.intensity,
        targetConfig.directional.intensity,
        factor
      )
      directionalRef.current.color.lerp(_tempColor, factor)
      _tempVec3.set(...targetConfig.directional.pos)
      if (directionalRef.current.position.distanceTo(_tempVec3) > 0.01) {
        maxDiff = Math.max(maxDiff, 0.05)
      }
      directionalRef.current.position.lerp(_tempVec3, factor)

      if (directionalRef.current.shadow) {
        directionalRef.current.shadow.radius = THREE.MathUtils.lerp(
          directionalRef.current.shadow.radius || 1.8,
          targetConfig.directional.shadowRadius,
          factor
        )
      }
    }

    if (targetRef.current && targetConfig.directional.target) {
      _tempVec3.set(...targetConfig.directional.target)
      targetRef.current.position.lerp(_tempVec3, factor)
      targetRef.current.updateMatrixWorld()
    }

    if (deskAreaRef.current) {
      const targetDesk = deskLampOn ? Math.max(targetConfig.deskArea.intensity, 1.15) : targetConfig.deskArea.intensity
      const diff = Math.abs(deskAreaRef.current.intensity - targetDesk)
      _tempColor.set(deskLampOn ? '#fde68a' : targetConfig.deskArea.color)
      maxDiff = Math.max(maxDiff, diff, colorDiff(deskAreaRef.current.color, _tempColor))
      deskAreaRef.current.intensity = THREE.MathUtils.lerp(deskAreaRef.current.intensity, targetDesk, lampFactor)
      deskAreaRef.current.color.lerp(_tempColor, factor)
    }

    if (bedAreaRef.current) {
      const targetBed = bedLampOn
        ? Math.max(targetConfig.bedArea.intensity, 1.05)
        : Math.min(targetConfig.bedArea.intensity, 0.14)
      const diff = Math.abs(bedAreaRef.current.intensity - targetBed)
      _tempColor.set(bedLampOn ? '#fde68a' : targetConfig.bedArea.color)
      maxDiff = Math.max(maxDiff, diff, colorDiff(bedAreaRef.current.color, _tempColor))
      bedAreaRef.current.intensity = THREE.MathUtils.lerp(
        bedAreaRef.current.intensity,
        targetBed,
        lampFactor
      )
      bedAreaRef.current.color.lerp(_tempColor, factor)
    }

    if (roomBounceRef.current) {
      const diff = Math.abs(roomBounceRef.current.intensity - targetConfig.roomBounce.intensity)
      _tempColor.set(targetConfig.roomBounce.color)
      maxDiff = Math.max(maxDiff, diff, colorDiff(roomBounceRef.current.color, _tempColor))
      roomBounceRef.current.intensity = THREE.MathUtils.lerp(
        roomBounceRef.current.intensity,
        targetConfig.roomBounce.intensity,
        factor
      )
      roomBounceRef.current.color.lerp(_tempColor, factor)
    }

    if (artWallRef.current) {
      const targetArt = stringLightsOn ? Math.max(targetConfig.artWall.intensity, 1.05) : targetConfig.artWall.intensity
      const diff = Math.abs(artWallRef.current.intensity - targetArt)
      _tempColor.set(targetConfig.artWall.color)
      maxDiff = Math.max(maxDiff, diff, colorDiff(artWallRef.current.color, _tempColor))
      artWallRef.current.intensity = THREE.MathUtils.lerp(artWallRef.current.intensity, targetArt, factor)
      artWallRef.current.color.lerp(_tempColor, factor)
    }

    if (maxDiff < 0.002) {
      settledRef.current = true
    }
  })

  const shadowMapResolution = isMobile || graphicsMode !== 'high' ? [512, 512] : [1024, 1024]

  return (
    <>
      <object3D ref={targetRef} position={[-0.8, 0.3, -0.5]} />

      {/* 1. Ambient Infill */}
      <ambientLight
        ref={ambientRef}
        intensity={targetConfig.ambient.intensity}
        color={targetConfig.ambient.color}
      />

      {/* 2. Primary Sun/Moon Key Light */}
      <directionalLight
        ref={directionalRef}
        position={targetConfig.directional.pos}
        intensity={targetConfig.directional.intensity}
        color={targetConfig.directional.color}
        castShadow
        shadow-mapSize={shadowMapResolution}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-bias={targetConfig.directional.shadowBias}
        shadow-normalBias={targetConfig.directional.shadowNormalBias}
        shadow-radius={targetConfig.directional.shadowRadius}
      />

      {/* 3. Desk Task + Monitor Glow */}
      <pointLight
        ref={deskAreaRef}
        position={[-2.35, 1.3, -2.35]}
        intensity={targetConfig.deskArea.intensity}
        color={targetConfig.deskArea.color}
        distance={4.5}
        decay={1.8}
      />

      {/* 4. Bedside + Floating Underglow */}
      <pointLight
        ref={bedAreaRef}
        position={[-3.0, 0.85, 0.8]}
        intensity={targetConfig.bedArea.intensity}
        color={targetConfig.bedArea.color}
        distance={4.8}
        decay={1.9}
      />

      {/* 5. Room Center Bounce + Window Fill */}
      <pointLight
        ref={roomBounceRef}
        position={[0.0, 1.8, -0.5]}
        intensity={targetConfig.roomBounce.intensity}
        color={targetConfig.roomBounce.color}
        distance={8.0}
        decay={1.7}
      />

      {/* 6. Left Art Wall + Fairy Lights Wash */}
      <pointLight
        ref={artWallRef}
        position={[-3.2, 2.2, 0.2]}
        intensity={targetConfig.artWall.intensity}
        color={targetConfig.artWall.color}
        distance={5.2}
        decay={1.9}
      />

      {/* Pre-baked lightweight IBL (64x64, baked over 2 frames so Lightformers finish mounting) */}
      <Environment resolution={64} frames={2}>
        <Lightformer
          form="rect"
          intensity={isNight ? 0.2 : 0.3}
          color={isNight ? '#60a5fa' : lightingPreset === 'sunset' ? '#fed7aa' : '#ffffff'}
          position={[0, 7, 0]}
          scale={[10, 10, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={isNight ? 0.2 : 0.25}
          color={isNight ? '#38bdf8' : '#fef08a'}
          position={[-5, 4, -4]}
          scale={[6, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={isNight ? 0.15 : 0.2}
          color={isNight ? '#818cf8' : '#fed7aa'}
          position={[5, 3, 4]}
          scale={[6, 3, 1]}
        />
      </Environment>
    </>
  )
}

export default SceneLighting
