import * as THREE from 'three'
import { texturePool } from './pools/TexturePool'

export const _bpDummy = new THREE.Object3D()
export const _bpColor = new THREE.Color()


export const LOUNGE_ACCENTS = {
  terracotta: { primary: '#a8553f', secondary: '#556b58', blanket: '#c26d53' },
  matcha: { primary: '#4a6b53', secondary: '#8ea885', blanket: '#6f8c69' },
  indigo: { primary: '#3b4f6e', secondary: '#6366f1', blanket: '#52678a' },
}

// ── Shared Palette Materials ──
export const oakMat = new THREE.MeshStandardMaterial({
  color: '#a8784d',
  roughness: 0.58,
})
export const darkWalnutMat = new THREE.MeshStandardMaterial({ color: '#332014', roughness: 0.65 })
export const cedarMat = new THREE.MeshStandardMaterial({ color: '#8f5d38', roughness: 0.68 })
export const steelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.82 })
export const darkBronzeMat = new THREE.MeshStandardMaterial({ color: '#29221d', roughness: 0.42, metalness: 0.72 })
export const brassMat = new THREE.MeshStandardMaterial({ color: '#eab308', metalness: 0.68, roughness: 0.24 })
export const copperMat = new THREE.MeshStandardMaterial({ color: '#b86b4b', metalness: 0.65, roughness: 0.34 })
export const rubberMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.92 })

export const cushionMat = new THREE.MeshStandardMaterial({
  color: '#efe8dd',
  bumpScale: 0.01,
  roughness: 0.94,
})
export const pillowPrimaryMat = new THREE.MeshStandardMaterial({ color: '#a8553f', roughness: 0.9 })
export const pillowSecondaryMat = new THREE.MeshStandardMaterial({ color: '#556b58', roughness: 0.9 })
export const blanketMat = new THREE.MeshStandardMaterial({
  color: '#c26d53',
  roughness: 0.96,
})

let _balconyPropsTexturesAttached = false
export function ensureBalconyPropsTextures() {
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
export const creamLinenMat = new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.88 })

export const ceramicWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.32 })
export const stonewareMat = new THREE.MeshStandardMaterial({ color: '#d6ccc2', roughness: 0.55 })
export const terracottaMat = new THREE.MeshStandardMaterial({ color: '#b45a40', roughness: 0.78 })
export const sagePotMat = new THREE.MeshStandardMaterial({ color: '#6b8e78', roughness: 0.42 })
export const soilMat = new THREE.MeshStandardMaterial({ color: '#2d2118', roughness: 0.95 })
export const stoneMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.82 })
export const whiteStoneMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82 })

export const matchaTeaMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.16, metalness: 0.1 })
export const coffeeMat = new THREE.MeshStandardMaterial({ color: '#3e2723', roughness: 0.18 })
export const wagashiPinkMat = new THREE.MeshStandardMaterial({ color: '#f9a8d4', roughness: 0.62 })
export const wagashiGreenMat = new THREE.MeshStandardMaterial({ color: '#86efac', roughness: 0.62 })

export const clearGlassMat = new THREE.MeshStandardMaterial({
  color: '#e0f2fe',
  transparent: true,
  opacity: 0.28,
  roughness: 0.08,
  metalness: 0.15,
  depthWrite: false,
})
export const aquaGlassMat = new THREE.MeshStandardMaterial({
  color: '#67e8f9',
  transparent: true,
  opacity: 0.62,
  roughness: 0.1,
  metalness: 0.12,
  side: THREE.DoubleSide,
})
export const lensMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', metalness: 0.48, roughness: 0.1 })

export const acShellMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.44 })
export const acCapMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.5 })
export const acShroudMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.75 })
export const badgeBlueMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' })

export const walkmanBodyMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', metalness: 0.35, roughness: 0.4 })
export const silverMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.75, roughness: 0.28 })
export const headphonePadMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.82 })
export const magRedMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.65 })
export const magAmberMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.65 })
export const magBlueMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.65 })

export const tanzakuPaperMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.72, side: THREE.DoubleSide })
export const tanzakuAccentMat = new THREE.MeshBasicMaterial({ color: '#ef4444' })
export const ribbonMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.7 })

