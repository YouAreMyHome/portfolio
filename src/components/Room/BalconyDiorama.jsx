import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import InteractiveObject from './InteractiveObject'
import useStore from '../../store/useStore'
import { texturePool } from './pools/TexturePool'
import { emitSound } from '../../utils/eventBus'
import {
  BalconyACUnit,
  BalconyHerbShelf,
  BalconyWindChime,
  BalconyLounge,
  BalconyTeaTable,
  BalconyTelescope,
  BalconyGarden,
} from './BalconyProps'

const WALL_PALETTES = {
  cream: '#efe9df',
  sage: '#d5e2d5',
  midnight: '#222e42',
  sakura: '#f2e0e5',
}

const MAT_TRIM_THEMES = {
  terracotta: '#8c4e3e',
  matcha: '#4a6b53',
  indigo: '#475569',
}

const PLANK_COUNT = 22
const PEBBLE_COUNT = 34
const BALUSTER_POSITIONS = [
  ...Array.from({ length: 13 }, (_, i) => [-2.76 + i * 0.47, -2.12]),
  ...Array.from({ length: 9 }, (_, i) => [2.92, -1.66 + i * 0.47]),
]
const BALUSTER_COUNT = BALUSTER_POSITIONS.length
const CLIMBING_IVY_COUNT = 16

// Catenary curve spanning directly from left facade wall (-2.85) to right pergola crossbeam (+2.22)
const CATENARY_POINTS = Array.from({ length: 17 }, (_, i) => {
  const t = i / 16
  const x = -2.85 + t * 5.07
  const y = -Math.sin(t * Math.PI) * 0.18
  return new THREE.Vector3(x, y, 0)
})
const lanternCatenaryCurve = new THREE.CatmullRomCurve3(CATENARY_POINTS)
const LANTERN_T_SAMPLES = [0.083, 0.25, 0.417, 0.583, 0.75, 0.917]
const LANTERN_CURVE_POINTS = LANTERN_T_SAMPLES.map((t) => {
  const pt = lanternCatenaryCurve.getPoint(t)
  return [pt.x, pt.y, pt.z]
})

// ── Module-Level Flyweight Geometries & Materials ──
const plinthGeo = new THREE.BoxGeometry(6.04, 0.36, 4.44)
const slabGeo = new THREE.BoxGeometry(5.96, 0.05, 4.36)
const curbGeo = new THREE.BoxGeometry(6.0, 0.08, 0.14)
const plankGeo = new THREE.BoxGeometry(5.12, 0.024, 0.145)
const trenchBedGeo = new THREE.BoxGeometry(5.6, 0.01, 0.42)
const trenchSideGeo = new THREE.BoxGeometry(0.46, 0.01, 3.65)
const pebbleGeo = new THREE.IcosahedronGeometry(0.068, 0)
const puddleGeo = new THREE.CircleGeometry(0.42, 18)

const wallGeo = new THREE.BoxGeometry(0.14, 2.88, 4.4)
const wallBaseGeo = new THREE.BoxGeometry(0.16, 0.14, 4.42)
const wallCopingGeo = new THREE.BoxGeometry(0.22, 0.08, 4.48)
const downspoutPipeGeo = new THREE.CylinderGeometry(0.032, 0.032, 2.84, 10)
const downspoutClampGeo = new THREE.BoxGeometry(0.09, 0.03, 0.085)

const doorOuterVGeo = new THREE.BoxGeometry(0.09, 2.22, 0.07)
const doorOuterHGeo = new THREE.BoxGeometry(0.09, 0.07, 1.92)
const doorTrackGeo = new THREE.BoxGeometry(0.08, 0.018, 1.88)
const doorBackGlowGeo = new THREE.PlaneGeometry(1.76, 2.1)
const curtainPanelGeo = new THREE.PlaneGeometry(0.36, 2.08)
const doorLeafFrameVGeo = new THREE.BoxGeometry(0.04, 2.1, 0.045)
const doorLeafFrameHGeo = new THREE.BoxGeometry(0.04, 0.045, 0.9)
const doorKumikoBarGeo = new THREE.BoxGeometry(0.022, 0.018, 0.84)
const doorGlassGeo = new THREE.PlaneGeometry(0.84, 2.02)
const doorHandleGeo = new THREE.BoxGeometry(0.025, 0.24, 0.025)
const returnMatGeo = new THREE.PlaneGeometry(1.22, 0.68)

