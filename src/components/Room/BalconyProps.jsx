import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import InteractiveObject from './InteractiveObject'
import useStore from '../../store/useStore'
import { emitSound } from '../../utils/eventBus'
import {
  _bpDummy,
  _bpColor,
  LOUNGE_ACCENTS,
  oakMat,
  darkWalnutMat,
  cedarMat,
  steelMat,
  darkBronzeMat,
  brassMat,
  copperMat,
  rubberMat,
  cushionMat,
  pillowPrimaryMat,
  pillowSecondaryMat,
  blanketMat,
  ensureBalconyPropsTextures,
  creamLinenMat,
  ceramicWhiteMat,
  stonewareMat,
  terracottaMat,
  sagePotMat,
  soilMat,
  stoneMat,
  whiteStoneMat,
  matchaTeaMat,
  coffeeMat,
  wagashiPinkMat,
  wagashiGreenMat,
  clearGlassMat,
  aquaGlassMat,
  lensMat,
  acShellMat,
  acCapMat,
  acShroudMat,
  badgeBlueMat,
  walkmanBodyMat,
  silverMat,
  headphonePadMat,
  magRedMat,
  magAmberMat,
  magBlueMat,
  tanzakuPaperMat,
  tanzakuAccentMat,
  ribbonMat,
  foliageInstMat,
  budInstMat,
  umbrellaStandMat,
  umbrellaStandInnerMat,
  umbrellaClothMat,
  fireflyMat,
  rainStreakMat,
  steamMat,
  flameOuterMat,
  flameCoreMat,
  flameHaloMat,
  acPipeGeo,
  acDrainGeo,
  bonsaiTrunkMainGeo,
  bonsaiBranchLeftGeo,
  bonsaiBranchRightGeo,
  acBodyGeo,
  acTopCapGeo,
  acShroudGeo,
  acGrilleRingGeo,
  acLouverGeo,
  acBladeGeo,
  acHubGeo,
  acBracketGeo,
  acFootGeo,
  acSideVentGeo,
  acBadgeGeo,
  acFlangeGeo,
  shelfPlankGeo,
  shelfBracketGeo,
  waterCanBodyGeo,
  waterCanSpoutGeo,
  waterCanRoseGeo,
  waterCanHandleGeo,
  miniPotGeo,
  miniPotRimGeo,
  miniSoilGeo,
  succulentPetalGeo,
  rosemarySprigGeo,
  chimeCordGeo,
  chimeInnerCordGeo,
  chimeBellGeo,
  chimeClapperGeo,
  chimeTanzakuGeo,
  chimeTanzakuStripeGeo,
  benchFrameGeo,
  benchLegGeo,
  benchFerruleGeo,
  benchArmGeo,
  benchArmPostGeo,
  benchBackRailGeo,
  benchBackPostGeo,
  benchSlatGeo,
  bolsterGeo,
  blanketFoldGeo,
  blanketDrapeGeo,
  crateSideGeo,
  crateEndGeo,
  crateBottomGeo,
  magBookGeo,
  walkmanGeo,
  walkmanWinGeo,
  hpBandGeo,
  hpCupGeo,
  railMugGeo,
  railMugHandleGeo,
  railMugCoffeeGeo,
  tableTopGeo,
  tableShelfGeo,
  tableLegGeo,
  coasterGeo,
  trayBaseGeo,
  trayRimHGeo,
  trayRimVGeo,
  kyusuBodyGeo,
  kyusuLidGeo,
  kyusuKnobGeo,
  kyusuSpoutGeo,
  kyusuHandleGeo,
  yunomiGeo,
  teaSurfaceGeo,
  mochiPlateGeo,
  mochiGeo,
  steamGeo,
  sketchbookPageGeo,
  sketchbookInkGeo,
  sketchbookSpineGeo,
  penGeo,
  lanternBaseGeo,
  lanternGlassGeo,
  lanternRodGeo,
  lanternDomeGeo,
  lanternRingGeo,
  flameOuterGeo,
  flameCoreGeo,
  flameHaloGeo,
  TRIPOD_HUB_Y,
  TRIPOD_LEG_LEN,
  TRIPOD_TILT,
  tripodLegGeo,
  tripodBootGeo,
  tripodClampGeo,
  tripodTrayGeo,
  tripodHubGeo,
  yokeArmGeo,
  scopeBarrelGeo,
  scopeDewShieldGeo,
  scopeRingGeo,
  scopeLensGeo,
  finderTubeGeo,
  diagGeo,
  eyepieceGeo,
  focusKnobGeo,
  potTallGeo,
  potCollarGeo,
  potSaucerGeo,
  potSoilGeo,
  potPebbleGeo,
  canopyLeafGeo,
  toroStepGeo,
  toroShaftGeo,
  toroChamberPostGeo,
  toroCoreGeo,
  toroRoofGeo,
  toroFinialGeo,
  planterBoxGeo,
  planterSoilGeo,
  planterHookGeo,
  ivyLeafGeo,
  flowerBudGeo,
  umbrellaStandGeo,
  umbrellaStandInnerGeo,
  umbrellaStandBaseGeo,
  umbrellaStandRimGeo,
  umbrellaCanopyGeo,
  umbrellaStrapGeo,
  umbrellaShaftGeo,
  umbrellaHookGeo,
  fireflyGeo,
  rainDropGeo,
  MAPLE_LEAVES,
} from './balconyAssets'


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