export const foliageInstMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78 })
export const budInstMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })
export const umbrellaStandMat = new THREE.MeshStandardMaterial({ color: '#5a7d67', roughness: 0.42, side: THREE.DoubleSide })
export const umbrellaStandInnerMat = new THREE.MeshStandardMaterial({ color: '#1b2620', roughness: 0.92, side: THREE.BackSide })
export const umbrellaClothMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.74 })
export const fireflyMat = new THREE.MeshBasicMaterial({ color: '#fde047', toneMapped: false })
export const rainStreakMat = new THREE.MeshBasicMaterial({
  color: '#bae6fd',
  transparent: true,
  opacity: 0.42,
  depthWrite: false,
})
export const steamMat = new THREE.MeshBasicMaterial({
  color: '#f8fafc',
  transparent: true,
  opacity: 0.36,
  depthWrite: false,
})
export const flameOuterMat = new THREE.MeshBasicMaterial({
  color: '#fb923c',
  transparent: true,
  opacity: 0.92,
  toneMapped: false,
})
export const flameCoreMat = new THREE.MeshBasicMaterial({ color: '#fffbeb', toneMapped: false })
export const flameHaloMat = new THREE.MeshBasicMaterial({
  color: '#fde68a',
  transparent: true,
  opacity: 0.24,
  depthWrite: false,
})

// ── Shared Curve Tube Geometries (Created Once) ──
export const acPipeCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.18, 0.14, -0.34),
  new THREE.Vector3(-0.24, 0.08, -0.44),
  new THREE.Vector3(-0.3, -0.04, -0.48),
  new THREE.Vector3(-0.34, 0.24, -0.52),
])
export const acPipeGeo = new THREE.TubeGeometry(acPipeCurve, 14, 0.014, 7, false)

export const acDrainCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.18, -0.18, -0.32),
  new THREE.Vector3(-0.25, -0.26, -0.36),
  new THREE.Vector3(-0.28, -0.33, -0.28),
])
export const acDrainGeo = new THREE.TubeGeometry(acDrainCurve, 10, 0.008, 6, false)

export const bonsaiTrunkMainCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0.32, 0),
  new THREE.Vector3(-0.04, 0.56, 0.03),
  new THREE.Vector3(-0.08, 0.84, 0.05),
])
export const bonsaiTrunkMainGeo = new THREE.TubeGeometry(bonsaiTrunkMainCurve, 12, 0.036, 7, false)

export const bonsaiBranchLeftCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.04, 0.56, 0.03),
  new THREE.Vector3(-0.18, 0.72, -0.05),
  new THREE.Vector3(-0.26, 0.86, -0.08),
])
export const bonsaiBranchLeftGeo = new THREE.TubeGeometry(bonsaiBranchLeftCurve, 10, 0.02, 6, false)

export const bonsaiBranchRightCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.02, 0.64, 0.02),
  new THREE.Vector3(0.14, 0.79, 0.08),
  new THREE.Vector3(0.22, 0.94, 0.04),
])
export const bonsaiBranchRightGeo = new THREE.TubeGeometry(bonsaiBranchRightCurve, 10, 0.018, 6, false)

// ── Shared Static Primitives ──
export const acBodyGeo = new THREE.BoxGeometry(0.42, 0.52, 0.72)
export const acTopCapGeo = new THREE.BoxGeometry(0.44, 0.035, 0.74)
export const acShroudGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.03, 18)
export const acGrilleRingGeo = new THREE.RingGeometry(0.155, 0.185, 20)
export const acLouverGeo = new THREE.BoxGeometry(0.012, 0.01, 0.34)
export const acBladeGeo = new THREE.BoxGeometry(0.012, 0.25, 0.042)
export const acHubGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10)
export const acBracketGeo = new THREE.BoxGeometry(0.4, 0.035, 0.05)
export const acFootGeo = new THREE.BoxGeometry(0.06, 0.025, 0.06)
export const acSideVentGeo = new THREE.BoxGeometry(0.24, 0.016, 0.01)
export const acBadgeGeo = new THREE.BoxGeometry(0.01, 0.04, 0.07)
export const acFlangeGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10)

export const shelfPlankGeo = new THREE.BoxGeometry(0.24, 0.028, 0.78)
export const shelfBracketGeo = new THREE.BoxGeometry(0.18, 0.08, 0.025)
export const waterCanBodyGeo = new THREE.CylinderGeometry(0.048, 0.062, 0.125, 14)
export const waterCanSpoutGeo = new THREE.CylinderGeometry(0.008, 0.015, 0.14, 8)
export const waterCanRoseGeo = new THREE.ConeGeometry(0.022, 0.026, 10)
export const waterCanHandleGeo = new THREE.TorusGeometry(0.045, 0.007, 6, 14, Math.PI * 1.15)
export const miniPotGeo = new THREE.CylinderGeometry(0.048, 0.036, 0.078, 12)
export const miniPotRimGeo = new THREE.CylinderGeometry(0.053, 0.051, 0.016, 12)
export const miniSoilGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.008, 10)
export const succulentPetalGeo = new THREE.ConeGeometry(0.022, 0.042, 5)
export const rosemarySprigGeo = new THREE.CylinderGeometry(0.004, 0.006, 0.075, 5)

