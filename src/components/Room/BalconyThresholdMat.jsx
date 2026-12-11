import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Html } from '@react-three/drei'
import { useTranslation } from 'react-i18next'
import * as THREE from 'three'
import InteractiveObject from './InteractiveObject'
import useStore from '../../store/useStore'
import playerState from '../../utils/playerState'
import { texturePool } from './pools/TexturePool'
import { isFullscreenOverlayOpen, isFloatingSheetOpen } from '../../utils/uiLayoutState'

const MAT_POS = [3.42, 0.004, 0.55]
const PROXIMITY_RADIUS_SQ = 1.32 // ~1.15m

// Module-level Flyweight Geometries & Materials
const matTopGeo = new THREE.PlaneGeometry(1.3, 0.72)
const matTrimGeo = new THREE.BoxGeometry(0.032, 0.015, 1.34)
const trackBaseGeo = new THREE.BoxGeometry(0.075, 0.012, 1.82)
const trackRailGeo = new THREE.BoxGeometry(0.011, 0.017, 1.76)
const glowStripGeo = new THREE.PlaneGeometry(1.66, 0.24)
const sandalSoleGeo = new THREE.BoxGeometry(0.088, 0.014, 0.21)
const sandalStrapGeo = new THREE.BoxGeometry(0.092, 0.022, 0.068)

const matBaseMat = new THREE.MeshStandardMaterial({ color: '#cbb79c', roughness: 0.94 })
const matTopMat = new THREE.MeshStandardMaterial({
  roughness: 0.9,
  metalness: 0.0,
})

let _thresholdTextureAttached = false
function ensureThresholdMatTexture() {
  if (_thresholdTextureAttached) return
  _thresholdTextureAttached = true
  const matOutTex = texturePool.getBalconyMatTexture('out')
  if (matOutTex) {
    matTopMat.map = matOutTex
    matTopMat.needsUpdate = true
  }
}
const matTrimMat = new THREE.MeshStandardMaterial({ color: '#8c4e3e', roughness: 0.88 })
const trackBaseMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.38, metalness: 0.78 })
const trackRailMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.28, metalness: 0.88 })
const glowStripMat = new THREE.MeshBasicMaterial({
  color: '#93c5fd',
  transparent: true,
  opacity: 0.2,
  depthWrite: false,
})
const sandalSoleMat = new THREE.MeshStandardMaterial({ color: '#2b2520', roughness: 0.85 })
const sandalStrapMat = new THREE.MeshStandardMaterial({ color: '#5c6b57', roughness: 0.88 })

const RUG_TRIM_COLORS = {
  terracotta: '#8c4e3e',
  matcha: '#4a6b53',
  indigo: '#475569',
}

const GLOW_COLORS = {
  morning: { color: '#fef3c7', opacity: 0.16 },
  sunset: { color: '#fb923c', opacity: 0.24 },
  rainy: { color: '#7dd3fc', opacity: 0.22 },
  night: { color: '#60a5fa', opacity: 0.26 },
  aurora: { color: '#a78bfa', opacity: 0.26 },
}

/**
 * BalconyThresholdMat - Tấm thảm ngưỡng cửa ban công & thanh ray cửa kính trượt
 * đặt tại mép tường bị khuất bên phải (x = +4) trong phòng chính.
 */