const andonFrameGeo = new THREE.BoxGeometry(0.09, 0.3, 0.16)
const andonDiffuserGeo = new THREE.BoxGeometry(0.065, 0.22, 0.11)
const andonSlatGeo = new THREE.BoxGeometry(0.012, 0.24, 0.016)

const balusterGeo = new THREE.BoxGeometry(0.036, 0.88, 0.036)
const railBackGeo = new THREE.BoxGeometry(5.86, 0.048, 0.11)
const railRightGeo = new THREE.BoxGeometry(0.11, 0.048, 4.32)
const glassBackGeo = new THREE.PlaneGeometry(5.74, 0.78)
const glassRightGeo = new THREE.PlaneGeometry(4.2, 0.78)

const pergolaBeamGeo = new THREE.BoxGeometry(5.2, 0.08, 0.08)
const pergolaCrossGeo = new THREE.BoxGeometry(0.07, 0.06, 2.15)
const pergolaRafterGeo = new THREE.BoxGeometry(0.045, 0.045, 1.98)
const pergolaPostGeo = new THREE.BoxGeometry(0.07, 2.48, 0.07)
const pergolaBasePlateGeo = new THREE.BoxGeometry(0.14, 0.025, 0.14)
const climbingIvyGeo = new THREE.DodecahedronGeometry(0.055, 0)

const lanternCableGeo = new THREE.TubeGeometry(lanternCatenaryCurve, 28, 0.0045, 6, false)
const lanternAnchorGeo = new THREE.BoxGeometry(0.032, 0.032, 0.032)
const lanternClipGeo = new THREE.BoxGeometry(0.018, 0.018, 0.018)
const lanternCordGeo = new THREE.CylinderGeometry(0.003, 0.003, 0.15, 6)
const lanternCapGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.014, 12)
const lanternBodyGeo = new THREE.CylinderGeometry(0.062, 0.056, 0.155, 12)
const lanternRibGeo = new THREE.TorusGeometry(0.062, 0.0035, 6, 14)

// Materials
const plinthMat = new THREE.MeshStandardMaterial({ color: '#241a12', roughness: 0.84 })
const slabMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.88 })
const curbMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.78 })
const plankMat = new THREE.MeshStandardMaterial({
  color: '#ffffff',
  bumpScale: 0.006,
  roughness: 0.68,
})
const trenchMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.92 })
const pebbleMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.86 })
const puddleMat = new THREE.MeshStandardMaterial({
  color: '#1e3a5f',
  roughness: 0.06,
  metalness: 0.55,
  transparent: true,
  opacity: 0.58,
})

const facadeWallMat = new THREE.MeshStandardMaterial({
  color: WALL_PALETTES.cream,
  bumpScale: 0.006,
  roughness: 0.9,
})
const darkTrimMat = new THREE.MeshStandardMaterial({ color: '#2b1b11', roughness: 0.65 })
const oakMat = new THREE.MeshStandardMaterial({
  color: '#a8784d',
  roughness: 0.58,
})
const steelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.36, metalness: 0.82 })
const bronzeMat = new THREE.MeshStandardMaterial({ color: '#443528', roughness: 0.45, metalness: 0.65 })
const glassDoorMat = new THREE.MeshStandardMaterial({
  color: '#fef3c7',
  transparent: true,
  opacity: 0.22,
  roughness: 0.1,
  metalness: 0.15,
  depthWrite: false,
  side: THREE.DoubleSide,
})
const curtainMat = new THREE.MeshStandardMaterial({
  color: '#fff7ed',
  transparent: true,
  opacity: 0.58,
  roughness: 0.92,
  side: THREE.DoubleSide,
})
const glassRailMat = new THREE.MeshStandardMaterial({
  color: '#bae6fd',
  transparent: true,
  opacity: 0.16,
  roughness: 0.12,
  metalness: 0.1,
  depthWrite: false,
  side: THREE.DoubleSide,
})
const doorGlowMat = new THREE.MeshStandardMaterial({
  color: '#fde68a',
  emissive: '#f59e0b',
  emissiveIntensity: 0.65,
  roughness: 0.5,
})
const returnMatTrimMat = new THREE.MeshStandardMaterial({ color: '#8c4e3e', roughness: 0.9 })
const returnMatMaterial = new THREE.MeshStandardMaterial({
  roughness: 0.92,
})

