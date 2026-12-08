import { useEffect, useRef, memo } from 'react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import playerState from '../../utils/playerState'
import { ROOM_OBSTACLES } from '../Room/PixelPerson/roomNavGrid'
import { ROOM_LANDMARKS, HIDDEN_COLLECTIBLES } from '../../data/explorationData'
import { emitGameWalkTo, emitSound } from '../../utils/eventBus'
import './RoomMinimap.css'

const SIZE = 152
const ROOM_HALF = 4.0

function worldToCanvas(x, z) {
  return [
    ((x + ROOM_HALF) / (ROOM_HALF * 2)) * SIZE,
    ((z + ROOM_HALF) / (ROOM_HALF * 2)) * SIZE,
  ]
}

function canvasToWorld(cx, cy) {
  return [
    (cx / SIZE) * (ROOM_HALF * 2) - ROOM_HALF,
    (cy / SIZE) * (ROOM_HALF * 2) - ROOM_HALF,
  ]
}

function RoomMinimap() {
  const { t } = useTranslation()
  const canvasRef = useRef(null)

  const hasEnteredRoom = useStore((state) => state.hasEnteredRoom)
  const showWelcome = useStore((state) => state.showWelcome)
  const showMinimap = useStore((state) => state.showMinimap)
  const activePanel = useStore((state) => state.activePanel)
  const showPhotoMode = useStore((state) => state.showPhotoMode)
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)

  const visible =
    hasEnteredRoom &&
    !showWelcome &&
    showMinimap &&
    activePanel === null &&
    !showPhotoMode

  useEffect(() => {
    if (!visible) return
    let rafId = 0
    let lastDrawTime = 0
    let lastStateKey = ''

    const renderMap = (nowMs) => {
      rafId = requestAnimationFrame(renderMap)
      if (nowMs - lastDrawTime < 66) return

      const canvas = canvasRef.current
      if (!canvas) return
      const state = useStore.getState()
      const discovered = state.discoveredIds
      const collected = state.collectedIds
      const dark = state.isNightMode || state.lightingPreset === 'night' || state.lightingPreset === 'rainy'
      const nowSec = performance.now() / 1000
      const radarElapsed = nowSec - playerState.radarPulseTime
      const radarActive = radarElapsed >= 0 && radarElapsed < 3.5

      const pxRound = Math.round(playerState.position.x * 100)
      const pzRound = Math.round(playerState.position.z * 100)
      const rotRound = Math.round(playerState.rotationY * 50)
      const stateKey = `${pxRound}_${pzRound}_${rotRound}_${playerState.clickPath.length}_${discovered.length}_${collected.length}_${dark ? 1 : 0}`
      if (!radarActive && stateKey === lastStateKey) return

      lastDrawTime = nowMs
      lastStateKey = stateKey
      const ctx = canvas.getContext('2d')

      // 1. Floor background
      ctx.fillStyle = dark ? '#1e293b' : '#e7dac6'
      ctx.fillRect(0, 0, SIZE, SIZE)

      // Walls (Top=Back Z=-4, Left=X=-4)
      ctx.fillStyle = dark ? '#475569' : '#9a7b5c'
      ctx.fillRect(0, 0, SIZE, 4)
      ctx.fillRect(0, 0, 4, SIZE)

      // 2. Center Rug
      const [rx1, rz1] = worldToCanvas(-1.6, -1.0)
      const [rx2, rz2] = worldToCanvas(1.6, 1.6)
      ctx.fillStyle = dark ? 'rgba(148,163,184,0.22)' : 'rgba(207, 197, 180, 0.95)'
      ctx.fillRect(rx1, rz1, rx2 - rx1, rz2 - rz1)

      // 3. Furniture Obstacles
      ctx.fillStyle = dark ? 'rgba(100,116,139,0.55)' : 'rgba(120, 86, 56, 0.45)'
      for (let i = 0; i < ROOM_OBSTACLES.length; i++) {
        const o = ROOM_OBSTACLES[i]
        const [x1, z1] = worldToCanvas(o.minX, o.minZ)
        const [x2, z2] = worldToCanvas(o.maxX, o.maxZ)
        ctx.fillRect(x1, z1, x2 - x1, z2 - z1)
      }

      // 4. Radar Wave
      if (radarElapsed >= 0 && radarElapsed < 2.2) {
        const [px, pz] = worldToCanvas(playerState.position.x, playerState.position.z)
        const rad = (radarElapsed / 2.2) * SIZE * 0.8
        ctx.beginPath()
        ctx.arc(px, pz, rad, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(56, 189, 248, ${1 - radarElapsed / 2.2})`
        ctx.lineWidth = 2
        ctx.stroke()
      }

      // 5. Landmarks
      for (let i = 0; i < ROOM_LANDMARKS.length; i++) {
        const lm = ROOM_LANDMARKS[i]
        const [lx, lz] = worldToCanvas(lm.pos[0], lm.pos[2])
        const isDone = discovered.includes(lm.id)
        ctx.beginPath()
        ctx.arc(lx, lz, isDone ? 2.8 : 3.4, 0, Math.PI * 2)
        ctx.fillStyle = isDone ? '#10b981' : '#f59e0b'
        ctx.fill()
      }

      // 6. Uncollected Relics (only subtle sparkle on radar or always tiny diamond)
      if (radarElapsed >= 0 && radarElapsed < 3.5) {
        for (let i = 0; i < HIDDEN_COLLECTIBLES.length; i++) {
          const item = HIDDEN_COLLECTIBLES[i]
          if (collected.includes(item.id)) continue
          const [cx, cz] = worldToCanvas(item.pos[0], item.pos[2])
          ctx.fillStyle = item.color
          ctx.fillRect(cx - 2.5, cz - 2.5, 5, 5)
        }
      }

      // 7. Click Path Preview
      if (playerState.clickPath.length > 0) {
        const [sx, sz] = worldToCanvas(playerState.position.x, playerState.position.z)
        ctx.beginPath()
        ctx.moveTo(sx, sz)
        for (let i = 0; i < playerState.clickPath.length; i++) {
          const [wx, wz] = worldToCanvas(playerState.clickPath[i].x, playerState.clickPath[i].z)
          ctx.lineTo(wx, wz)
        }
        ctx.strokeStyle = 'rgba(99, 102, 241, 0.7)'
        ctx.lineWidth = 1.5
        ctx.setLineDash([3, 3])
        ctx.stroke()
        ctx.setLineDash([])
      }

      // 8. Player Marker + Direction Arrow
      const [px, pz] = worldToCanvas(playerState.position.x, playerState.position.z)
      ctx.save()
      ctx.translate(px, pz)
      ctx.rotate(-playerState.rotationY + Math.PI)
      ctx.beginPath()
      ctx.moveTo(0, -6)
      ctx.lineTo(4.5, 5)
      ctx.lineTo(0, 2.5)
      ctx.lineTo(-4.5, 5)
      ctx.closePath()
      ctx.fillStyle = '#38bdf8'
      ctx.fill()
      ctx.strokeStyle = '#0f172a'
      ctx.lineWidth = 1.2
      ctx.stroke()
      ctx.restore()
    }

    rafId = requestAnimationFrame(renderMap)
    return () => cancelAnimationFrame(rafId)
  }, [visible])

  if (!visible) return null

  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const isDark = isNightMode || activePreset === 'rainy' || activePreset === 'sunset'

  const handleCanvasClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const cx = ((e.clientX - rect.left) / rect.width) * SIZE
    const cy = ((e.clientY - rect.top) / rect.height) * SIZE
    const [wx, wz] = canvasToWorld(cx, cy)

    const state = useStore.getState()
    if (state.gameMode !== 'explore') {
      state.setGameMode('explore')
    }
    emitSound('click')
    emitGameWalkTo({ x: wx, z: wz })
  }

  return (
    <div className={`room-minimap-wrap ${isDark ? 'dark' : ''}`}>
      <div className="room-minimap-header">
        <span>{t('game.minimap.title')}</span>
        <span>8×8m</span>
      </div>
      <canvas
        ref={canvasRef}
        width={SIZE}
        height={SIZE}
        onClick={handleCanvasClick}
        className="room-minimap-canvas"
      />
      <div className="room-minimap-hint">{t('game.minimap.click_hint')}</div>
    </div>
  )
}

export default memo(RoomMinimap)
