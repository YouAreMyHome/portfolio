import { useState, useEffect, memo } from 'react'
import { X, ChevronLeft, ChevronRight, Sparkles, ArrowUpRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import { LANDMARK_MAP, GUIDED_TOUR_STOPS, EXPRESS_TOUR_STOPS } from '../../data/explorationData'
import { executeLandmarkAction } from '../../utils/landmarkActions'
import { emitSound } from '../../utils/eventBus'
import { prefersReducedMotion } from '../../utils/reducedMotion'
import { isFullscreenOverlayOpen } from '../../utils/uiLayoutState'
import './DialogueBox.css'

function DialogueBox() {
  const { t, i18n } = useTranslation()
  const activeDialogue = useStore((state) => state.activeDialogue)
  const closeDialogue = useStore((state) => state.closeDialogue)
  const fullscreenOverlayOpen = useStore(isFullscreenOverlayOpen)
  const tourActive = useStore((state) => state.tourActive)
  const tourIndex = useStore((state) => state.tourIndex)
  const tourVariant = useStore((state) => state.tourVariant)
  const nextTourStop = useStore((state) => state.nextTourStop)
  const prevTourStop = useStore((state) => state.prevTourStop)
  const stopGuidedTour = useStore((state) => state.stopGuidedTour)
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const gameMode = useStore((state) => state.gameMode)

  const [typedLen, setTypedLen] = useState(0)

  const landmarkId = activeDialogue?.landmarkId
  const tourKey = landmarkId ? `game.tour.${landmarkId}` : ''
  const fullText = landmarkId
    ? activeDialogue?.isTour && i18n.exists(tourKey)
      ? t(tourKey)
      : t(`game.landmarks.${landmarkId}.desc`)
    : ''

  useEffect(() => {
    if (!activeDialogue) {
      setTypedLen(0)
      return
    }
    if (prefersReducedMotion()) {
      setTypedLen(fullText.length)
      return
    }
    setTypedLen(0)
    const total = fullText.length
    let current = 0
    const interval = setInterval(() => {
      current += 2
      if (current >= total) {
        setTypedLen(total)
        clearInterval(interval)
      } else {
        setTypedLen(current)
        if (current % 8 === 0) {
          emitSound('dialogueBlip')
        }
      }
    }, 18)

    return () => clearInterval(interval)
  }, [activeDialogue, fullText])

  if (!activeDialogue || fullscreenOverlayOpen) return null

  const landmark = LANDMARK_MAP[landmarkId]
  if (!landmark) return null

  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const isDark =
    isNightMode || activePreset === 'rainy' || activePreset === 'sunset' || activePreset === 'aurora'
  const visibleText = fullText.slice(0, typedLen)
  const hasInteractiveAction = landmark.actionType !== 'inspect'
  const showPoseBtn = gameMode === 'explore' && !tourActive && (landmarkId === 'chair' || landmarkId === 'bed' || landmarkId === 'cat')
  const isExpressTour = tourVariant === 'express'
  const activeTourStops = isExpressTour ? EXPRESS_TOUR_STOPS : GUIDED_TOUR_STOPS
  const tourBadgePrefix = isExpressTour ? t('game.tour.express_badge') : t('game.tour.step_label')

  return (
    <div className={`dialogue-box-container ${isDark ? 'dark' : ''}`}>
      <div className="dialogue-header">
        <div className="dialogue-title-wrap">
          <div className="dialogue-emoji">{landmark.emoji}</div>
          <div>
            <div className="dialogue-badge">
              {tourActive
                ? `${tourBadgePrefix} ${tourIndex + 1} / ${activeTourStops.length}`
                : t(`game.categories.${landmark.category}`)}
            </div>
            <div className="dialogue-title">{t(`game.landmarks.${landmarkId}.title`)}</div>
          </div>
        </div>
        <button
          type="button"
          className="dialogue-close-btn"
          onClick={() => (tourActive ? stopGuidedTour() : closeDialogue())}
          aria-label="Close"
        >
          <X size={16} />
        </button>
      </div>

      <div
        className="dialogue-body"
        onClick={() => setTypedLen(fullText.length)}
        title={t('game.dialogue.skip_typing')}
      >
        {visibleText}
        {typedLen < fullText.length && <span className="animate-pulse">▌</span>}
      </div>

      <div className="dialogue-fact">
        <Sparkles size={12} style={{ display: 'inline', marginRight: 6, verticalAlign: '-1px' }} />
        {t(`game.landmarks.${landmarkId}.fact`)}
      </div>

      <div className="dialogue-actions">
        <div className="dialogue-btn-group">
          {hasInteractiveAction && (
            <button
              type="button"
              className="dialogue-btn primary"
              onClick={() => executeLandmarkAction(landmark)}
            >
              <span>{t(`game.landmarks.${landmarkId}.action`)}</span>
              <ArrowUpRight size={14} />
            </button>
          )}
          {showPoseBtn && (
            <button
              type="button"
              className="dialogue-btn"
              onClick={() => {
                const st = useStore.getState()
                if (landmarkId === 'chair') st.setExplorePose('sit_chair')
                else if (landmarkId === 'bed') st.setExplorePose('sit_bed')
                else if (landmarkId === 'cat') {
                  st.setExplorePose('pet_cat')
                  st.clickCat()
                }
              }}
            >
              <span>
                {landmarkId === 'chair'
                  ? `🪑 ${t('game.poses.sit_chair')}`
                  : landmarkId === 'bed'
                    ? `🛏️ ${t('game.poses.sit_bed')}`
                    : `🐾 ${t('game.poses.pet_cat')}`}
              </span>
            </button>
          )}
        </div>

        <div className="dialogue-btn-group">
          {tourActive ? (
            <>
              <button
                type="button"
                className="dialogue-btn"
                disabled={tourIndex === 0}
                onClick={prevTourStop}
              >
                <ChevronLeft size={14} />
                <span>{t('game.tour.prev')}</span>
              </button>
              <button type="button" className="dialogue-btn primary" onClick={nextTourStop}>
                <span>
                  {tourIndex + 1 >= activeTourStops.length
                    ? isExpressTour
                      ? t('game.tour.finish_cv')
                      : t('game.tour.finish')
                    : t('game.tour.next')}
                </span>
                <ChevronRight size={14} />
              </button>
            </>
          ) : (
            <button type="button" className="dialogue-btn" onClick={closeDialogue}>
              {t('game.dialogue.close')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default memo(DialogueBox)
