import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Film, Camera, Eye, EyeOff, Check, X, Compass } from 'lucide-react'
import useStore from '../../store/useStore'
import { eventBus, APP_EVENTS, emitSound } from '../../utils/eventBus'
import './CameraDirectorOverlay.css'

const SPEED_OPTIONS = [0.5, 1, 1.8]

function cropDataUrlToAspect(sourceUrl, aspectMode) {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const targetW = aspectMode === '9:16' ? 1080 : 1920
      const targetH = aspectMode === '9:16' ? 1920 : 1080
      const targetRatio = targetW / targetH
      const srcRatio = img.width / img.height

      let sx = 0
      let sy = 0
      let sw = img.width
      let sh = img.height

      if (srcRatio > targetRatio) {
        sw = Math.round(img.height * targetRatio)
        sx = Math.round((img.width - sw) / 2)
      } else if (srcRatio < targetRatio) {
        sh = Math.round(img.width / targetRatio)
        sy = Math.round((img.height - sh) / 2)
      }

      const offscreen = document.createElement('canvas')
      offscreen.width = targetW
      offscreen.height = targetH
      const ctx = offscreen.getContext('2d')
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH)
      resolve(offscreen.toDataURL('image/png'))
    }
    img.onerror = () => resolve(sourceUrl)
    img.src = sourceUrl
  })
}

export default function CameraDirectorOverlay() {
  const { t } = useTranslation()
  const directorMode = useStore((state) => state.directorMode)
  const directorAspect = useStore((state) => state.directorAspect)
  const directorSpeed = useStore((state) => state.directorSpeed)
  const activeSpace = useStore((state) => state.activeSpace)
  const setActiveSpace = useStore((state) => state.setActiveSpace)
  const setDirectorAspect = useStore((state) => state.setDirectorAspect)
  const setDirectorSpeed = useStore((state) => state.setDirectorSpeed)
  const exitDirectorMode = useStore((state) => state.exitDirectorMode)

  const [cleanUI, setCleanUI] = useState(false)
  const [capturedOk, setCapturedOk] = useState(false)

  useEffect(() => {
    if (!directorMode) {
      setCleanUI(false)
      setCapturedOk(false)
      return undefined
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        exitDirectorMode()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [directorMode, exitDirectorMode])

  if (!directorMode) return null

  const triggerDownload = (url, aspectMode) => {
    const link = document.createElement('a')
    link.download = `pixel-room-showcase-${aspectMode === '9:16' ? '9x16' : '16x9'}.png`
    link.href = url
    link.click()
    setCapturedOk(true)
    setTimeout(() => setCapturedOk(false), 2000)
  }

  const handleCapture = () => {
    emitSound('click')
    let handled = false
    eventBus.emit(APP_EVENTS.PHOTO_CAPTURE_REQUEST, async (rawDataUrl) => {
      handled = true
      if (!rawDataUrl) return
      const cropped = await cropDataUrlToAspect(rawDataUrl, directorAspect)
      triggerDownload(cropped, directorAspect)
    })

    if (!handled) {
      const canvas = document.querySelector('canvas')
      if (canvas) {
        try {
          const rawUrl = canvas.toDataURL('image/png')
          cropDataUrlToAspect(rawUrl, directorAspect).then((cropped) => {
            triggerDownload(cropped, directorAspect)
          })
        } catch {}
      }
    }
  }

  return (
    <div className="director-overlay-root" role="region" aria-label={t('game.director.title')}>
      {/* Aspect Ratio Showcase Mask Frame */}
      {!cleanUI && (
        <div className="director-frame-backdrop">
          <div className={`director-aspect-frame ${directorAspect === '9:16' ? 'portrait' : 'landscape'}`}>
            <span className="director-rec-badge">
              <Film size={12} />
              <span>{t('game.director.title')} • {directorAspect}</span>
            </span>
          </div>
        </div>
      )}

      {/* Clean UI Toggle / Main Floating Pill */}
      {cleanUI ? (
        <button
          type="button"
          className="director-restore-btn"
          onClick={() => setCleanUI(false)}
        >
          <Eye size={14} />
          <span>{t('game.director.show_ui')}</span>
        </button>
      ) : (
        <div className="director-toolbar">
          <div className="director-pill-group">
            <button
              type="button"
              className={`director-btn ${activeSpace === 'room' ? 'active' : ''}`}
              onClick={() => setActiveSpace('room')}
            >
              <Compass size={13} />
              <span>{t('game.director.room_view')}</span>
            </button>
            <button
              type="button"
              className={`director-btn ${activeSpace === 'balcony' ? 'active' : ''}`}
              onClick={() => setActiveSpace('balcony')}
            >
              <span>{t('game.director.balcony_view')}</span>
            </button>
          </div>

          <div className="director-pill-group">
            {['16:9', '9:16'].map((ratio) => (
              <button
                key={ratio}
                type="button"
                className={`director-btn ${directorAspect === ratio ? 'active' : ''}`}
                onClick={() => setDirectorAspect(ratio)}
              >
                {ratio}
              </button>
            ))}
          </div>

          <div className="director-pill-group">
            {SPEED_OPTIONS.map((spd) => (
              <button
                key={spd}
                type="button"
                className={`director-btn ${directorSpeed === spd ? 'active' : ''}`}
                onClick={() => setDirectorSpeed(spd)}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button type="button" className="director-btn primary" onClick={handleCapture}>
            {capturedOk ? <Check size={14} /> : <Camera size={14} />}
            <span>{capturedOk ? t('game.director.captured') : t('game.director.capture_png')}</span>
          </button>

          <button type="button" className="director-btn" onClick={() => setCleanUI(true)}>
            <EyeOff size={13} />
            <span>{t('game.director.clean_ui')}</span>
          </button>

          <button type="button" className="director-btn exit" onClick={exitDirectorMode}>
            <X size={14} />
            <span>{t('game.director.exit')}</span>
          </button>
        </div>
      )}
    </div>
  )
}