function BalconyThresholdMat() {
  useMemo(() => ensureThresholdMatTexture(), [])
  const { t } = useTranslation()
  const activeSpace = useStore((state) => state.activeSpace)
  const gameMode = useStore((state) => state.gameMode)
  const rugTheme = useStore((state) => state.rugTheme)
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const activePanel = useStore((state) => state.activePanel)
  const activeDialogue = useStore((state) => state.activeDialogue)
  const showJournal = useStore((state) => state.showJournal)
  const fullscreenOverlayOpen = useStore(isFullscreenOverlayOpen)
  const floatingSheetOpen = useStore(isFloatingSheetOpen)

  const [isPlayerNear, setIsPlayerNear] = useState(false)
  const nearRef = useRef(false)

  useEffect(() => {
    matTrimMat.color.set(RUG_TRIM_COLORS[rugTheme] || RUG_TRIM_COLORS.terracotta)
  }, [rugTheme])

  useEffect(() => {
    const preset = isNightMode ? 'night' : lightingPreset || 'morning'
    const cfg = GLOW_COLORS[preset] || GLOW_COLORS.morning
    glowStripMat.color.set(cfg.color)
    glowStripMat.opacity = cfg.opacity
  }, [isNightMode, lightingPreset])

  useFrame(() => {
    if (activeSpace !== 'room' || gameMode !== 'explore') {
      if (nearRef.current) {
        nearRef.current = false
        setIsPlayerNear(false)
      }
      return
    }
    const dx = playerState.position.x - MAT_POS[0]
    const dz = playerState.position.z - MAT_POS[2]
    const near = dx * dx + dz * dz <= PROXIMITY_RADIUS_SQ
    if (near !== nearRef.current) {
      nearRef.current = near
      setIsPlayerNear(near)
    }
  })

  const showPrompt =
    activeSpace === 'room' &&
    gameMode === 'explore' &&
    isPlayerNear &&
    activePanel === null &&
    activeDialogue === null &&
    !showJournal &&
    !fullscreenOverlayOpen &&
    !floatingSheetOpen

  // Allow pressing E / Enter while standing on or near the Balcony Threshold Mat
  useEffect(() => {
    if (!showPrompt) return
    const handleKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.code !== 'KeyE' && e.code !== 'Enter') return
      const activeEl = document.activeElement
      const tag = activeEl?.tagName
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        tag === 'BUTTON' ||
        tag === 'A' ||
        activeEl?.getAttribute?.('role') === 'button' ||
        activeEl?.isContentEditable
      ) {
        return
      }
      e.preventDefault()
      e.stopImmediatePropagation()
      useStore.getState().transitionToSpace('balcony')
    }
    window.addEventListener('keydown', handleKey, true)
    return () => window.removeEventListener('keydown', handleKey, true)
  }, [showPrompt])

  const handleEnterBalcony = () => {
    useStore.getState().transitionToSpace('balcony')
  }

  return (
    <group>
      {/* Interactive Woven Balcony Threshold Mat */}
      <group position={MAT_POS}>
        <InteractiveObject name="balcony_mat" onClick={handleEnterBalcony} hoverLift={0.014}>
          <RoundedBox
            args={[0.78, 0.014, 1.38]}
            radius={0.006}
            smoothness={2}
            position={[0, 0.007, 0]}
            receiveShadow
            castShadow
            material={matBaseMat}
          />
          <group position={[0, 0.0148, 0]} rotation={[0, Math.PI / 2, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow geometry={matTopGeo} material={matTopMat} />
          </group>
          {/* Decorative woven side trims */}
          <mesh position={[-0.36, 0.008, 0]} geometry={matTrimGeo} material={matTrimMat} />
          <mesh position={[0.36, 0.008, 0]} geometry={matTrimGeo} material={matTrimMat} />
        </InteractiveObject>
      </group>

      {/* Recessed Sliding Glass Patio Door Track along Right Cutaway Edge (x = +3.94) */}
      <group position={[3.94, 0.006, 0.55]}>
        <mesh receiveShadow geometry={trackBaseGeo} material={trackBaseMat} />
        <mesh position={[-0.016, 0.004, 0]} geometry={trackRailGeo} material={trackRailMat} />
        <mesh position={[0.016, 0.004, 0]} geometry={trackRailGeo} material={trackRailMat} />
      </group>

      {/* Soft Outside Moonlight/Sunlight Spill across the Door Threshold */}
      <group position={[3.80, 0.003, 0.55]} rotation={[0, Math.PI / 2, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} geometry={glowStripGeo} material={glowStripMat} />
      </group>

      {/* Outdoor Balcony Sandals Parked Neatly Beside the Threshold */}
      <group position={[3.52, 0.007, 1.44]}>
        {[
          { z: -0.058, rot: -0.18 },
          { z: 0.058, rot: -0.08 },
        ].map((item, idx) => (
          <group key={idx} position={[0, 0, item.z]} rotation={[0, Math.PI / 2 + item.rot, 0]}>
            <mesh position={[0, 0.007, 0]} castShadow geometry={sandalSoleGeo} material={sandalSoleMat} />
            <mesh position={[0, 0.018, -0.022]} castShadow geometry={sandalStrapGeo} material={sandalStrapMat} />
          </group>
        ))}
      </group>

      {/* Diegetic Explore-Mode Proximity Prompt */}
      {showPrompt && (
        <group position={[MAT_POS[0], 0.45, MAT_POS[2]]}>
          <Html center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                handleEnterBalcony()
              }}
              style={{
                pointerEvents: 'auto',
                fontFamily: "'Be Vietnam Pro', system-ui, -apple-system, sans-serif",
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 11px',
                borderRadius: '999px',
                border: '1px solid rgba(56, 189, 248, 0.72)',
                background: 'rgba(15, 23, 42, 0.94)',
                color: '#f8fafc',
                fontSize: '11px',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
                boxShadow: '0 6px 20px rgba(0,0,0,0.38)',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: '18px',
                  height: '18px',
                  padding: '0 4px',
                  borderRadius: '5px',
                  background: '#38bdf8',
                  color: '#0f172a',
                  fontSize: '10px',
                  fontWeight: 800,
                }}
              >
                E
              </span>
              <span>🌙</span>
              <span>{t('game.balcony.enter_prompt')}</span>
            </button>
          </Html>
        </group>
      )}
    </group>
  )
}

export default memo(BalconyThresholdMat)
