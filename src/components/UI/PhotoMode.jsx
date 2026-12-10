import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Download, X, Sparkles, RefreshCw, Upload, Check, Camera } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import { useSounds } from '../../utils/useSounds'
import {
  ROOM_LANDMARKS,
  HIDDEN_COLLECTIBLES,
  STORY_CHAPTERS,
  getExplorerRank,
} from '../../data/explorationData'
import { eventBus, APP_EVENTS } from '../../utils/eventBus'
import { selectIsStudioDark } from '../../utils/uiLayoutState'
import './PhotoMode.css'

const PHOTO_FILTERS = [
  { id: 'original', css: 'none', swatch: '#94a3b8' },
  { id: 'kodak', css: 'sepia(0.28) contrast(1.08) saturate(1.22) brightness(1.03)', swatch: '#f59e0b' },
  { id: 'midnight', css: 'contrast(1.12) saturate(1.15) hue-rotate(-10deg) brightness(0.95)', swatch: '#6366f1' },
  { id: 'cyber', css: 'contrast(1.2) saturate(1.45) hue-rotate(10deg)', swatch: '#22d3ee' },
  { id: 'mono', css: 'grayscale(1) contrast(1.18)', swatch: '#e2e8f0' },
]

const PHOTO_POSES = ['none', 'sit_chair', 'sit_bed', 'pet_cat']

