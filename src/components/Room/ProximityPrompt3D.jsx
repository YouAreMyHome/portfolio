import { memo } from 'react'
import { Html } from '@react-three/drei'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import { LANDMARK_MAP } from '../../data/explorationData'
import { eventBus, APP_EVENTS } from '../../utils/eventBus'
import { selectIsStudioDark, shouldHideRoomChrome } from '../../utils/uiLayoutState'
import { useMobile } from '../../utils/useMobile'

/**
 * ProximityPrompt3D - Diegetic 3D floating interaction prompt above the nearest landmark
 */
function ProximityPrompt3D() {
  const { t } = useTranslation()
  const { isTouchDevice } = useMobile()
  const activeSpace = useStore((state) => state.activeSpace)
  const gameMode = useStore((state) => state.gameMode)
  const nearestLandmarkId = useStore((state) => state.nearestLandmarkId)
  const activePanel = useStore((state) => state.activePanel)
  const activeDialogue = useStore((state) => state.activeDialogue)
  const showJournal = useStore((state) => state.showJournal)
  const discoveredIds = useStore((state) => state.discoveredIds)
  const hideRoomChrome = useStore(shouldHideRoomChrome)
  const isDark = useStore(selectIsStudioDark)

  if (
    hideRoomChrome ||
    activeSpace !== 'room' ||
    gameMode !== 'explore' ||
    !nearestLandmarkId ||
    activePanel !== null ||
    activeDialogue !== null ||
    showJournal
  ) {
    return null
  }

  const landmark = LANDMARK_MAP[nearestLandmarkId]
  if (!landmark) return null

  const isDiscovered = discoveredIds.includes(landmark.id)
  const pos = [landmark.pos[0], landmark.pos[1] + 0.58, landmark.pos[2]]

  const handleTrigger = (e) => {
    e.stopPropagation()
    eventBus.emit(APP_EVENTS.GAME_INTERACT_NEAREST)
  }

  const accentColor = isDiscovered
    ? isDark
      ? '#34d399'
      : '#15803d'
    : isDark
      ? '#f59e0b'
      : '#b4532a'

  return (
    <group position={pos}>
      <Html center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
        <button
          type="button"
          onClick={handleTrigger}
          className="proximity-prompt-3d"
          style={{
            pointerEvents: 'auto',
            fontFamily: "'Be Vietnam Pro', system-ui, -apple-system, sans-serif",
            display: 'flex',
            alignItems: 'center',
            gap: isTouchDevice ? '5px' : '6px',
            padding: isTouchDevice ? '4px 9px' : '5px 11px',
            borderRadius: '999px',
            border: isDark
              ? isDiscovered
                ? '1px solid rgba(52, 211, 153, 0.45)'
                : '1px solid rgba(245, 158, 11, 0.55)'
              : isDiscovered
                ? '1px solid rgba(21, 128, 61, 0.35)'
                : '1px solid rgba(180, 83, 42, 0.45)',
            background: isDark ? 'rgba(17, 20, 30, 0.95)' : 'rgba(252, 249, 244, 0.96)',
            color: isDark ? '#f3efe9' : '#26201a',
            fontSize: isTouchDevice ? '10.5px' : '11.5px',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            cursor: 'pointer',
            boxShadow: isDark
              ? '0 10px 26px rgba(0, 0, 0, 0.45)'
              : '0 8px 24px rgba(38, 28, 18, 0.16)',
            transform: 'translateY(-4px)',
          }}
        >
          {isTouchDevice ? (
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: accentColor,
                boxShadow: `0 0 8px ${accentColor}`,
                flexShrink: 0,
              }}
            />
          ) : (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minWidth: '18px',
                height: '18px',
                padding: '0 4px',
                borderRadius: '5px',
                background: accentColor,
                color: isDark ? '#11141e' : '#ffffff',
                fontSize: '10px',
                fontWeight: 800,
              }}
            >
              E
            </span>
          )}
          <span>{landmark.emoji}</span>
          <span>{t(`game.landmarks.${landmark.id}.title`)}</span>
          {!isDiscovered && (
            <span style={{ color: accentColor, fontSize: '10px', fontWeight: 800 }}>
              ★ {t('game.hud.new_tag')}
            </span>
          )}
        </button>
      </Html>
    </group>
  )
}

export default memo(ProximityPrompt3D)
