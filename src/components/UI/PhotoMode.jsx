import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Download, X, Sparkles, RefreshCw, Upload, Check } from 'lucide-react'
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

      ctx.fillStyle = '#f8fafc'
      ctx.fillRect(0, 0, 900, 1080)

      ctx.strokeStyle = '#e2e8f0'
      ctx.lineWidth = 4
      ctx.strokeRect(2, 2, 896, 1076)

      ctx.save()
      ctx.filter = activeFilter.css || 'none'
      ctx.drawImage(img, 45, 45, 810, 810)
      ctx.restore()
      ctx.filter = 'none'

      ctx.fillStyle = '#0f172a'
      ctx.font = 'bold 34px "Be Vietnam Pro", system-ui, sans-serif'
      ctx.fillText("Nghia's Pixel Room", 50, 926)

      ctx.fillStyle = '#64748b'
      ctx.font = '20px "Be Vietnam Pro", system-ui, sans-serif'
      const timeStr = new Date().toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'vi-VN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
      const mood = isNightMode ? 'night' : lightingPreset || 'morning'
      const filterLabel = t(`game.photo.filters.${activeFilter.id}`)
      ctx.fillText(`${timeStr} • ${mood.toUpperCase()} • ${filterLabel}`, 50, 968)

      ctx.fillStyle = '#4f46e5'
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
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 overflow-y-auto"
        style={{ fontFamily: "'Be Vietnam Pro', system-ui, -apple-system, sans-serif" }}
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.94, opacity: 0 }}
          className="relative max-w-md w-full flex flex-col items-center my-auto"
        >
          <button
            type="button"
            onClick={() => {
              playClick()
              closePhotoMode()
            }}
            className="absolute -top-11 right-0 p-2 text-white/85 hover:text-white bg-slate-800 rounded-full transition"
            aria-label="Close"
          >
            <X size={19} />
          </button>

          {/* Polaroid Preview Card */}
          <div className="w-full bg-slate-50 p-4 pb-6 rounded-2xl shadow-2xl border-4 border-white">
            <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-slate-900 border border-slate-200">
              {snapshotUrl ? (
                <img
                  src={snapshotUrl}
                  alt="Room Snapshot"
                  className="w-full h-full object-cover transition-all duration-200"
                  style={{ filter: activeFilter.css }}
                />
              ) : (
                <div className="flex items-center justify-center h-full text-slate-400 text-sm">
                  {t('game.photo.capturing')}
                </div>
              )}

              {capturing && (
                <div className="absolute inset-0 bg-white/75" />
              )}
            </div>

            <div className="mt-3 px-1 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  Nghia&apos;s Pixel Room
                  <Sparkles size={14} className="text-amber-500" />
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {rank.badge} {t(`game.ranks.${rank.id}`)} • {discoveredIds.length}/{ROOM_LANDMARKS.length} • ✦ {collectedShards.length}/{STORY_CHAPTERS.length}
                </p>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-200">
                {t(`game.photo.filters.${activeFilter.id}`)}
              </span>
            </div>
          </div>

          {/* Studio Filters Strip */}
          <div className="w-full mt-3.5 bg-slate-900/95 border border-slate-700/70 rounded-2xl p-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {t('game.photo.filters_label')}
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {PHOTO_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      playClick()
                      setActiveFilterId(f.id)
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 transition ${
                      activeFilterId === f.id
                        ? 'bg-indigo-600 text-white shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full inline-block"
                      style={{ backgroundColor: f.swatch }}
                    />
                    <span>{t(`game.photo.filters.${f.id}`)}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Pose Selector in Explore Mode */}
            {gameMode === 'explore' && (
              <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-slate-800">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t('game.photo.poses_label')}
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {PHOTO_POSES.map((pId) => (
                    <button
                      key={pId}
                      type="button"
                      onClick={() => handleSelectPose(pId)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                        explorePose === pId
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {t(`game.photo.poses.${pId}`)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap justify-center gap-2.5 mt-4">
            <button
              type="button"
              onClick={capturePhoto}
              disabled={capturing}
              className="px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 border border-slate-700 shadow-lg transition"
            >
              <RefreshCw size={15} className={capturing ? 'animate-spin' : ''} />
              <span>{t('game.photo.retake')}</span>
            </button>

            <button
              type="button"
              onClick={publishPhoto}
              disabled={!snapshotUrl || capturing || publishing}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-lg transition disabled:opacity-50"
            >
              {publishStatus ? <Check size={15} /> : <Upload size={15} />}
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
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl flex items-center gap-2 shadow-lg transition"
            >
              <Download size={15} />
              <span>{t('game.photo.download')}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