export const chimeCordGeo = new THREE.CylinderGeometry(0.0025, 0.0025, 0.11, 6)
export const chimeInnerCordGeo = new THREE.CylinderGeometry(0.002, 0.002, 0.16, 6)
export const chimeBellGeo = new THREE.SphereGeometry(0.048, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68)
export const chimeClapperGeo = new THREE.SphereGeometry(0.012, 8, 8)
export const chimeTanzakuGeo = new THREE.BoxGeometry(0.036, 0.13, 0.003)
export const chimeTanzakuStripeGeo = new THREE.BoxGeometry(0.038, 0.012, 0.004)

export const benchFrameGeo = new THREE.BoxGeometry(1.78, 0.048, 0.76)
export const benchLegGeo = new THREE.CylinderGeometry(0.024, 0.018, 0.27, 8)
export const benchFerruleGeo = new THREE.CylinderGeometry(0.02, 0.018, 0.04, 8)
export const benchArmGeo = new THREE.BoxGeometry(0.07, 0.04, 0.72)
export const benchArmPostGeo = new THREE.BoxGeometry(0.05, 0.22, 0.05)
export const benchBackRailGeo = new THREE.BoxGeometry(1.78, 0.045, 0.045)
export const benchBackPostGeo = new THREE.BoxGeometry(0.045, 0.42, 0.045)
export const benchSlatGeo = new THREE.BoxGeometry(0.07, 0.34, 0.022)
export const bolsterGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.32, 12)
export const blanketFoldGeo = new THREE.BoxGeometry(0.42, 0.035, 0.56)
export const blanketDrapeGeo = new THREE.BoxGeometry(0.045, 0.32, 0.56)
export const crateSideGeo = new THREE.BoxGeometry(0.32, 0.2, 0.02)
export const crateEndGeo = new THREE.BoxGeometry(0.02, 0.2, 0.28)
export const crateBottomGeo = new THREE.BoxGeometry(0.32, 0.018, 0.28)
export const magBookGeo = new THREE.BoxGeometry(0.032, 0.24, 0.2)

export const walkmanGeo = new THREE.BoxGeometry(0.095, 0.026, 0.125)
export const walkmanWinGeo = new THREE.BoxGeometry(0.052, 0.004, 0.058)
export const hpBandGeo = new THREE.TorusGeometry(0.075, 0.009, 6, 16, Math.PI)
export const hpCupGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.024, 12)

export const railMugGeo = new THREE.CylinderGeometry(0.036, 0.032, 0.076, 12)
export const railMugHandleGeo = new THREE.TorusGeometry(0.02, 0.005, 6, 10, Math.PI)
export const railMugCoffeeGeo = new THREE.CircleGeometry(0.032, 12)

export const tableTopGeo = new THREE.BoxGeometry(1.04, 0.038, 0.66)
export const tableShelfGeo = new THREE.BoxGeometry(0.86, 0.02, 0.48)
export const tableLegGeo = new THREE.BoxGeometry(0.044, 0.28, 0.044)
export const coasterGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.008, 12)
export const trayBaseGeo = new THREE.BoxGeometry(0.38, 0.014, 0.28)
export const trayRimHGeo = new THREE.BoxGeometry(0.4, 0.026, 0.014)
export const trayRimVGeo = new THREE.BoxGeometry(0.014, 0.026, 0.28)
export const kyusuBodyGeo = new THREE.SphereGeometry(0.062, 14, 12)
export const kyusuLidGeo = new THREE.CylinderGeometry(0.034, 0.036, 0.014, 12)
export const kyusuKnobGeo = new THREE.SphereGeometry(0.01, 8, 8)
export const kyusuSpoutGeo = new THREE.CylinderGeometry(0.009, 0.015, 0.058, 8)
export const kyusuHandleGeo = new THREE.CylinderGeometry(0.01, 0.013, 0.075, 8)
export const yunomiGeo = new THREE.CylinderGeometry(0.028, 0.022, 0.044, 12)
export const teaSurfaceGeo = new THREE.CircleGeometry(0.025, 12)
export const mochiPlateGeo = new THREE.CylinderGeometry(0.055, 0.044, 0.01, 12)
export const mochiGeo = new THREE.SphereGeometry(0.019, 10, 8)
export const steamGeo = new THREE.SphereGeometry(0.022, 8, 8)

export const sketchbookPageGeo = new THREE.BoxGeometry(0.14, 0.012, 0.2)
export const sketchbookInkGeo = new THREE.BoxGeometry(0.095, 0.003, 0.085)
export const sketchbookSpineGeo = new THREE.BoxGeometry(0.016, 0.016, 0.204)
export const penGeo = new THREE.CylinderGeometry(0.005, 0.004, 0.14, 8)

