import { useRef, useState, memo } from 'react'
import { Hand, Radar, ArrowUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import playerState, { triggerRadarPulse } from '../../utils/playerState'
import { eventBus, APP_EVENTS, emitRadarPulse, emitSound, emitVfxBurst } from '../../utils/eventBus'

function MobileGameControls({ isTouchDevice = false }) {
  const { t } = useTranslation()
  const gameMode = useStore((state) => state.gameMode)
  const hasEnteredRoom = useStore((state) => state.hasEnteredRoom)
  const showWelcome = useStore((state) => state.showWelcome)
  const activePanel = useStore((state) => state.activePanel)
  const showJournal = useStore((state) => state.showJournal)
  const nearestLandmarkId = useStore((state) => state.nearestLandmarkId)

  const baseRef = useRef(null)
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 })

  if (
    !isTouchDevice ||
    !hasEnteredRoom ||
    showWelcome ||
    gameMode !== 'explore' ||
    activePanel !== null ||
    showJournal
  ) {
    return null
  }

  const maxRadius = 34

  const updateStick = (clientX, clientY) => {
    if (!baseRef.current) return
    const rect = baseRef.current.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    let dx = clientX - cx
    let dy = clientY - cy
    const dist = Math.hypot(dx, dy)
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius
      dy = (dy / dist) * maxRadius
    }
    setKnobOffset({ x: dx, y: dy })
    playerState.joystick.x = dx / maxRadius
    playerState.joystick.y = dy / maxRadius
    playerState.joystick.active = true
  }

  const resetStick = () => {
    setKnobOffset({ x: 0, y: 0 })
    playerState.joystick.x = 0
    playerState.joystick.y = 0
    playerState.joystick.active = false
  }

  return (
    <>
      {/* Left Virtual Joystick */}
      <div
        ref={baseRef}
        onTouchStart={(e) => {
          if (e.touches[0]) updateStick(e.touches[0].clientX, e.touches[0].clientY)
        }}
        onTouchMove={(e) => {
          if (e.touches[0]) updateStick(e.touches[0].clientX, e.touches[0].clientY)
        }}
        onTouchEnd={resetStick}
        onTouchCancel={resetStick}
        style={{
          position: 'fixed',
          left: 20,
          bottom: 24,
          width: 92,
          height: 92,
          borderRadius: '50%',
          background: 'rgba(15, 23, 42, 0.45)',
          border: '2px solid rgba(255, 255, 255, 0.22)',
          backdropFilter: 'blur(8px)',
          zIndex: 55,
          touchAction: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: '50%',
            background: 'rgba(56, 189, 248, 0.85)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Right Touch Action Buttons */}
      <div
        style={{
          fontFamily: "'Be Vietnam Pro', system-ui, -apple-system, sans-serif",
          position: 'fixed',
          right: 18,
          bottom: 'max(24px, env(safe-area-inset-bottom, 24px))',
          zIndex: 55,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <button
          type="button"
          onClick={() => {
            triggerRadarPulse()
            emitRadarPulse()
            emitSound('radarPing')
          }}
          style={{
            width: 46,
            height: 46,
            borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.2)',
            background: 'rgba(15, 23, 42, 0.85)',
            color: '#e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          aria-label={t('game.hud.radar_hint')}
        >
          <Radar size={19} />
        </button>

        <button
          type="button"
          onClick={() => {
            if (!playerState.isJumping) {
              playerState.isJumping = true
              playerState.jumpVel = 5.4
              emitSound('jump')
              emitVfxBurst({
                position: [playerState.position.x, 0.05, playerState.position.z],
                color: '#e2e8f0',
                type: 'jump',
                count: 6,
              })
            }
          }}
          style={{
            width: 46,
            height: 46,
            borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.2)',
            background: 'rgba(15, 23, 42, 0.85)',
            color: '#38bdf8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
          aria-label={t('game.hud.ctrl_jump')}
        >
          <ArrowUp size={20} />
        </button>

        {nearestLandmarkId && (
          <button
            type="button"
            onClick={() => eventBus.emit(APP_EVENTS.GAME_INTERACT_NEAREST)}
            style={{
              height: 48,
              padding: '0 15px',
              borderRadius: 999,
              border: 'none',
              background: '#f59e0b',
              color: '#0f172a',
              fontWeight: 800,
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 8px 24px rgba(245, 158, 11, 0.4)',
            }}
          >
            <Hand size={16} />
            <span>{t('game.hud.ctrl_interact')}</span>
          </button>
        )}
      </div>
    </>
  )
}

export default memo(MobileGameControls)
