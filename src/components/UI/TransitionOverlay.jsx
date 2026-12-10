import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import './TransitionOverlay.css'

/**
 * TransitionOverlay — che màn hình khi Three.js recompile shader hoặc chuyển cảnh
 *
 * Phase machine (tổng ~640–800ms tùy frame rate thiết bị):
 *   'covering'  → CSS fade-in 260ms    (overlay hiện ra)
 *   flip state  → sau 260-280ms         (Three.js cập nhật scene/shader)
 *   waitForRender → 6-8 rAF frames
 *   'revealing' → CSS fade-out 360ms   (overlay biến mất)
 *   'idle'      → unmount
 */
const TRANSITION_META = {
  night: { icon: '🌙', fallback: 'Night Mode' },
  day: { icon: '☀️', fallback: 'Day Mode' },
  'to-balcony': { icon: '🌙', i18nKey: 'game.balcony.transition_enter', fallback: 'Stepping out to the Balcony...' },
  'to-room': { icon: '🏠', i18nKey: 'game.balcony.transition_return', fallback: 'Returning to Main Room...' },
}

function TransitionOverlay() {
  const { t } = useTranslation()
  const transitionPhase = useStore((s) => s.transitionPhase)
  const transitionTarget = useStore((s) => s.transitionTarget)

  if (transitionPhase === 'idle') return null

  const meta = TRANSITION_META[transitionTarget] || TRANSITION_META.day
  const label = meta.i18nKey ? t(meta.i18nKey, meta.fallback) : meta.fallback

  return (
    <div
      className={`scene-transition-overlay ${transitionPhase} ${transitionTarget}`}
      aria-hidden="true"
    >
      <div className="scene-transition-content">
        <div className="scene-transition-icon">{meta.icon}</div>
        <div className="scene-transition-label">{label}</div>
      </div>
    </div>
  )
}

export default TransitionOverlay
