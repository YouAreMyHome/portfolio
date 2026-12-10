import { useRef, useState, memo } from 'react'
import { Hand, Radar, ArrowUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import playerState, { triggerRadarPulse } from '../../utils/playerState'
import { eventBus, APP_EVENTS, emitRadarPulse, emitSound, emitVfxBurst } from '../../utils/eventBus'
import { shouldHideMobileControls, selectIsStudioDark } from '../../utils/uiLayoutState'
import './MobileGameControls.css'

const vibrate = (ms) => {
  try {
    navigator.vibrate?.(ms)
  } catch {}
}

function MobileGameControls({ isTouchDevice = false }) {
  const { t } = useTranslation()
  const hideMobileControls = useStore(shouldHideMobileControls)
  const isDark = useStore(selectIsStudioDark)
  const nearestLandmarkId = useStore((state) => state.nearestLandmarkId)

  const baseRef = useRef(null)
  const activeTouchIdRef = useRef(null)
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 })

  if (!isTouchDevice || hideMobileControls) {
    return null
  }

  const updateStick = (clientX, clientY) => {
    if (!baseRef.current) return
    const rect = baseRef.current.getBoundingClientRect()
    const maxRadius = Math.max(22, rect.width * 0.36)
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
    activeTouchIdRef.current = null
    setKnobOffset({ x: 0, y: 0 })
    playerState.joystick.x = 0
    playerState.joystick.y = 0
    playerState.joystick.active = false
  }

  const handleStickStart = (e) => {
    if (activeTouchIdRef.current !== null) return
    const touch = e.changedTouches?.[0] || e.touches?.[0]
    if (!touch) return
    activeTouchIdRef.current = touch.identifier
    vibrate(8)
    updateStick(touch.clientX, touch.clientY)
  }

  const handleStickMove = (e) => {
    if (activeTouchIdRef.current === null) return
    const touches = e.changedTouches || e.touches || []
    for (let i = 0; i < touches.length; i++) {
      if (touches[i].identifier === activeTouchIdRef.current) {
        updateStick(touches[i].clientX, touches[i].clientY)
        return
      }
    }
  }

  const handleStickEnd = (e) => {
    if (activeTouchIdRef.current === null) return
    const touches = e.changedTouches || []
    for (let i = 0; i < touches.length; i++) {
      if (touches[i].identifier === activeTouchIdRef.current) {
        resetStick()
        return
      }
    }
  }

  return (
    <>
      {/* Left Multi-Touch Virtual Joystick */}
      <div
        ref={baseRef}
        className={`mgc-joystick-base ${isDark ? 'dark' : ''}`}
        onTouchStart={handleStickStart}
        onTouchMove={handleStickMove}
        onTouchEnd={handleStickEnd}
        onTouchCancel={handleStickEnd}
      >
        <div className="mgc-joystick-ring" />
        <div
          className="mgc-joystick-knob"
          style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
        />
      </div>

      {/* Right Touch Action Buttons */}
      <div className={`mgc-actions ${isDark ? 'dark' : ''}`}>
        <button
          type="button"
          className="mgc-circle-btn"
          onClick={() => {
            vibrate(18)
            triggerRadarPulse()
            emitRadarPulse()
            emitSound('radarPing')
          }}
          aria-label={t('game.hud.radar_hint')}
        >
          <Radar size={18} />
        </button>

        <button
          type="button"
          className="mgc-circle-btn jump"
          onClick={() => {
            if (!playerState.isJumping) {
              vibrate(14)
              playerState.isJumping = true
              playerState.jumpVel = 5.4
              emitSound('jump')
              emitVfxBurst({
                position: [playerState.position.x, 0.05, playerState.position.z],
                color: isDark ? '#f59e0b' : '#b4532a',
                type: 'jump',
                count: 6,
              })
            }
          }}
          aria-label={t('game.hud.ctrl_jump')}
        >
          <ArrowUp size={19} />
        </button>

        {nearestLandmarkId && (
          <button
            type="button"
            className="mgc-interact-btn"
            onClick={() => {
              vibrate(12)
              eventBus.emit(APP_EVENTS.GAME_INTERACT_NEAREST)
            }}
          >
            <Hand size={15} />
            <span>{t('game.hud.ctrl_interact')}</span>
          </button>
        )}
      </div>
    </>
  )
}

export default memo(MobileGameControls)
