import { useEffect, memo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import { selectIsStudioDark } from '../../utils/uiLayoutState'
import './DiscoveryToast.css'

function DiscoveryToast() {
  const { t } = useTranslation()
  const toastQueue = useStore((state) => state.toastQueue)
  const dismissToast = useStore((state) => state.dismissToast)
  const isDark = useStore(selectIsStudioDark)
  const suppressToasts = useStore(
    (state) => Boolean(state.showQuickCV || state.showCommandPalette || state.showPhotoMode)
  )

  const latestToast = toastQueue.length > 0 ? toastQueue[0] : null

  useEffect(() => {
    if (!latestToast) return
    const timer = setTimeout(() => {
      dismissToast(latestToast.id)
    }, 3400)
    return () => clearTimeout(timer)
  }, [latestToast, dismissToast])

  if (suppressToasts) return null

  return (
    <div className="discovery-toast-root">
      <AnimatePresence mode="wait">
        {latestToast && (
          <motion.div
            key={latestToast.id}
            initial={{ opacity: 0, y: -14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.25 }}
            className={`discovery-toast-card ${isDark ? 'dark' : ''}`}
          >
            <span className="discovery-toast-emoji">
              {latestToast.meta?.emoji ||
                latestToast.meta?.icon ||
                (latestToast.type === 'collect' ? '💎' : latestToast.type === 'quest' ? '🎯' : '✨')}
            </span>
            <div>
              <div className="discovery-toast-sub">{t(latestToast.subtitleKey)}</div>
              <div className="discovery-toast-title">{t(latestToast.titleKey)}</div>
            </div>
            {latestToast.xp > 0 && (
              <span className="discovery-toast-xp">+{latestToast.xp} XP</span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default memo(DiscoveryToast)