export default function PhotoMode() {
  const { t, i18n } = useTranslation()
  const showPhotoMode = useStore((state) => state.showPhotoMode)
  const closePhotoMode = useStore((state) => state.closePhotoMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const isNightMode = useStore((state) => state.isNightMode)
  const isDark = useStore(selectIsStudioDark)
  const discoveredIds = useStore((state) => state.discoveredIds)
  const collectedIds = useStore((state) => state.collectedIds)
  const collectedShards = useStore((state) => state.collectedShards)
  const xp = useStore((state) => state.xp)
  const gameMode = useStore((state) => state.gameMode)
  const explorePose = useStore((state) => state.explorePose)
  const setExplorePose = useStore((state) => state.setExplorePose)
  const clearExplorePose = useStore((state) => state.clearExplorePose)

  const rank = getExplorerRank(xp)
  const { playClick, playSuccess } = useSounds()

  const [snapshotUrl, setSnapshotUrl] = useState(null)
  const [capturing, setCapturing] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [publishStatus, setPublishStatus] = useState(null)
  const [activeFilterId, setActiveFilterId] = useState('original')
  const poseTimerRef = useRef(null)

  const activeFilter = PHOTO_FILTERS.find((f) => f.id === activeFilterId) || PHOTO_FILTERS[0]

  const capturePhoto = useCallback(() => {
    setCapturing(true)
    setPublishStatus(null)
    playClick()

    setTimeout(() => {
      let handled = false
      eventBus.emit(APP_EVENTS.PHOTO_CAPTURE_REQUEST, (dataUrl) => {
        handled = true
        if (dataUrl) {
          setSnapshotUrl(dataUrl)
          playSuccess()
        }
        setCapturing(false)
      })

      if (!handled) {
        const canvas = document.querySelector('canvas')
        if (canvas) {
          try {
            const dataUrl = canvas.toDataURL('image/png')
            setSnapshotUrl(dataUrl)
            playSuccess()
          } catch (e) {
            console.error('Canvas snapshot error:', e)
          }
        }
        setCapturing(false)
      }
    }, 120)
  }, [playClick, playSuccess])

  useEffect(() => {
    if (showPhotoMode) {
      capturePhoto()
    } else {
      setSnapshotUrl(null)
      setPublishStatus(null)
      if (poseTimerRef.current) {
        clearTimeout(poseTimerRef.current)
        poseTimerRef.current = null
      }
    }
  }, [showPhotoMode, capturePhoto])

  useEffect(() => {
    if (!showPhotoMode) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        playClick()
        closePhotoMode()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showPhotoMode, closePhotoMode, playClick])

  const handleSelectPose = (poseId) => {
    if (poseId === 'none') {
      clearExplorePose()
    } else {
      setExplorePose(poseId)
    }
    if (poseTimerRef.current) clearTimeout(poseTimerRef.current)
    setCapturing(true)
    poseTimerRef.current = setTimeout(() => {
      capturePhoto()
    }, 480)
  }

  const renderFramedPolaroid = useCallback(
    (img, scale = 1) => {
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(900 * scale)
      canvas.height = Math.round(1080 * scale)
      const ctx = canvas.getContext('2d')
      ctx.scale(scale, scale)

      ctx.fillStyle = '#fcf9f4'
      ctx.fillRect(0, 0, 900, 1080)

      ctx.strokeStyle = '#e5ddd0'
      ctx.lineWidth = 4
      ctx.strokeRect(2, 2, 896, 1076)

      ctx.save()
      ctx.filter = activeFilter.css || 'none'
      ctx.drawImage(img, 45, 45, 810, 810)
      ctx.restore()
      ctx.filter = 'none'

      ctx.fillStyle = '#26201a'
      ctx.font = 'bold 34px "Be Vietnam Pro", system-ui, sans-serif'
      ctx.fillText("Nghia's Pixel Room", 50, 926)

      ctx.fillStyle = '#786a5c'
      ctx.font = '20px "Be Vietnam Pro", system-ui, sans-serif'
      const timeStr = new Date().toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'vi-VN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
      const mood = isNightMode ? 'night' : lightingPreset || 'morning'
      const filterLabel = t(`game.photo.filters.${activeFilter.id}`)
      ctx.fillText(`${timeStr} • ${mood.toUpperCase()} • ${filterLabel}`, 50, 968)

      ctx.fillStyle = '#b4532a'
      ctx.font = 'bold 19px "Be Vietnam Pro", system-ui, sans-serif'
      ctx.fillText(
        `${rank.badge} ${t(`game.ranks.${rank.id}`)} • ${discoveredIds.length}/${ROOM_LANDMARKS.length} • 💎 ${collectedIds.length}/${HIDDEN_COLLECTIBLES.length} • ✦ ${collectedShards.length}/${STORY_CHAPTERS.length}`,
        50,
        1012
      )
      return canvas
    },
    [
      activeFilter,
      i18n.language,
      isNightMode,
      lightingPreset,
      t,
      rank,
      discoveredIds.length,
      collectedIds.length,
      collectedShards.length,
    ]
  )

  const downloadPhoto = () => {
    if (!snapshotUrl) return
    playClick()

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const canvas = renderFramedPolaroid(img, 1)
      const finalUrl = canvas.toDataURL('image/png')
      const link = document.createElement('a')
      link.download = `pixel-room-${activeFilter.id}-${Date.now()}.png`
      link.href = finalUrl
      link.click()
    }
    img.src = snapshotUrl
  }

  const publishPhoto = () => {
    if (!snapshotUrl || publishing) return
    playClick()
    setPublishing(true)

    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = async () => {
      try {
        const canvas = renderFramedPolaroid(img, 0.56)
        const compactUrl = canvas.toDataURL('image/jpeg', 0.82)
        const { dataService, getVisitorName } = await import('../../services/dataService')
        const res = await dataService.publishCommunityPhoto({
          imageDataUrl: compactUrl,
          authorName: getVisitorName(),
          filterId: activeFilter.id,
        })
        playSuccess()
        setPublishStatus(res?.storage === 'cloudinary' ? 'cloud' : 'local')
      } catch (err) {
        console.warn('Publish photo error:', err)
      } finally {
        setPublishing(false)
      }
    }
    img.onerror = () => setPublishing(false)
    img.src = snapshotUrl
  }

  if (!showPhotoMode) return null

  return (
    <AnimatePresence>
      <div
        className={`photo-backdrop ${isDark ? 'dark' : ''}`}
        onClick={() => {
          playClick()
          closePhotoMode()
        }}
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 14 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 14 }}
          className={`photo-modal-card ${isDark ? 'dark' : ''}`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="photo-header">
            <div className="photo-header-title">
              <span className="photo-header-icon">
                <Camera size={16} />
              </span>
              <span>{t('game.hud.photo_mode')}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                playClick()
                closePhotoMode()
              }}
              className="photo-close-btn"
              aria-label="Close"
            >
              <X size={16} />
            </button>
          </div>

          <div className="photo-body">
            {/* Polaroid Preview Column */}
            <div className="photo-polaroid-col">
              <div className="photo-polaroid-frame">
                <div className="photo-preview-box">
                  {snapshotUrl ? (
                    <img
                      src={snapshotUrl}
                      alt="Room Snapshot"
                      className="photo-preview-img"
                      style={{ filter: activeFilter.css }}
                    />
                  ) : (
                    <div className="photo-capturing">{t('game.photo.capturing')}</div>
                  )}

                  {capturing && <div className="photo-flash" />}
                </div>

                <div className="photo-polaroid-meta">
                  <div>
                    <h3 className="photo-polaroid-title">
                      <span>Nghia&apos;s Pixel Room</span>
                      <Sparkles size={13} color="#b4532a" />
                    </h3>
                    <p className="photo-polaroid-stats">
                      {rank.badge} {t(`game.ranks.${rank.id}`)} • {discoveredIds.length}/{ROOM_LANDMARKS.length} • ✦ {collectedShards.length}/{STORY_CHAPTERS.length}
                    </p>
                  </div>
                  <span className="photo-filter-badge">
                    {t(`game.photo.filters.${activeFilter.id}`)}
                  </span>
                </div>
              </div>
            </div>

            {/* Filters, Poses & Actions Column */}
            <div className="photo-controls-col">
              <div className="photo-strip-box">
                <div className="photo-strip-row">
                  <span className="photo-strip-label">{t('game.photo.filters_label')}</span>
                  <div className="photo-chip-list">
                    {PHOTO_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          playClick()
                          setActiveFilterId(f.id)
                        }}
                        className={`photo-chip-btn ${activeFilterId === f.id ? 'active' : ''}`}
                      >
                        <span className="photo-swatch" style={{ backgroundColor: f.swatch }} />
                        <span>{t(`game.photo.filters.${f.id}`)}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {gameMode === 'explore' && (
                  <div className="photo-strip-row">
                    <span className="photo-strip-label">{t('game.photo.poses_label')}</span>
                    <div className="photo-chip-list">
                      {PHOTO_POSES.map((pId) => (
                        <button
                          key={pId}
                          type="button"
                          onClick={() => handleSelectPose(pId)}
                          className={`photo-chip-btn ${explorePose === pId ? 'active' : ''}`}
                        >
                          {t(`game.photo.poses.${pId}`)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="photo-actions">
                <button
                  type="button"
                  onClick={capturePhoto}
                  disabled={capturing}
                  className="photo-action-btn"
                >
                  <RefreshCw size={14} className={capturing ? 'animate-spin' : ''} />
                  <span>{t('game.photo.retake')}</span>
                </button>

                <button
                  type="button"
                  onClick={publishPhoto}
                  disabled={!snapshotUrl || capturing || publishing}
                  className="photo-action-btn"
                >
                  {publishStatus ? <Check size={14} /> : <Upload size={14} />}
                  <span>
                    {publishing
                      ? t('game.photo.publishing')
                      : publishStatus === 'cloud'
                        ? t('game.photo.published_cloud')
                        : publishStatus === 'local'
                          ? t('game.photo.published_local')
                          : t('game.photo.publish_wall')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={downloadPhoto}
                  disabled={!snapshotUrl || capturing}
                  className="photo-action-btn primary"
                >
                  <Download size={14} />
                  <span>{t('game.photo.download')}</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
