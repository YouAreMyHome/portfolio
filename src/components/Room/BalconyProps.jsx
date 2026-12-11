import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import InteractiveObject from './InteractiveObject'
import useStore from '../../store/useStore'
import { texturePool } from './pools/TexturePool'
import { emitSound } from '../../utils/eventBus'

// Module-level zero-allocation scratch helpers
const _bpDummy = new THREE.Object3D()
const _bpColor = new THREE.Color()

const LOUNGE_ACCENTS = {
  terracotta: { primary: '#a8553f', secondary: '#556b58', blanket: '#c26d53' },
  matcha: { primary: '#4a6b53', secondary: '#8ea885', blanket: '#6f8c69' },
  indigo: { primary: '#3b4f6e', secondary: '#6366f1', blanket: '#52678a' },
}

// ── Shared Palette Materials ──
const oakMat = new THREE.MeshStandardMaterial({
  color: '#a8784d',
  roughness: 0.58,
})
const darkWalnutMat = new THREE.MeshStandardMaterial({ color: '#332014', roughness: 0.65 })
const cedarMat = new THREE.MeshStandardMaterial({ color: '#8f5d38', roughness: 0.68 })
const steelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.82 })
const darkBronzeMat = new THREE.MeshStandardMaterial({ color: '#29221d', roughness: 0.42, metalness: 0.72 })
const brassMat = new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.68, roughness: 0.24 })
const copperMat = new THREE.MeshStandardMaterial({ color: '#b86b4b', metalness: 0.65, roughness: 0.34 })
const rubberMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.92 })

const cushionMat = new THREE.MeshStandardMaterial({
  color: '#efe8dd',
  bumpScale: 0.01,
  roughness: 0.94,
})
const pillowPrimaryMat = new THREE.MeshStandardMaterial({ color: '#a8553f', roughness: 0.9 })
const pillowSecondaryMat = new THREE.MeshStandardMaterial({ color: '#556b58', roughness: 0.9 })
const blanketMat = new THREE.MeshStandardMaterial({
  color: '#c26d53',
  roughness: 0.96,
})

let _balconyPropsTexturesAttached = false
function ensureBalconyPropsTextures() {
  if (_balconyPropsTexturesAttached) return
  _balconyPropsTexturesAttached = true
  const oakMaps = texturePool.getOakWoodMaps()
  const linenMaps = texturePool.getLinenFabricMaps()
  if (oakMaps) {
    oakMat.map = oakMaps.map || null
    oakMat.needsUpdate = true
  }
  if (linenMaps) {
    cushionMat.map = linenMaps.map || null
    cushionMat.bumpMap = linenMaps.bumpMap || null
    cushionMat.needsUpdate = true
    blanketMat.map = linenMaps.map || null
    blanketMat.needsUpdate = true
  }
}
const creamLinenMat = new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.88 })

const ceramicWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.32 })
const stonewareMat = new THREE.MeshStandardMaterial({ color: '#d6ccc2', roughness: 0.55 })
const terracottaMat = new THREE.MeshStandardMaterial({ color: '#b45a40', roughness: 0.78 })
const sagePotMat = new THREE.MeshStandardMaterial({ color: '#6b8e78', roughness: 0.42 })
const soilMat = new THREE.MeshStandardMaterial({ color: '#2d2118', roughness: 0.95 })
const stoneMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.82 })
const whiteStoneMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82 })

const matchaTeaMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.16, metalness: 0.1 })
const coffeeMat = new THREE.MeshStandardMaterial({ color: '#3e2723', roughness: 0.18 })
const wagashiPinkMat = new THREE.MeshStandardMaterial({ color: '#f9a8d4', roughness: 0.62 })
const wagashiGreenMat = new THREE.MeshStandardMaterial({ color: '#86efac', roughness: 0.62 })

const clearGlassMat = new THREE.MeshStandardMaterial({
  color: '#e0f2fe',
  transparent: true,
  opacity: 0.28,
  roughness: 0.08,
  metalness: 0.15,
  depthWrite: false,
})
const aquaGlassMat = new THREE.MeshStandardMaterial({
  color: '#67e8f9',
  transparent: true,
  opacity: 0.62,
  roughness: 0.1,
  metalness: 0.12,
  side: THREE.DoubleSide,
})
const lensMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', metalness: 0.48, roughness: 0.1 })

const acShellMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.44 })
const acCapMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.5 })
const acShroudMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.75 })
const badgeBlueMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' })

const walkmanBodyMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', metalness: 0.35, roughness: 0.4 })
const silverMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.75, roughness: 0.28 })
const headphonePadMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.82 })
const magRedMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.65 })
const magAmberMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.65 })
const magBlueMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.65 })

const tanzakuPaperMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.72, side: THREE.DoubleSide })
const tanzakuAccentMat = new THREE.MeshBasicMaterial({ color: '#ef4444' })
const ribbonMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.7 })

const foliageInstMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78 })
const budInstMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })
const umbrellaStandMat = new THREE.MeshStandardMaterial({ color: '#5a7d67', roughness: 0.42, side: THREE.DoubleSide })
const umbrellaStandInnerMat = new THREE.MeshStandardMaterial({ color: '#1b2620', roughness: 0.92, side: THREE.BackSide })
const umbrellaClothMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.74 })
const fireflyMat = new THREE.MeshBasicMaterial({ color: '#fde047', toneMapped: false })
const rainStreakMat = new THREE.MeshBasicMaterial({
  color: '#bae6fd',
  transparent: true,
  opacity: 0.42,
  depthWrite: false,
})
const steamMat = new THREE.MeshBasicMaterial({
  color: '#f8fafc',
  transparent: true,
  opacity: 0.36,
  depthWrite: false,
})
const flameOuterMat = new THREE.MeshBasicMaterial({
  color: '#fb923c',
  transparent: true,
  opacity: 0.92,
  toneMapped: false,
})
const flameCoreMat = new THREE.MeshBasicMaterial({ color: '#fffbeb', toneMapped: false })
const flameHaloMat = new THREE.MeshBasicMaterial({
  color: '#fde68a',
  transparent: true,
  opacity: 0.24,
  depthWrite: false,
})

// ── Shared Curve Tube Geometries (Created Once) ──
const acPipeCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.18, 0.14, -0.34),
  new THREE.Vector3(-0.24, 0.08, -0.44),
  new THREE.Vector3(-0.3, -0.04, -0.48),
  new THREE.Vector3(-0.34, 0.24, -0.52),
])
const acPipeGeo = new THREE.TubeGeometry(acPipeCurve, 14, 0.014, 7, false)

const acDrainCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.18, -0.18, -0.32),
  new THREE.Vector3(-0.25, -0.26, -0.36),
  new THREE.Vector3(-0.28, -0.33, -0.28),
])
const acDrainGeo = new THREE.TubeGeometry(acDrainCurve, 10, 0.008, 6, false)

const bonsaiTrunkMainCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0.32, 0),
  new THREE.Vector3(-0.04, 0.56, 0.03),
  new THREE.Vector3(-0.08, 0.84, 0.05),
])
const bonsaiTrunkMainGeo = new THREE.TubeGeometry(bonsaiTrunkMainCurve, 12, 0.036, 7, false)

const bonsaiBranchLeftCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.04, 0.56, 0.03),
  new THREE.Vector3(-0.18, 0.72, -0.05),
  new THREE.Vector3(-0.26, 0.86, -0.08),
])
const bonsaiBranchLeftGeo = new THREE.TubeGeometry(bonsaiBranchLeftCurve, 10, 0.02, 6, false)

const bonsaiBranchRightCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.02, 0.64, 0.02),
  new THREE.Vector3(0.14, 0.79, 0.08),
  new THREE.Vector3(0.22, 0.94, 0.04),
])
const bonsaiBranchRightGeo = new THREE.TubeGeometry(bonsaiBranchRightCurve, 10, 0.018, 6, false)

// ── Shared Static Primitives ──
const acBodyGeo = new THREE.BoxGeometry(0.42, 0.52, 0.72)
const acTopCapGeo = new THREE.BoxGeometry(0.44, 0.035, 0.74)
const acShroudGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.03, 18)
const acGrilleRingGeo = new THREE.RingGeometry(0.155, 0.185, 20)
const acLouverGeo = new THREE.BoxGeometry(0.012, 0.01, 0.34)
const acBladeGeo = new THREE.BoxGeometry(0.012, 0.25, 0.042)
const acHubGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10)
const acBracketGeo = new THREE.BoxGeometry(0.4, 0.035, 0.05)
const acFootGeo = new THREE.BoxGeometry(0.06, 0.025, 0.06)
const acSideVentGeo = new THREE.BoxGeometry(0.24, 0.016, 0.01)
const acBadgeGeo = new THREE.BoxGeometry(0.01, 0.04, 0.07)
const acFlangeGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10)

const shelfPlankGeo = new THREE.BoxGeometry(0.24, 0.028, 0.78)
const shelfBracketGeo = new THREE.BoxGeometry(0.18, 0.08, 0.025)
const waterCanBodyGeo = new THREE.CylinderGeometry(0.048, 0.062, 0.125, 14)
const waterCanSpoutGeo = new THREE.CylinderGeometry(0.008, 0.015, 0.14, 8)
const waterCanRoseGeo = new THREE.ConeGeometry(0.022, 0.026, 10)
const waterCanHandleGeo = new THREE.TorusGeometry(0.045, 0.007, 6, 14, Math.PI * 1.15)
const miniPotGeo = new THREE.CylinderGeometry(0.048, 0.036, 0.078, 12)
const miniPotRimGeo = new THREE.CylinderGeometry(0.053, 0.051, 0.016, 12)
const miniSoilGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.008, 10)
const succulentPetalGeo = new THREE.ConeGeometry(0.022, 0.042, 5)
const rosemarySprigGeo = new THREE.CylinderGeometry(0.004, 0.006, 0.075, 5)

const chimeCordGeo = new THREE.CylinderGeometry(0.0025, 0.0025, 0.11, 6)
const chimeInnerCordGeo = new THREE.CylinderGeometry(0.002, 0.002, 0.16, 6)
const chimeBellGeo = new THREE.SphereGeometry(0.048, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68)
const chimeClapperGeo = new THREE.SphereGeometry(0.012, 8, 8)
const chimeTanzakuGeo = new THREE.BoxGeometry(0.036, 0.13, 0.003)
const chimeTanzakuStripeGeo = new THREE.BoxGeometry(0.038, 0.012, 0.004)

const benchFrameGeo = new THREE.BoxGeometry(1.78, 0.048, 0.76)
const benchLegGeo = new THREE.CylinderGeometry(0.024, 0.018, 0.27, 8)
const benchFerruleGeo = new THREE.CylinderGeometry(0.02, 0.018, 0.04, 8)
const benchArmGeo = new THREE.BoxGeometry(0.07, 0.04, 0.72)
const benchArmPostGeo = new THREE.BoxGeometry(0.05, 0.22, 0.05)
const benchBackRailGeo = new THREE.BoxGeometry(1.78, 0.045, 0.045)
const benchBackPostGeo = new THREE.BoxGeometry(0.045, 0.42, 0.045)
const benchSlatGeo = new THREE.BoxGeometry(0.07, 0.34, 0.022)
const bolsterGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.32, 12)
const blanketFoldGeo = new THREE.BoxGeometry(0.42, 0.035, 0.56)
const blanketDrapeGeo = new THREE.BoxGeometry(0.045, 0.32, 0.56)
const crateSideGeo = new THREE.BoxGeometry(0.32, 0.2, 0.02)
const crateEndGeo = new THREE.BoxGeometry(0.02, 0.2, 0.28)
const crateBottomGeo = new THREE.BoxGeometry(0.32, 0.018, 0.28)
const magBookGeo = new THREE.BoxGeometry(0.032, 0.24, 0.2)

const walkmanGeo = new THREE.BoxGeometry(0.095, 0.026, 0.125)
const walkmanWinGeo = new THREE.BoxGeometry(0.052, 0.004, 0.058)
const hpBandGeo = new THREE.TorusGeometry(0.075, 0.009, 6, 16, Math.PI)
const hpCupGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.024, 12)

const railMugGeo = new THREE.CylinderGeometry(0.036, 0.032, 0.076, 12)
const railMugHandleGeo = new THREE.TorusGeometry(0.02, 0.005, 6, 10, Math.PI)
const railMugCoffeeGeo = new THREE.CircleGeometry(0.032, 12)

const tableTopGeo = new THREE.BoxGeometry(1.04, 0.038, 0.66)
const tableShelfGeo = new THREE.BoxGeometry(0.86, 0.02, 0.48)
const tableLegGeo = new THREE.BoxGeometry(0.044, 0.28, 0.044)
const coasterGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.008, 12)
const trayBaseGeo = new THREE.BoxGeometry(0.38, 0.014, 0.28)
const trayRimHGeo = new THREE.BoxGeometry(0.4, 0.026, 0.014)
const trayRimVGeo = new THREE.BoxGeometry(0.014, 0.026, 0.28)
const kyusuBodyGeo = new THREE.SphereGeometry(0.062, 14, 12)
const kyusuLidGeo = new THREE.CylinderGeometry(0.034, 0.036, 0.014, 12)
const kyusuKnobGeo = new THREE.SphereGeometry(0.01, 8, 8)
const kyusuSpoutGeo = new THREE.CylinderGeometry(0.009, 0.015, 0.058, 8)
const kyusuHandleGeo = new THREE.CylinderGeometry(0.01, 0.013, 0.075, 8)
const yunomiGeo = new THREE.CylinderGeometry(0.028, 0.022, 0.044, 12)
const teaSurfaceGeo = new THREE.CircleGeometry(0.025, 12)
const mochiPlateGeo = new THREE.CylinderGeometry(0.055, 0.044, 0.01, 12)
const mochiGeo = new THREE.SphereGeometry(0.019, 10, 8)
const steamGeo = new THREE.SphereGeometry(0.022, 8, 8)

const sketchbookPageGeo = new THREE.BoxGeometry(0.14, 0.012, 0.2)
const sketchbookInkGeo = new THREE.BoxGeometry(0.095, 0.003, 0.085)
const sketchbookSpineGeo = new THREE.BoxGeometry(0.016, 0.016, 0.204)
const penGeo = new THREE.CylinderGeometry(0.005, 0.004, 0.14, 8)