let _balconyTexturesAttached = false
function ensureBalconyTextures() {
  if (_balconyTexturesAttached) return
  _balconyTexturesAttached = true
  const oakMaps = texturePool.getOakWoodMaps()
  const plasterMaps = texturePool.getPlasterWallMaps()
  const matInTex = texturePool.getBalconyMatTexture('in')
  if (oakMaps) {
    plankMat.map = oakMaps.map || null
    plankMat.bumpMap = oakMaps.bumpMap || null
    plankMat.needsUpdate = true
    oakMat.map = oakMaps.map || null
    oakMat.needsUpdate = true
  }
  if (plasterMaps) {
    facadeWallMat.map = plasterMaps.map || null
    facadeWallMat.bumpMap = plasterMaps.bumpMap || null
    facadeWallMat.needsUpdate = true
  }
  if (matInTex) {
    returnMatMaterial.map = matInTex
    returnMatMaterial.needsUpdate = true
  }
}
const climbingIvyMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.76 })

// Module-level zero-allocation scratch buffers
const _balDummy = new THREE.Object3D()
const _balColor = new THREE.Color()

function BalconyDiorama() {
  useMemo(() => ensureBalconyTextures(), [])
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const stringLightsOn = useStore((state) => state.stringLightsOn)
  const wallTheme = useStore((state) => state.wallTheme)
  const rugTheme = useStore((state) => state.rugTheme)
  const openGuestbook = useStore((state) => state.openGuestbook)

  const planksRef = useRef(null)
  const pebblesRef = useRef(null)
  const balustersRef = useRef(null)
  const climbingIvyRef = useRef(null)
  const lanternRefs = useRef([])

  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const isNight = activePreset === 'night' || activePreset === 'rainy'
  const isLit = stringLightsOn || isNight || activePreset === 'sunset' || activePreset === 'aurora'

  useEffect(() => {
    facadeWallMat.color.set(WALL_PALETTES[wallTheme] || WALL_PALETTES.cream)
  }, [wallTheme])

  useEffect(() => {
    returnMatTrimMat.color.set(MAT_TRIM_THEMES[rugTheme] || MAT_TRIM_THEMES.terracotta)
  }, [rugTheme])

  useLayoutEffect(() => {
    const planks = planksRef.current
    if (planks) {
      for (let i = 0; i < PLANK_COUNT; i++) {
        const z = -1.56 + i * 0.168
        _balDummy.position.set(-0.2, 0.012, z)
        _balDummy.rotation.set(0, 0, 0)
        _balDummy.scale.set(1, 1, 1)
        _balDummy.updateMatrix()
        planks.setMatrixAt(i, _balDummy.matrix)
        _balColor.set(i % 2 === 0 ? '#8c5f3c' : '#795031')
        planks.setColorAt(i, _balColor)
      }
      planks.instanceMatrix.needsUpdate = true
      if (planks.instanceColor) planks.instanceColor.needsUpdate = true
    }

    const pebbles = pebblesRef.current
    if (pebbles) {
      const stonePalette = ['#94a3b8', '#cbd5e1', '#64748b', '#e2e8f0']
      for (let i = 0; i < PEBBLE_COUNT; i++) {
        if (i < 20) {
          _balDummy.position.set(-2.62 + i * 0.275, 0.025, -1.86 + ((i % 3) - 1) * 0.07)
        } else {
          const j = i - 20
          _balDummy.position.set(2.64 + ((j % 3) - 1) * 0.07, 0.025, -1.52 + j * 0.25)
        }
        _balDummy.rotation.set((i * 0.7) % 3, (i * 1.1) % 3, 0)
        const s = 0.8 + (i % 4) * 0.24
        _balDummy.scale.set(s * 1.15, s * 0.55, s)
        _balDummy.updateMatrix()
        pebbles.setMatrixAt(i, _balDummy.matrix)
        _balColor.set(stonePalette[i % stonePalette.length])
        pebbles.setColorAt(i, _balColor)
      }
      pebbles.instanceMatrix.needsUpdate = true
      if (pebbles.instanceColor) pebbles.instanceColor.needsUpdate = true
    }

    const balusters = balustersRef.current
    if (balusters) {
      for (let i = 0; i < BALUSTER_COUNT; i++) {
        const [bx, bz] = BALUSTER_POSITIONS[i]
        _balDummy.position.set(bx, 0.44, bz)
        _balDummy.rotation.set(0, 0, 0)
        _balDummy.scale.set(1, 1, 1)
        _balDummy.updateMatrix()
        balusters.setMatrixAt(i, _balDummy.matrix)
      }
      balusters.instanceMatrix.needsUpdate = true
    }

    // 16 Climbing Ivy Leaves Spiraling up the Rear Pergola Post
    const ivy = climbingIvyRef.current
    if (ivy) {
      const ivyTones = ['#15803d', '#22c55e', '#4ade80', '#16a34a']
      for (let i = 0; i < CLIMBING_IVY_COUNT; i++) {
        const angle = i * 1.1
        const py = 0.26 + i * 0.135
        _balDummy.position.set(2.22 + Math.cos(angle) * 0.065, py, -1.65 + Math.sin(angle) * 0.065)
        _balDummy.rotation.set(i * 0.3, angle, 0.2)
        _balDummy.scale.setScalar(0.75 + (i % 3) * 0.18)
        _balDummy.updateMatrix()
        ivy.setMatrixAt(i, _balDummy.matrix)
        _balColor.set(ivyTones[i % ivyTones.length])
        ivy.setColorAt(i, _balColor)
      }
      ivy.instanceMatrix.needsUpdate = true
      if (ivy.instanceColor) ivy.instanceColor.needsUpdate = true
    }
  }, [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    for (let i = 0; i < LANTERN_CURVE_POINTS.length; i++) {
      const ref = lanternRefs.current[i]
      if (!ref) continue
      ref.rotation.z = Math.sin(t * 1.35 + i * 0.82) * 0.055
    }
  })

  const handleReturnRoom = () => {
    useStore.getState().transitionToSpace('room')
  }

  const handleTelescopeClick = () => {
    emitSound('fireflyChime')
    useStore.setState({
      storyWhisper: {
        id: `whisper_telescope_${Date.now()}`,
        emoji: '🔭',
        key: 'game.balcony.telescope_whisper',
      },
    })
  }

  return (
    <group position={[0, 0, 0]}>
      {/* ── 1. BALCONY BASE PLINTH, TEAK DECK & JAPANESE PEBBLE DRAINAGE ── */}
      <mesh position={[0, -0.18, 0]} receiveShadow geometry={plinthGeo} material={plinthMat} />
      <mesh position={[0, -0.025, 0]} receiveShadow geometry={slabGeo} material={slabMat} />
      <mesh position={[0, 0.04, 2.13]} receiveShadow castShadow geometry={curbGeo} material={curbMat} />

      <instancedMesh
        ref={planksRef}
        args={[plankGeo, plankMat, PLANK_COUNT]}
        receiveShadow
        frustumCulled={false}
      />

      <mesh position={[-0.1, 0.005, -1.86]} receiveShadow geometry={trenchBedGeo} material={trenchMat} />
      <mesh position={[2.64, 0.005, 0.14]} receiveShadow geometry={trenchSideGeo} material={trenchMat} />
      <instancedMesh
        ref={pebblesRef}
        args={[pebbleGeo, pebbleMat, PEBBLE_COUNT]}
        receiveShadow
        frustumCulled={false}
      />

      {activePreset === 'rainy' && (
        <>
          <mesh position={[0.95, 0.026, 0.92]} rotation={[-Math.PI / 2, 0, 0]} geometry={puddleGeo} material={puddleMat} />
          <mesh
            position={[-0.75, 0.026, 1.35]}
            rotation={[-Math.PI / 2, 0, 0.4]}
            scale={[0.8, 0.65, 1]}
            geometry={puddleGeo}
            material={puddleMat}
          />
        </>
      )}

      {/* ── 2. LEFT EXTERIOR ROOM FACADE, KUMIKO SLIDING DOOR & ANDON SCONCE ── */}
      <group>
        <mesh position={[-2.92, 1.44, 0]} receiveShadow castShadow geometry={wallGeo} material={facadeWallMat} />
        <mesh position={[-2.92, 0.07, 0]} geometry={wallBaseGeo} material={darkTrimMat} />
        <mesh position={[-2.92, 2.9, 0]} castShadow geometry={wallCopingGeo} material={curbMat} />

        {/* Corner Rain Downspout & Wall Clamps */}
        <mesh position={[-2.82, 1.44, -2.02]} castShadow geometry={downspoutPipeGeo} material={steelMat} />
        {[0.55, 1.45, 2.35].map((cy, idx) => (
          <mesh key={idx} position={[-2.83, cy, -2.02]} geometry={downspoutClampGeo} material={bronzeMat} />
        ))}

        {/* Interactive Sliding Glass Patio Door + Kumiko Bars + Sheer Curtains + Return Mat */}
        <InteractiveObject name="balcony_return" onClick={handleReturnRoom} hoverLift={0.012}>
          <group position={[-2.84, 1.12, 0.25]}>
            <mesh position={[0, 1.08, 0]} geometry={doorOuterHGeo} material={steelMat} />
            <mesh position={[0, -1.08, 0]} geometry={doorOuterHGeo} material={steelMat} />
            <mesh position={[0, 0, -0.92]} geometry={doorOuterVGeo} material={steelMat} />
            <mesh position={[0, 0, 0.92]} geometry={doorOuterVGeo} material={steelMat} />
            <mesh position={[0.04, -1.09, 0]} geometry={doorTrackGeo} material={bronzeMat} />

            {/* Warm Backlit Indoor Glow + Framed Sheer Curtains */}
            <mesh position={[-0.01, 0, 0]} rotation={[0, Math.PI / 2, 0]} geometry={doorBackGlowGeo} material={doorGlowMat} />
            <mesh position={[-0.002, 0, -0.68]} rotation={[0, Math.PI / 2, 0]} geometry={curtainPanelGeo} material={curtainMat} />
            <mesh position={[-0.002, 0, 0.68]} rotation={[0, Math.PI / 2, 0]} geometry={curtainPanelGeo} material={curtainMat} />

            {/* Fixed Left Leaf with Kumiko Horizontal Bars */}
            <group position={[0.02, 0, -0.44]}>
              <mesh position={[0, 0, -0.43]} geometry={doorLeafFrameVGeo} material={oakMat} />
              <mesh position={[0, 0, 0.43]} geometry={doorLeafFrameVGeo} material={oakMat} />
              <mesh position={[0, 1.03, 0]} geometry={doorLeafFrameHGeo} material={oakMat} />
              <mesh position={[0, -1.03, 0]} geometry={doorLeafFrameHGeo} material={oakMat} />
              <mesh position={[0.01, 0.56, 0]} geometry={doorKumikoBarGeo} material={oakMat} />
              <mesh position={[0.01, -0.46, 0]} geometry={doorKumikoBarGeo} material={oakMat} />
              <mesh rotation={[0, Math.PI / 2, 0]} geometry={doorGlassGeo} material={glassDoorMat} />
            </group>

            {/* Sliding Right Leaf (Slightly Ajar) with Kumiko Bars */}
            <group position={[0.055, 0, 0.34]}>
              <mesh position={[0, 0, -0.43]} geometry={doorLeafFrameVGeo} material={oakMat} />
              <mesh position={[0, 0, 0.43]} geometry={doorLeafFrameVGeo} material={oakMat} />
              <mesh position={[0, 1.03, 0]} geometry={doorLeafFrameHGeo} material={oakMat} />
              <mesh position={[0, -1.03, 0]} geometry={doorLeafFrameHGeo} material={oakMat} />
              <mesh position={[0.01, 0.56, 0]} geometry={doorKumikoBarGeo} material={oakMat} />
              <mesh position={[0.01, -0.46, 0]} geometry={doorKumikoBarGeo} material={oakMat} />
              <mesh position={[0.025, -0.06, -0.34]} geometry={doorHandleGeo} material={steelMat} />
              <mesh rotation={[0, Math.PI / 2, 0]} geometry={doorGlassGeo} material={glassDoorMat} />
            </group>
          </group>

          {/* Return Threshold Mat (<- ROOM) */}
          <group position={[-2.28, 0.025, 0.25]}>
            <RoundedBox
              args={[0.74, 0.014, 1.28]}
              radius={0.006}
              smoothness={2}
              position={[0, 0.007, 0]}
              receiveShadow
              castShadow
              material={returnMatTrimMat}
            />
            <group position={[0, 0.015, 0]} rotation={[0, Math.PI / 2, 0]}>
              <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow geometry={returnMatGeo} material={returnMatMaterial} />
            </group>
          </group>
        </InteractiveObject>

        {/* Slatted Cedar Japanese Andon Exterior Sconce */}
        <group position={[-2.82, 1.9, -1.25]}>
          <mesh geometry={andonFrameGeo} material={steelMat} />
          <mesh position={[0.02, 0, 0]} geometry={andonDiffuserGeo}>
            <meshStandardMaterial
              color="#fef3c7"
              emissive={isLit ? '#fbbf24' : '#000000'}
              emissiveIntensity={isLit ? 1.2 : 0.05}
              toneMapped={!isLit}
              roughness={0.42}
            />
          </mesh>
          {[-0.045, -0.015, 0.015, 0.045].map((sz, idx) => (
            <mesh key={idx} position={[0.055, 0, sz]} geometry={andonSlatGeo} material={oakMat} />
          ))}
        </group>

        <BalconyACUnit />
        <BalconyHerbShelf />
      </group>

      {/* ── 3. ARCHITECTURAL GLASS & OAK TOP RAILING ── */}
      <instancedMesh
        ref={balustersRef}
        args={[balusterGeo, steelMat, BALUSTER_COUNT]}
        castShadow
        frustumCulled={false}
      />
      <mesh position={[0.06, 0.9, -2.12]} castShadow receiveShadow geometry={railBackGeo} material={oakMat} />
      <mesh position={[2.92, 0.9, 0.0]} castShadow receiveShadow geometry={railRightGeo} material={oakMat} />
      <mesh position={[0.04, 0.48, -2.12]} geometry={glassBackGeo} material={glassRailMat} />
      <mesh position={[2.92, 0.48, 0.0]} rotation={[0, Math.PI / 2, 0]} geometry={glassRightGeo} material={glassRailMat} />

      {/* ── 4. TIMBER PERGOLA, CLIMBING IVY & CATENARY CHOCHIN LANTERNS ── */}
      <group>
        <mesh position={[-0.3, 2.48, -1.65]} castShadow geometry={pergolaBeamGeo} material={oakMat} />
        <mesh position={[-0.3, 2.48, 0.22]} castShadow geometry={pergolaBeamGeo} material={oakMat} />
        <mesh position={[2.22, 1.24, -1.65]} castShadow geometry={pergolaPostGeo} material={oakMat} />
        <mesh position={[2.22, 1.24, 0.22]} castShadow geometry={pergolaPostGeo} material={oakMat} />
        <mesh position={[2.22, 0.036, -1.65]} geometry={pergolaBasePlateGeo} material={steelMat} />
        <mesh position={[2.22, 0.036, 0.22]} geometry={pergolaBasePlateGeo} material={steelMat} />
        {[-2.0, -1.16, -0.32, 0.52, 1.37, 2.22].map((rx, idx) => (
          <mesh key={idx} position={[rx, 2.52, -0.72]} castShadow geometry={idx === 2 || idx === 5 ? pergolaCrossGeo : pergolaRafterGeo} material={oakMat} />
        ))}
        <instancedMesh
          ref={climbingIvyRef}
          args={[climbingIvyGeo, climbingIvyMat, CLIMBING_IVY_COUNT]}
          castShadow
          frustumCulled={false}
        />
      </group>

      {/* Catenary Cable + 6 Ribbed Paper Chochin Lanterns */}
      <InteractiveObject name="balcony_lanterns" onClick={openGuestbook} hoverLift={0}>
        <group position={[0, 2.49, -0.72]}>
          <mesh position={[-2.85, 0, 0]} geometry={lanternAnchorGeo} material={steelMat} />
          <mesh position={[2.22, 0, 0]} geometry={lanternAnchorGeo} material={steelMat} />
          <mesh geometry={lanternCableGeo} material={steelMat} />
          {LANTERN_CURVE_POINTS.map(([lx, ly, lz], idx) => (
            <group
              key={idx}
              position={[lx, ly, lz]}
              ref={(el) => {
                lanternRefs.current[idx] = el
              }}
            >
              <mesh position={[0, 0, 0]} geometry={lanternClipGeo} material={steelMat} />
              <mesh position={[0, -0.075, 0]} geometry={lanternCordGeo} material={steelMat} />
              <mesh position={[0, -0.15, 0]} geometry={lanternCapGeo} material={darkTrimMat} />
              <mesh position={[0, -0.228, 0]} geometry={lanternBodyGeo}>
                <meshStandardMaterial
                  color={isLit ? '#fef3c7' : '#e2e8f0'}
                  emissive={isLit ? '#f59e0b' : '#000000'}
                  emissiveIntensity={isLit ? 1.15 : 0.08}
                  toneMapped={!isLit}
                  roughness={0.5}
                />
              </mesh>
              {[-0.185, -0.228, -0.27].map((ry, rIdx) => (
                <mesh key={rIdx} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={lanternRibGeo} material={darkTrimMat} />
              ))}
              <mesh position={[0, -0.305, 0]} geometry={lanternCapGeo} material={darkTrimMat} />
            </group>
          ))}
        </group>
      </InteractiveObject>

      <BalconyWindChime />

      {/* ── 5. ARTISAN LOUNGE, TEA TABLE, TELESCOPE & GARDEN PROPS ── */}
      <BalconyLounge rugTheme={rugTheme} />
      <BalconyTeaTable isLit={isLit} />
      <BalconyTelescope onClick={handleTelescopeClick} />
      <BalconyGarden isLit={isLit} activePreset={activePreset} />

      {/* ── 6. BALCONY LOCAL ACCENT LIGHTS ── */}
      <pointLight
        position={[-2.15, 1.38, 0.25]}
        intensity={isLit ? 1.25 : 0.45}
        color="#fde68a"
        distance={5.2}
        decay={1.8}
      />
      <pointLight
        position={[0.1, 2.05, -0.65]}
        intensity={isLit ? 1.15 : 0.25}
        color="#f59e0b"
        distance={6.0}
        decay={1.8}
      />
    </group>
  )
}

export default memo(BalconyDiorama)
