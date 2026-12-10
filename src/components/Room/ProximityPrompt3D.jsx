import { memo } from 'react'
import { Html } from '@react-three/drei'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import { LANDMARK_MAP } from '../../data/explorationData'
import { eventBus, APP_EVENTS } from '../../utils/eventBus'

/**
 * ProximityPrompt3D - Diegetic 3D floating interaction prompt above the nearest landmark
 */
function ProximityPrompt3D() {
  const { t } = useTranslation()
  const activeSpace = useStore((state) => state.activeSpace)
  const gameMode = useStore((state) => state.gameMode)
  const nearestLandmarkId = useStore((state) => state.nearestLandmarkId)
  const activePanel = useStore((state) => state.activePanel)
  const activeDialogue = useStore((state) => state.activeDialogue)
  const showJournal = useStore((state) => state.showJournal)
  const discoveredIds = useStore((state) => state.discoveredIds)

  if (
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
            gap: '6px',
            padding: '5px 10px',
            borderRadius: '999px',
            border: isDiscovered
              ? '1px solid rgba(52, 211, 153, 0.55)'
              : '1px solid rgba(251, 191, 36, 0.75)',
            background: 'rgba(15, 23, 42, 0.94)',
            color: '#f8fafc',
            fontSize: '11px',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            cursor: 'pointer',
            boxShadow: '0 6px 20px rgba(0,0,0,0.35)',
            transform: 'translateY(-4px)',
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
              background: isDiscovered ? '#10b981' : '#f59e0b',
              color: '#0f172a',
              fontSize: '10px',
              fontWeight: 800,
            }}
          >
            E
          </span>
          <span>{landmark.emoji}</span>
          <span>{t(`game.landmarks.${landmark.id}.title`)}</span>
          {!isDiscovered && (
            <span style={{ color: '#fbbf24', fontSize: '10px', fontWeight: 700 }}>
              ★ {t('game.hud.new_tag')}
            </span>
          )}
        </button>
      </Html>
    </group>
  )
}

export default memo(ProximityPrompt3D)