const lanternBaseGeo = new THREE.CylinderGeometry(0.064, 0.072, 0.024, 12)
const lanternGlassGeo = new THREE.CylinderGeometry(0.05, 0.052, 0.125, 12)
const lanternRodGeo = new THREE.CylinderGeometry(0.0035, 0.0035, 0.145, 6)
const lanternDomeGeo = new THREE.ConeGeometry(0.06, 0.042, 12)
const lanternRingGeo = new THREE.TorusGeometry(0.022, 0.004, 6, 12)
const flameOuterGeo = new THREE.ConeGeometry(0.011, 0.03, 8)
const flameCoreGeo = new THREE.ConeGeometry(0.0055, 0.018, 8)
const flameHaloGeo = new THREE.SphereGeometry(0.032, 10, 10)

const TRIPOD_HUB_Y = 0.92
const TRIPOD_SPREAD_R = 0.28
const TRIPOD_LEG_LEN = Math.hypot(TRIPOD_HUB_Y, TRIPOD_SPREAD_R)
const TRIPOD_TILT = Math.atan2(TRIPOD_SPREAD_R, TRIPOD_HUB_Y)

const tripodLegGeo = new THREE.CylinderGeometry(0.018, 0.012, TRIPOD_LEG_LEN, 8)
const tripodBootGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.05, 8)
const tripodClampGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.04, 8)
const tripodTrayGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.014, 3)
const tripodHubGeo = new THREE.CylinderGeometry(0.055, 0.062, 0.055, 12)
const yokeArmGeo = new THREE.BoxGeometry(0.026, 0.12, 0.04)
const scopeBarrelGeo = new THREE.CylinderGeometry(0.046, 0.036, 0.56, 16)
const scopeDewShieldGeo = new THREE.CylinderGeometry(0.056, 0.05, 0.18, 16)
const scopeRingGeo = new THREE.CylinderGeometry(0.054, 0.054, 0.028, 16)
const scopeLensGeo = new THREE.CircleGeometry(0.05, 16)
const finderTubeGeo = new THREE.CylinderGeometry(0.016, 0.013, 0.22, 10)
const diagGeo = new THREE.BoxGeometry(0.03, 0.045, 0.03)
const eyepieceGeo = new THREE.CylinderGeometry(0.014, 0.012, 0.048, 10)
const focusKnobGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.075, 10)

const potTallGeo = new THREE.CylinderGeometry(0.22, 0.16, 0.32, 14)
const potCollarGeo = new THREE.CylinderGeometry(0.235, 0.225, 0.048, 14)
const potSaucerGeo = new THREE.CylinderGeometry(0.2, 0.18, 0.025, 14)
const potSoilGeo = new THREE.CylinderGeometry(0.195, 0.195, 0.02, 12)
const potPebbleGeo = new THREE.DodecahedronGeometry(0.026, 0)
const canopyLeafGeo = new THREE.DodecahedronGeometry(0.125, 0)

const toroStepGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.04, 6)
const toroShaftGeo = new THREE.CylinderGeometry(0.052, 0.068, 0.16, 6)
const toroChamberPostGeo = new THREE.BoxGeometry(0.016, 0.09, 0.016)
const toroCoreGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.08, 6)
const toroRoofGeo = new THREE.ConeGeometry(0.17, 0.09, 6)
const toroFinialGeo = new THREE.SphereGeometry(0.026, 8, 8)

const planterBoxGeo = new THREE.BoxGeometry(1.02, 0.19, 0.24)
const planterSoilGeo = new THREE.BoxGeometry(0.94, 0.04, 0.18)
const planterHookGeo = new THREE.BoxGeometry(0.03, 0.1, 0.09)
const ivyLeafGeo = new THREE.DodecahedronGeometry(0.058, 0)
const flowerBudGeo = new THREE.SphereGeometry(0.025, 8, 8)

const umbrellaStandGeo = new THREE.CylinderGeometry(0.095, 0.08, 0.34, 12, 1, true)
const umbrellaStandInnerGeo = new THREE.CylinderGeometry(0.088, 0.075, 0.32, 12, 1, true)
const umbrellaStandBaseGeo = new THREE.CircleGeometry(0.078, 12)
const umbrellaStandRimGeo = new THREE.TorusGeometry(0.095, 0.01, 6, 14)
const umbrellaCanopyGeo = new THREE.CylinderGeometry(0.034, 0.014, 0.48, 10)
const umbrellaStrapGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.024, 10)
const umbrellaShaftGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6)
const umbrellaHookGeo = new THREE.TorusGeometry(0.024, 0.009, 6, 10, Math.PI)

const fireflyGeo = new THREE.SphereGeometry(0.018, 6, 6)
const rainDropGeo = new THREE.BoxGeometry(0.007, 0.16, 0.007)

const MAPLE_LEAVES = Array.from({ length: 24 }, (_, i) => {
  const tier = i % 3
  const angle = i * 2.399
  const rad = tier === 0 ? 0.18 : tier === 1 ? 0.14 : 0.08
  return {
    x: -0.02 + Math.cos(angle) * rad + (tier === 0 ? -0.14 : tier === 1 ? 0.12 : -0.04),
    y: 0.84 + tier * 0.12 + ((i % 2) * 0.05),
    z: Math.sin(angle) * rad,
    scale: 0.72 + (i % 4) * 0.14,
    color: i % 5 === 0 ? '#d97706' : i % 3 === 0 ? '#15803d' : i % 2 === 0 ? '#4d7c0f' : '#22c55e',
  }
})

const BENCH_SLAT_COUNT = 9
const AC_LOUVER_COUNT = 9
const TRAILING_LEAF_COUNT = 36
const FLOWER_BUD_COUNT = 12
const FIREFLY_COUNT = 14
const RAIN_COUNT = 24
const STEAM_OFFSETS = [
  { x: -0.05, z: 0.06, phase: 0 },
  { x: 0.1, z: 0.05, phase: 1.7 },
  { x: 0.02, z: -0.02, phase: 3.4 },
]