export const lanternBaseGeo = new THREE.CylinderGeometry(0.064, 0.072, 0.024, 12)
export const lanternGlassGeo = new THREE.CylinderGeometry(0.05, 0.052, 0.125, 12)
export const lanternRodGeo = new THREE.CylinderGeometry(0.0035, 0.0035, 0.145, 6)
export const lanternDomeGeo = new THREE.ConeGeometry(0.06, 0.042, 12)
export const lanternRingGeo = new THREE.TorusGeometry(0.022, 0.004, 6, 12)
export const flameOuterGeo = new THREE.ConeGeometry(0.011, 0.03, 8)
export const flameCoreGeo = new THREE.ConeGeometry(0.0055, 0.018, 8)
export const flameHaloGeo = new THREE.SphereGeometry(0.032, 10, 10)

export const TRIPOD_HUB_Y = 0.92
export const TRIPOD_SPREAD_R = 0.28
export const TRIPOD_LEG_LEN = Math.hypot(TRIPOD_HUB_Y, TRIPOD_SPREAD_R)
export const TRIPOD_TILT = Math.atan2(TRIPOD_SPREAD_R, TRIPOD_HUB_Y)

export const tripodLegGeo = new THREE.CylinderGeometry(0.018, 0.012, TRIPOD_LEG_LEN, 8)
export const tripodBootGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.05, 8)
export const tripodClampGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.04, 8)
export const tripodTrayGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.014, 3)
export const tripodHubGeo = new THREE.CylinderGeometry(0.055, 0.062, 0.055, 12)
export const yokeArmGeo = new THREE.BoxGeometry(0.026, 0.12, 0.04)
export const scopeBarrelGeo = new THREE.CylinderGeometry(0.046, 0.036, 0.56, 16)
export const scopeDewShieldGeo = new THREE.CylinderGeometry(0.056, 0.05, 0.18, 16)
export const scopeRingGeo = new THREE.CylinderGeometry(0.054, 0.054, 0.028, 16)
export const scopeLensGeo = new THREE.CircleGeometry(0.05, 16)
export const finderTubeGeo = new THREE.CylinderGeometry(0.016, 0.013, 0.22, 10)
export const diagGeo = new THREE.BoxGeometry(0.03, 0.045, 0.03)
export const eyepieceGeo = new THREE.CylinderGeometry(0.014, 0.012, 0.048, 10)
export const focusKnobGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.075, 10)

export const potTallGeo = new THREE.CylinderGeometry(0.22, 0.16, 0.32, 14)
export const potCollarGeo = new THREE.CylinderGeometry(0.235, 0.225, 0.048, 14)
export const potSaucerGeo = new THREE.CylinderGeometry(0.2, 0.18, 0.025, 14)
export const potSoilGeo = new THREE.CylinderGeometry(0.195, 0.195, 0.02, 12)
export const potPebbleGeo = new THREE.DodecahedronGeometry(0.026, 0)
export const canopyLeafGeo = new THREE.DodecahedronGeometry(0.125, 0)

export const toroStepGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.04, 6)
export const toroShaftGeo = new THREE.CylinderGeometry(0.052, 0.068, 0.16, 6)
export const toroChamberPostGeo = new THREE.BoxGeometry(0.016, 0.09, 0.016)
export const toroCoreGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.08, 6)
export const toroRoofGeo = new THREE.ConeGeometry(0.17, 0.09, 6)
export const toroFinialGeo = new THREE.SphereGeometry(0.026, 8, 8)

export const planterBoxGeo = new THREE.BoxGeometry(1.02, 0.19, 0.24)
export const planterSoilGeo = new THREE.BoxGeometry(0.94, 0.04, 0.18)
export const planterHookGeo = new THREE.BoxGeometry(0.03, 0.1, 0.09)
export const ivyLeafGeo = new THREE.DodecahedronGeometry(0.058, 0)
export const flowerBudGeo = new THREE.SphereGeometry(0.025, 8, 8)

export const umbrellaStandGeo = new THREE.CylinderGeometry(0.095, 0.08, 0.34, 12, 1, true)
export const umbrellaStandInnerGeo = new THREE.CylinderGeometry(0.088, 0.075, 0.32, 12, 1, true)
export const umbrellaStandBaseGeo = new THREE.CircleGeometry(0.078, 12)
export const umbrellaStandRimGeo = new THREE.TorusGeometry(0.095, 0.01, 6, 14)
export const umbrellaCanopyGeo = new THREE.CylinderGeometry(0.034, 0.014, 0.48, 10)
export const umbrellaStrapGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.024, 10)
export const umbrellaShaftGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6)
export const umbrellaHookGeo = new THREE.TorusGeometry(0.024, 0.009, 6, 10, Math.PI)

export const fireflyGeo = new THREE.SphereGeometry(0.018, 6, 6)
export const rainDropGeo = new THREE.BoxGeometry(0.007, 0.16, 0.007)

export const MAPLE_LEAVES = Array.from({ length: 24 }, (_, i) => {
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