export const BalconyACUnit = memo(function BalconyACUnit() {
  useMemo(() => ensureBalconyPropsTextures(), [])
  const louversRef = useRef(null)
  const fanRef = useRef(null)

  useLayoutEffect(() => {
    const mesh = louversRef.current
    if (!mesh) return
    for (let i = 0; i < AC_LOUVER_COUNT; i++) {
      _bpDummy.position.set(0.214, -0.13 + i * 0.032, -0.1)
      _bpDummy.rotation.set(0, 0, 0)
      _bpDummy.scale.set(1, 1, 1)
      _bpDummy.updateMatrix()
      mesh.setMatrixAt(i, _bpDummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [])

  useFrame((_, delta) => {
    if (fanRef.current) {
      fanRef.current.rotation.x += Math.min(delta, 0.05) * 4.2
    }
  })

  return (
    <group position={[-2.58, 0.36, -1.62]}>
      {/* Wall brackets & rubber anti-vibration feet */}
      <mesh position={[-0.08, -0.27, -0.22]} geometry={acBracketGeo} material={steelMat} />
      <mesh position={[-0.08, -0.27, 0.22]} geometry={acBracketGeo} material={steelMat} />
      {[
        [-0.14, -0.245, -0.22],
        [0.14, -0.245, -0.22],
        [-0.14, -0.245, 0.22],
        [0.14, -0.245, 0.22],
      ].map(([fx, fy, fz], idx) => (
        <mesh key={idx} position={[fx, fy, fz]} geometry={acFootGeo} material={rubberMat} />
      ))}

      {/* Main casing & beveled cap */}
      <mesh castShadow receiveShadow geometry={acBodyGeo} material={acShellMat} />
      <mesh position={[0, 0.26, 0]} geometry={acTopCapGeo} material={acCapMat} />

      {/* Fan shroud & spinning 4-blade impeller */}
      <mesh position={[0.198, 0, -0.1]} rotation={[0, 0, Math.PI / 2]} geometry={acShroudGeo} material={acShroudMat} />
      <mesh position={[0.213, 0, -0.1]} rotation={[0, Math.PI / 2, 0]} geometry={acGrilleRingGeo} material={steelMat} />
      <mesh position={[0.206, 0, -0.1]} rotation={[0, 0, Math.PI / 2]} geometry={acHubGeo} material={steelMat} />
      <group ref={fanRef} position={[0.204, 0, -0.1]}>
        <mesh geometry={acBladeGeo} material={steelMat} />
        <mesh rotation={[Math.PI / 2, 0, 0]} geometry={acBladeGeo} material={steelMat} />
      </group>

      {/* 9 Horizontal Grille Louvers via InstancedMesh */}
      <instancedMesh
        ref={louversRef}
        args={[acLouverGeo, steelMat, AC_LOUVER_COUNT]}
        frustumCulled={false}
      />

      {/* Side vent slots & inverter badge */}
      {[0.12, 0.05, -0.02, -0.09].map((vy, idx) => (
        <mesh key={idx} position={[0, vy, 0.362]} geometry={acSideVentGeo} material={acShroudMat} />
      ))}
      <mesh position={[0.212, 0.14, 0.22]} geometry={acBadgeGeo} material={badgeBlueMat} />

      {/* Copper refrigerant & drain tubing into wall flange */}
      <mesh geometry={acPipeGeo} material={copperMat} />
      <mesh geometry={acDrainGeo} material={steelMat} />
      <mesh position={[-0.33, 0.24, -0.52]} rotation={[0, 0, Math.PI / 2]} geometry={acFlangeGeo} material={darkBronzeMat} />
    </group>
  )
})

export const BalconyHerbShelf = memo(function BalconyHerbShelf() {
  return (
    <group position={[-2.74, 1.38, 1.56]}>
      <mesh castShadow receiveShadow geometry={shelfPlankGeo} material={oakMat} />
      <mesh position={[-0.04, -0.054, -0.26]} geometry={shelfBracketGeo} material={steelMat} />
      <mesh position={[-0.04, -0.054, 0.26]} geometry={shelfBracketGeo} material={steelMat} />

      {/* Detailed Brass Watering Can */}
      <group position={[0.01, 0.075, -0.21]} rotation={[0, 0.35, 0]}>
        <mesh geometry={waterCanBodyGeo} material={brassMat} />
        <mesh position={[-0.02, 0.045, 0]} rotation={[0, Math.PI / 2, 0]} geometry={waterCanHandleGeo} material={brassMat} />
        <mesh position={[0.072, 0.02, 0]} rotation={[0, 0, -0.78]} geometry={waterCanSpoutGeo} material={brassMat} />
        <mesh position={[0.125, 0.068, 0]} rotation={[0, 0, 2.35]} geometry={waterCanRoseGeo} material={copperMat} />
      </group>

      {/* 3 Succulent & Herb Pots */}
      {[
        { z: 0.02, potMat: terracottaMat, isSucculent: true },
        { z: 0.17, potMat: ceramicWhiteMat, isSucculent: true },
        { z: 0.31, potMat: sagePotMat, isSucculent: false },
      ].map((p, idx) => (
        <group key={idx} position={[0.01, 0.052, p.z]}>
          <mesh geometry={miniPotGeo} material={p.potMat} />
          <mesh position={[0, 0.036, 0]} geometry={miniPotRimGeo} material={p.potMat} />
          <mesh position={[0, 0.039, 0]} geometry={miniSoilGeo} material={soilMat} />
          {p.isSucculent ? (
            <group position={[0, 0.045, 0]}>
              {[0, 1, 2, 3, 4].map((r) => (
                <mesh
                  key={r}
                  position={[Math.cos(r * 1.256) * 0.018, 0.01, Math.sin(r * 1.256) * 0.018]}
                  rotation={[0.4, r * 1.256, 0]}
                  geometry={succulentPetalGeo}
                  material={pillowSecondaryMat}
                />
              ))}
            </group>
          ) : (
            <group position={[0, 0.055, 0]}>
              {[
                [0, 0.12, -0.01],
                [-0.18, 0, 0.012],
                [0.18, -0.1, 0.01],
              ].map(([rz, rx, px], sIdx) => (
                <mesh key={sIdx} position={[px, 0.015, 0]} rotation={[rx, 0, rz]} geometry={rosemarySprigGeo} material={pillowSecondaryMat} />
              ))}
            </group>
          )}
        </group>
      ))}
    </group>
  )
})

export const BalconyWindChime = memo(function BalconyWindChime() {
  const swayRef = useRef(null)
  const impulseRef = useRef(0)

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    impulseRef.current = THREE.MathUtils.lerp(impulseRef.current, 0, dt * 1.6)
    if (swayRef.current) {
      const t = state.clock.elapsedTime
      const amp = 0.085 + impulseRef.current
      swayRef.current.rotation.z = Math.sin(t * 2.1) * amp
      swayRef.current.rotation.x = Math.cos(t * 1.65) * amp * 0.55
    }
  })

  const handleClick = () => {
    impulseRef.current = 0.34
    emitSound('fireflyChime')
    useStore.setState({
      storyWhisper: {
        id: `whisper_windchime_${Date.now()}`,
        emoji: '🎐',
        key: 'game.balcony.windchime_whisper',
      },
    })
  }

  return (
    <InteractiveObject name="balcony_windchime" onClick={handleClick} hoverLift={0.012}>
      <group position={[1.95, 2.46, 0.16]} ref={swayRef}>
        <mesh position={[0, -0.055, 0]} geometry={chimeCordGeo} material={steelMat} />
        <mesh position={[0, -0.145, 0]} geometry={chimeBellGeo} material={aquaGlassMat} />
        <mesh position={[0, -0.22, 0]} geometry={chimeInnerCordGeo} material={steelMat} />
        <mesh position={[0, -0.18, 0]} geometry={chimeClapperGeo} material={cedarMat} />
        <group position={[0, -0.34, 0]}>
          <mesh geometry={chimeTanzakuGeo} material={tanzakuPaperMat} />
          <mesh position={[0, 0.055, 0]} geometry={chimeTanzakuStripeGeo} material={tanzakuAccentMat} />
          <mesh position={[0, -0.055, 0]} geometry={chimeTanzakuStripeGeo} material={tanzakuAccentMat} />
        </group>
      </group>
    </InteractiveObject>
  )
})

export const BalconyLounge = memo(function BalconyLounge({ rugTheme }) {
  useMemo(() => ensureBalconyPropsTextures(), [])
  const slatsRef = useRef(null)

  useEffect(() => {
    const accent = LOUNGE_ACCENTS[rugTheme] || LOUNGE_ACCENTS.terracotta
    pillowPrimaryMat.color.set(accent.primary)
    pillowSecondaryMat.color.set(accent.secondary)
    blanketMat.color.set(accent.blanket)
  }, [rugTheme])

  useLayoutEffect(() => {
    const mesh = slatsRef.current
    if (!mesh) return
    for (let i = 0; i < BENCH_SLAT_COUNT; i++) {
      _bpDummy.position.set(-0.72 + i * 0.18, 0.56, -0.36)
      _bpDummy.rotation.set(0, 0, 0)
      _bpDummy.scale.set(1, 1, 1)
      _bpDummy.updateMatrix()
      mesh.setMatrixAt(i, _bpDummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [])

  return (
    <group>
      {/* ── Engawa Lounge Bench ── */}
      <group position={[0.15, 0.025, -0.96]}>
        <mesh position={[0, 0.27, 0]} castShadow receiveShadow geometry={benchFrameGeo} material={oakMat} />
        {[
          [-0.78, -0.3],
          [0.78, -0.3],
          [-0.78, 0.3],
          [0.78, 0.3],
        ].map(([lx, lz], idx) => (
          <group key={idx} position={[lx, 0.135, lz]}>
            <mesh castShadow geometry={benchLegGeo} material={darkWalnutMat} />
            <mesh position={[0, -0.115, 0]} geometry={benchFerruleGeo} material={brassMat} />
          </group>
        ))}

        {/* Wooden armrests & slatted backrest */}
        <mesh position={[-0.86, 0.45, 0]} castShadow geometry={benchArmGeo} material={oakMat} />
        <mesh position={[0.86, 0.45, 0]} castShadow geometry={benchArmGeo} material={oakMat} />
        {[
          [-0.86, -0.32],
          [-0.86, 0.32],
          [0.86, -0.32],
          [0.86, 0.32],
        ].map(([px, pz], idx) => (
          <mesh key={idx} position={[px, 0.35, pz]} geometry={benchArmPostGeo} material={oakMat} />
        ))}
        <mesh position={[-0.86, 0.5, -0.36]} geometry={benchBackPostGeo} material={oakMat} />
        <mesh position={[0.86, 0.5, -0.36]} geometry={benchBackPostGeo} material={oakMat} />
        <mesh position={[0, 0.72, -0.36]} castShadow geometry={benchBackRailGeo} material={oakMat} />
        <instancedMesh
          ref={slatsRef}
          args={[benchSlatGeo, cedarMat, BENCH_SLAT_COUNT]}
          castShadow
          frustumCulled={false}
        />

        {/* Woven Seat Cushion */}
        <RoundedBox
          args={[1.64, 0.11, 0.66]}
          radius={0.03}
          smoothness={2}
          position={[0, 0.35, 0.02]}
          castShadow
          receiveShadow
          material={cushionMat}
        />

        {/* 3 Layered Cushions & Bolster */}
        <RoundedBox
          args={[0.36, 0.27, 0.12]}
          radius={0.035}
          smoothness={2}
          position={[-0.54, 0.51, -0.18]}
          rotation={[-0.22, 0.24, 0.06]}
          material={pillowPrimaryMat}
        />
        <RoundedBox
          args={[0.31, 0.24, 0.11]}
          radius={0.035}
          smoothness={2}
          position={[-0.22, 0.49, -0.21]}
          rotation={[-0.18, -0.12, -0.04]}
          material={pillowSecondaryMat}
        />
        <mesh position={[0.52, 0.46, -0.14]} rotation={[0, 0, Math.PI / 2]} geometry={bolsterGeo} material={creamLinenMat} />

        {/* Draped Knitted Throw Blanket over Right Edge */}
        <group position={[0.64, 0.415, 0.04]}>
          <mesh castShadow geometry={blanketFoldGeo} material={blanketMat} />
          <mesh position={[0.21, -0.15, 0]} castShadow geometry={blanketDrapeGeo} material={blanketMat} />
        </group>

        {/* Dev's Cassette Walkman & Over-Ear Headphones on Bench */}
        <group position={[0.14, 0.418, 0.14]} rotation={[0, -0.28, 0]}>
          <mesh geometry={walkmanGeo} material={walkmanBodyMat} />
          <mesh position={[0, 0.014, 0.01]} geometry={walkmanWinGeo} material={silverMat} />
        </group>
        <group position={[0.3, 0.422, 0.18]} rotation={[Math.PI / 2, 0.15, 0.45]}>
          <mesh geometry={hpBandGeo} material={headphonePadMat} />
          <mesh position={[-0.075, 0, 0]} rotation={[0, 0, Math.PI / 2]} geometry={hpCupGeo} material={headphonePadMat} />
          <mesh position={[0.075, 0, 0]} rotation={[0, 0, Math.PI / 2]} geometry={hpCupGeo} material={headphonePadMat} />
        </group>
      </group>

      {/* Floor Zabuton Cushion & Magazine Crate beside Bench */}
      <group position={[-1.18, 0.025, -0.92]}>
        <RoundedBox
          args={[0.48, 0.07, 0.48]}
          radius={0.025}
          smoothness={2}
          position={[0.14, 0.035, 0.64]}
          rotation={[0, 0.18, 0]}
          castShadow
          receiveShadow
          material={pillowSecondaryMat}
        />
        <group rotation={[0, 0.25, 0]}>
          <mesh position={[0, 0.009, 0]} receiveShadow geometry={crateBottomGeo} material={cedarMat} />
          <mesh position={[0, 0.1, -0.13]} geometry={crateSideGeo} material={cedarMat} />
          <mesh position={[0, 0.1, 0.13]} geometry={crateSideGeo} material={cedarMat} />
          <mesh position={[-0.15, 0.1, 0]} geometry={crateEndGeo} material={cedarMat} />
          <mesh position={[0.15, 0.1, 0]} geometry={crateEndGeo} material={cedarMat} />
          <mesh position={[-0.08, 0.13, 0]} rotation={[0, 0, 0.12]} geometry={magBookGeo} material={magRedMat} />
          <mesh position={[-0.03, 0.13, 0.01]} rotation={[0, 0.08, 0.05]} geometry={magBookGeo} material={magAmberMat} />
          <mesh position={[0.03, 0.13, -0.01]} rotation={[0, -0.05, -0.08]} geometry={magBookGeo} material={magBlueMat} />
        </group>
      </group>

      {/* Steaming Coffee Mug perched on Right Oak Handrail */}
      <group position={[2.9, 0.96, 0.42]}>
        <mesh geometry={railMugGeo} material={ceramicWhiteMat} />
        <mesh position={[0.035, 0, 0]} rotation={[0, 0, -Math.PI / 2]} geometry={railMugHandleGeo} material={ceramicWhiteMat} />
        <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={railMugCoffeeGeo} material={coffeeMat} />
      </group>
    </group>
  )
})

export const BalconyTeaTable = memo(function BalconyTeaTable({ isLit }) {
  const steamRefs = useRef([])
  const flameRef = useRef(null)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    for (let i = 0; i < STEAM_OFFSETS.length; i++) {
      const ref = steamRefs.current[i]
      if (!ref) continue
      const cycle = (t * 0.36 + STEAM_OFFSETS[i].phase) % 1
      ref.position.y = 0.39 + cycle * 0.23
      ref.position.x = STEAM_OFFSETS[i].x + Math.sin(t * 2.1 + i) * 0.014
      ref.scale.setScalar(0.62 + cycle * 0.85)
    }

    if (isLit && flameRef.current) {
      const flicker = 0.88 + Math.sin(t * 10.5) * 0.1 + Math.sin(t * 21.3) * 0.06
      flameRef.current.scale.set(0.95 + Math.sin(t * 7.8) * 0.07, flicker, 0.95)
      flameRef.current.rotation.z = Math.sin(t * 6.4) * 0.08
    }
  })

  return (
    <group position={[0.15, 0.025, 0.22]}>
      {/* Two-Tiered Low Teak Table */}
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow geometry={tableTopGeo} material={darkWalnutMat} />
      <mesh position={[0, 0.1, 0]} receiveShadow geometry={tableShelfGeo} material={cedarMat} />
      {[
        [-0.44, -0.26],
        [0.44, -0.26],
        [-0.44, 0.26],
        [0.44, 0.26],
      ].map(([lx, lz], idx) => (
        <mesh key={idx} position={[lx, 0.14, lz]} castShadow geometry={tableLegGeo} material={steelMat} />
      ))}

      {/* Wooden Chaban Tea Tray + Authentic Side-Handle Kyusu Set + Wagashi Plate */}
      <group position={[0.04, 0.305, 0.04]}>
        <mesh receiveShadow geometry={trayBaseGeo} material={oakMat} />
        <mesh position={[0, 0.008, -0.14]} geometry={trayRimHGeo} material={darkWalnutMat} />
        <mesh position={[0, 0.008, 0.14]} geometry={trayRimHGeo} material={darkWalnutMat} />
        <mesh position={[-0.19, 0.008, 0]} geometry={trayRimVGeo} material={darkWalnutMat} />
        <mesh position={[0.19, 0.008, 0]} geometry={trayRimVGeo} material={darkWalnutMat} />

        {/* Ceramic Kyusu Teapot */}
        <group position={[-0.08, 0.062, -0.03]}>
          <mesh castShadow geometry={kyusuBodyGeo} material={stonewareMat} />
          <mesh position={[0, 0.056, 0]} geometry={kyusuLidGeo} material={stonewareMat} />
          <mesh position={[0, 0.068, 0]} geometry={kyusuKnobGeo} material={oakMat} />
          <mesh position={[0.065, 0.015, 0]} rotation={[0, 0, -0.78]} geometry={kyusuSpoutGeo} material={stonewareMat} />
          <mesh position={[0, 0.012, -0.072]} rotation={[Math.PI / 2.2, 0, 0]} geometry={kyusuHandleGeo} material={oakMat} />
        </group>

        {/* 2 Yunomi Matcha Cups on Walnut Coasters */}
        {[
          [-0.08, 0.07],
          [0.05, 0.07],
        ].map(([cx, cz], idx) => (
          <group key={idx} position={[cx, 0.012, cz]}>
            <mesh geometry={coasterGeo} material={darkWalnutMat} />
            <mesh position={[0, 0.024, 0]} geometry={yunomiGeo} material={ceramicWhiteMat} />
            <mesh position={[0, 0.044, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={teaSurfaceGeo} material={matchaTeaMat} />
          </group>
        ))}

        {/* Small Wagashi Mochi Sweets Dish */}
        <group position={[0.11, 0.014, -0.05]}>
          <mesh receiveShadow geometry={mochiPlateGeo} material={ceramicWhiteMat} />
          <mesh position={[-0.016, 0.016, 0.01]} scale={[1.1, 0.72, 1.1]} geometry={mochiGeo} material={wagashiPinkMat} />
          <mesh position={[0.018, 0.016, -0.01]} scale={[1.05, 0.72, 1.05]} geometry={mochiGeo} material={wagashiGreenMat} />
        </group>
      </group>

      {/* Animated Tea Steam Wisps */}
      {STEAM_OFFSETS.map((st, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            steamRefs.current[idx] = el
          }}
          position={[st.x, 0.4, st.z]}
          geometry={steamGeo}
          material={steamMat}
        />
      ))}

      {/* Open Field Sketchbook, Bookmark & Brass Fountain Pen */}
      <group position={[-0.28, 0.305, 0.08]} rotation={[0, 0.28, 0]}>
        <mesh position={[-0.072, 0, 0]} rotation={[0, 0, 0.06]} geometry={sketchbookPageGeo} material={creamLinenMat} />
        <mesh position={[0.072, 0, 0]} rotation={[0, 0, -0.06]} geometry={sketchbookPageGeo} material={creamLinenMat} />
        <mesh position={[-0.072, 0.008, -0.02]} rotation={[0, 0, 0.06]} geometry={sketchbookInkGeo} material={stoneMat} />
        <mesh position={[0, 0, 0]} geometry={sketchbookSpineGeo} material={darkWalnutMat} />
        <mesh position={[0.06, 0.015, 0.02]} rotation={[Math.PI / 2, 0, -0.45]} geometry={penGeo} material={brassMat} />
        <mesh position={[0.02, 0.004, 0.08]} geometry={sketchbookSpineGeo} scale={[0.45, 0.3, 0.45]} material={ribbonMat} />
      </group>

      {/* Detailed Brass & Glass Hurricane Lantern with Live Candle Flame */}
      <group position={[0.34, 0.305, -0.1]}>
        <mesh position={[0, 0.012, 0]} castShadow geometry={lanternBaseGeo} material={darkBronzeMat} />
        <mesh position={[0, 0.088, 0]} geometry={lanternGlassGeo} material={clearGlassMat} />
        {[
          [-0.052, -0.052],
          [0.052, -0.052],
          [-0.052, 0.052],
          [0.052, 0.052],
        ].map(([rx, rz], idx) => (
          <mesh key={idx} position={[rx, 0.095, rz]} geometry={lanternRodGeo} material={brassMat} />
        ))}
        <mesh position={[0, 0.175, 0]} geometry={lanternDomeGeo} material={darkBronzeMat} />
        <mesh position={[0, 0.205, 0]} geometry={lanternRingGeo} material={brassMat} />

        {isLit && (
          <group ref={flameRef} position={[0, 0.068, 0]}>
            <mesh geometry={flameOuterGeo} material={flameOuterMat} />
            <mesh position={[0, -0.004, 0]} geometry={flameCoreGeo} material={flameCoreMat} />
            <mesh geometry={flameHaloGeo} material={flameHaloMat} />
          </group>
        )}
      </group>
    </group>
  )
})

export const BalconyTelescope = memo(function BalconyTelescope({ onClick }) {
  return (
    <InteractiveObject name="balcony_telescope" onClick={onClick} hoverLift={0.024}>
      <group position={[1.82, 0.025, 0.86]}>
        {/* Oak Tripod Legs Converging at Top Hub with Brass Clamps & Feet */}
        {[0.3, 0.3 + (Math.PI * 2) / 3, 0.3 + (Math.PI * 4) / 3].map((yaw, idx) => (
          <group key={idx} position={[0, TRIPOD_HUB_Y, 0]} rotation={[0, yaw, 0]}>
            <group rotation={[0, 0, TRIPOD_TILT]}>
              <mesh position={[0, -TRIPOD_LEG_LEN / 2, 0]} castShadow geometry={tripodLegGeo} material={oakMat} />
              <mesh position={[0, -TRIPOD_LEG_LEN * 0.52, 0]} geometry={tripodClampGeo} material={brassMat} />
              <mesh position={[0, -TRIPOD_LEG_LEN + 0.025, 0]} geometry={tripodBootGeo} material={brassMat} />
            </group>
          </group>
        ))}

        {/* Triangular Accessory Tray + Spare Eyepieces */}
        <mesh position={[0, 0.44, 0]} rotation={[0, 0.3 + Math.PI / 6, 0]} geometry={tripodTrayGeo} material={darkBronzeMat} />
        <mesh position={[0.04, 0.47, 0.02]} geometry={eyepieceGeo} material={brassMat} />
        <mesh position={[-0.04, 0.47, -0.02]} geometry={eyepieceGeo} material={steelMat} />

        {/* Alt-Azimuth Brass Mount Hub */}
        <mesh position={[0, TRIPOD_HUB_Y, 0]} geometry={tripodHubGeo} material={brassMat} />

        {/* Yaw-Aligned Yoke & Skyward-Pitched Optical Tube Assembly */}
        <group rotation={[0, -1.05, 0]}>
          <mesh position={[-0.048, TRIPOD_HUB_Y + 0.05, 0]} geometry={yokeArmGeo} material={darkBronzeMat} />
          <mesh position={[0.048, TRIPOD_HUB_Y + 0.05, 0]} geometry={yokeArmGeo} material={darkBronzeMat} />

          <group position={[0, TRIPOD_HUB_Y + 0.11, 0]} rotation={[0.42, 0, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow geometry={scopeBarrelGeo} material={creamLinenMat} />
            <mesh position={[0, 0, -0.32]} rotation={[Math.PI / 2, 0, 0]} geometry={scopeDewShieldGeo} material={brassMat} />
            <mesh position={[0, 0, -0.12]} rotation={[Math.PI / 2, 0, 0]} geometry={scopeRingGeo} material={brassMat} />
            <mesh position={[0, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]} geometry={scopeRingGeo} material={brassMat} />
            <mesh position={[0, 0, -0.412]} rotation={[0, Math.PI, 0]} geometry={scopeLensGeo} material={lensMat} />

            {/* Finder Scope */}
            <mesh position={[0.045, 0.062, 0.02]} rotation={[Math.PI / 2, 0, 0]} geometry={finderTubeGeo} material={brassMat} />

            {/* Focus Knobs & 90-deg Star Diagonal + Eyepiece */}
            <mesh position={[0, -0.032, 0.25]} rotation={[0, 0, Math.PI / 2]} geometry={focusKnobGeo} material={brassMat} />
            <mesh position={[0, 0.01, 0.3]} geometry={diagGeo} material={steelMat} />
            <mesh position={[0, 0.045, 0.31]} geometry={eyepieceGeo} material={brassMat} />
          </group>
        </group>
      </group>
    </InteractiveObject>
  )
})

export const BalconyGarden = memo(function BalconyGarden({ isLit, activePreset }) {
  const maplePebblesRef = useRef(null)
  const mapleLeavesRef = useRef(null)
  const trailingLeavesRef = useRef(null)
  const flowerBudsRef = useRef(null)
  const firefliesRef = useRef(null)
  const rainRef = useRef(null)

  useLayoutEffect(() => {
    const pebbles = maplePebblesRef.current
    if (pebbles) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.25
        _bpDummy.position.set(Math.cos(a) * 0.12, 0.34, Math.sin(a) * 0.12)
        _bpDummy.rotation.set(i * 0.5, i, 0)
        _bpDummy.scale.set(1.2, 0.65, 1)
        _bpDummy.updateMatrix()
        pebbles.setMatrixAt(i, _bpDummy.matrix)
        _bpColor.set(i % 2 === 0 ? '#e2e8f0' : '#cbd5e1')
        pebbles.setColorAt(i, _bpColor)
      }
      pebbles.instanceMatrix.needsUpdate = true
      if (pebbles.instanceColor) pebbles.instanceColor.needsUpdate = true
    }

    const maple = mapleLeavesRef.current
    if (maple) {
      for (let i = 0; i < MAPLE_LEAVES.length; i++) {
        const ml = MAPLE_LEAVES[i]
        _bpDummy.position.set(ml.x, ml.y, ml.z)
        _bpDummy.rotation.set(i * 0.4, i * 0.9, 0)
        _bpDummy.scale.setScalar(ml.scale)
        _bpDummy.updateMatrix()
        maple.setMatrixAt(i, _bpDummy.matrix)
        _bpColor.set(ml.color)
        maple.setColorAt(i, _bpColor)
      }
      maple.instanceMatrix.needsUpdate = true
      if (maple.instanceColor) maple.instanceColor.needsUpdate = true
    }

    const trailing = trailingLeavesRef.current
    if (trailing) {
      const tones = ['#15803d', '#22c55e', '#4ade80', '#16a34a']
      for (let i = 0; i < TRAILING_LEAF_COUNT; i++) {
        const onBack = i < 18
        if (onBack) {
          const droop = i >= 11 ? (i - 10) * 0.045 : 0
          _bpDummy.position.set(0.72 + (i % 11) * 0.088, 1.03 - droop, -1.94 + (droop > 0 ? 0.12 : (i % 2) * 0.04))
        } else {
          const j = i - 18
          const droop = j >= 11 ? (j - 10) * 0.045 : 0
          _bpDummy.position.set(2.74 - (droop > 0 ? 0.12 : (j % 2) * 0.04), 1.03 - droop, -0.84 + (j % 11) * 0.088)
        }
        _bpDummy.rotation.set(i * 0.35, i * 0.7, 0)
        _bpDummy.scale.setScalar(0.76 + (i % 3) * 0.22)
        _bpDummy.updateMatrix()
        trailing.setMatrixAt(i, _bpDummy.matrix)
        _bpColor.set(tones[i % tones.length])
        trailing.setColorAt(i, _bpColor)
      }
      trailing.instanceMatrix.needsUpdate = true
      if (trailing.instanceColor) trailing.instanceColor.needsUpdate = true
    }

    const buds = flowerBudsRef.current
    if (buds) {
      const budTones = ['#f472b6', '#fef08a', '#fb7185', '#c084fc']
      for (let i = 0; i < FLOWER_BUD_COUNT; i++) {
        if (i < 6) {
          _bpDummy.position.set(0.8 + i * 0.14, 1.09, -1.93 + (i % 2) * 0.04)
        } else {
          const j = i - 6
          _bpDummy.position.set(2.73 - (j % 2) * 0.04, 1.09, -0.78 + j * 0.14)
        }
        _bpDummy.rotation.set(0, 0, 0)
        _bpDummy.scale.setScalar(0.9)
        _bpDummy.updateMatrix()
        buds.setMatrixAt(i, _bpDummy.matrix)
        _bpColor.set(budTones[i % budTones.length])
        buds.setColorAt(i, _bpColor)
      }
      buds.instanceMatrix.needsUpdate = true
      if (buds.instanceColor) buds.instanceColor.needsUpdate = true
    }
  }, [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const ff = firefliesRef.current
    if (ff && isLit) {
      for (let i = 0; i < FIREFLY_COUNT; i++) {
        const px = -1.6 + ((i * 1.13) % 4.2) + Math.sin(t * 0.9 + i * 1.4) * 0.28
        const py = 0.75 + ((i * 0.47) % 1.45) + Math.cos(t * 1.2 + i) * 0.16
        const pz = -1.7 + ((i * 0.89) % 3.2) + Math.cos(t * 0.8 + i * 1.7) * 0.24
        const pulse = 0.55 + Math.sin(t * 3.8 + i * 2.1) * 0.45
        _bpDummy.position.set(px, py, pz)
        _bpDummy.rotation.set(0, 0, 0)
        _bpDummy.scale.setScalar(pulse)
        _bpDummy.updateMatrix()
        ff.setMatrixAt(i, _bpDummy.matrix)
      }
      ff.instanceMatrix.needsUpdate = true
    }

    const rain = rainRef.current
    if (rain && activePreset === 'rainy') {
      for (let i = 0; i < RAIN_COUNT; i++) {
        const rx = -2.1 + ((i * 1.37) % 4.9)
        const rz = -1.8 + ((i * 1.19) % 3.8)
        const fall = 2.8 - ((t * 4.8 + i * 0.41) % 2.8)
        _bpDummy.position.set(rx, fall, rz)
        _bpDummy.rotation.set(0, 0, 0.08)
        _bpDummy.scale.set(1, 1, 1)
        _bpDummy.updateMatrix()
        rain.setMatrixAt(i, _bpDummy.matrix)
      }
      rain.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group>
      {/* Sculpted Japanese Maple Tree & Carved Stone Toro Lantern */}
      <group position={[2.16, 0.025, -1.24]}>
        <mesh position={[0, 0.012, 0]} receiveShadow geometry={potSaucerGeo} material={terracottaMat} />
        <mesh position={[0, 0.17, 0]} castShadow receiveShadow geometry={potTallGeo} material={terracottaMat} />
        <mesh position={[0, 0.32, 0]} geometry={potCollarGeo} material={terracottaMat} />
        <mesh position={[0, 0.328, 0]} geometry={potSoilGeo} material={soilMat} />

        <instancedMesh
          ref={maplePebblesRef}
          args={[potPebbleGeo, whiteStoneMat, 6]}
          frustumCulled={false}
        />

        {/* Multi-Limb Curved Wooden Trunk + 24 Stylized Maple Leaf Clusters */}
        <mesh castShadow geometry={bonsaiTrunkMainGeo} material={darkWalnutMat} />
        <mesh geometry={bonsaiBranchLeftGeo} material={darkWalnutMat} />
        <mesh geometry={bonsaiBranchRightGeo} material={darkWalnutMat} />
        <instancedMesh
          ref={mapleLeavesRef}
          args={[canopyLeafGeo, foliageInstMat, MAPLE_LEAVES.length]}
          castShadow
          frustumCulled={false}
        />

        {/* Carved Hexagonal Stone Toro Lantern */}
        <group position={[-0.48, 0, -0.18]}>
          <mesh position={[0, 0.02, 0]} geometry={toroStepGeo} material={stoneMat} />
          <mesh position={[0, 0.11, 0]} castShadow geometry={toroShaftGeo} material={stoneMat} />
          <mesh position={[0, 0.185, 0]} geometry={toroStepGeo} scale={[0.85, 0.7, 0.85]} material={stoneMat} />
          {[
            [-0.055, -0.055],
            [0.055, -0.055],
            [-0.055, 0.055],
            [0.055, 0.055],
          ].map(([px, pz], idx) => (
            <mesh key={idx} position={[px, 0.235, pz]} geometry={toroChamberPostGeo} material={stoneMat} />
          ))}
          <mesh position={[0, 0.235, 0]} geometry={toroCoreGeo}>
            <meshStandardMaterial
              color="#fef3c7"
              emissive={isLit ? '#fbbf24' : '#000000'}
              emissiveIntensity={isLit ? 1.18 : 0.06}
              toneMapped={!isLit}
            />
          </mesh>
          <mesh position={[0, 0.315, 0]} geometry={toroRoofGeo} material={stoneMat} />
          <mesh position={[0, 0.365, 0]} geometry={toroFinialGeo} material={stoneMat} />
        </group>
      </group>

      {/* Slatted Cedar Rail Planter Boxes, Iron Hooks, Trailing Pothos & Buds */}
      <group>
        <mesh position={[1.14, 0.9, -1.94]} castShadow geometry={planterBoxGeo} material={cedarMat} />
        <mesh position={[1.14, 0.985, -1.94]} geometry={planterSoilGeo} material={soilMat} />
        <mesh position={[0.82, 0.95, -2.06]} geometry={planterHookGeo} material={steelMat} />
        <mesh position={[1.46, 0.95, -2.06]} geometry={planterHookGeo} material={steelMat} />

        <mesh position={[2.74, 0.9, -0.44]} rotation={[0, Math.PI / 2, 0]} castShadow geometry={planterBoxGeo} material={cedarMat} />
        <mesh position={[2.74, 0.985, -0.44]} rotation={[0, Math.PI / 2, 0]} geometry={planterSoilGeo} material={soilMat} />
        <mesh position={[2.86, 0.95, -0.76]} rotation={[0, Math.PI / 2, 0]} geometry={planterHookGeo} material={steelMat} />
        <mesh position={[2.86, 0.95, -0.12]} rotation={[0, Math.PI / 2, 0]} geometry={planterHookGeo} material={steelMat} />

        <instancedMesh
          ref={trailingLeavesRef}
          args={[ivyLeafGeo, foliageInstMat, TRAILING_LEAF_COUNT]}
          castShadow
          frustumCulled={false}
        />
        <instancedMesh
          ref={flowerBudsRef}
          args={[flowerBudGeo, budInstMat, FLOWER_BUD_COUNT]}
          frustumCulled={false}
        />
      </group>

      {/* Ceramic Umbrella Stand & Detailed Folded Umbrellas */}
      <group position={[-2.66, 0.025, 1.92]}>
        <mesh position={[0, 0.17, 0]} castShadow geometry={umbrellaStandGeo} material={umbrellaStandMat} />
        <mesh position={[0, 0.17, 0]} geometry={umbrellaStandInnerGeo} material={umbrellaStandInnerMat} />
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} geometry={umbrellaStandBaseGeo} material={darkBronzeMat} />
        <mesh position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={umbrellaStandRimGeo} material={ceramicWhiteMat} />

        {/* Primary Navy Folded Umbrella (ferrule anchored inside stand bottom) */}
        <group position={[-0.014, 0.02, -0.012]} rotation={[0.06, 0.25, -0.05]}>
          <mesh position={[0, 0.24, 0]} castShadow geometry={umbrellaCanopyGeo} material={umbrellaClothMat} />
          <mesh position={[0, 0.3, 0]} geometry={umbrellaStrapGeo} material={oakMat} />
          <mesh position={[0, 0.54, 0]} geometry={umbrellaShaftGeo} material={brassMat} />
          <mesh position={[0.024, 0.61, 0]} geometry={umbrellaHookGeo} material={oakMat} />
        </group>

        {/* Secondary Compact Cream Umbrella */}
        <group position={[0.022, 0.02, 0.018]} rotation={[-0.05, -0.4, 0.06]} scale={[0.9, 0.86, 0.9]}>
          <mesh position={[0, 0.24, 0]} geometry={umbrellaCanopyGeo} material={creamLinenMat} />
          <mesh position={[0, 0.3, 0]} geometry={umbrellaStrapGeo} material={cedarMat} />
          <mesh position={[0, 0.54, 0]} geometry={umbrellaShaftGeo} material={brassMat} />
          <mesh position={[0.024, 0.61, 0]} geometry={umbrellaHookGeo} material={darkWalnutMat} />
        </group>
      </group>

      {/* Night Fireflies */}
      {isLit && (
        <instancedMesh
          ref={firefliesRef}
          args={[fireflyGeo, fireflyMat, FIREFLY_COUNT]}
          frustumCulled={false}
        />
      )}

      {/* Rainy Weather Streaks */}
      {activePreset === 'rainy' && (
        <instancedMesh
          ref={rainRef}
          args={[rainDropGeo, rainStreakMat, RAIN_COUNT]}
          frustumCulled={false}
        />
      )}
    </group>
  )
})
