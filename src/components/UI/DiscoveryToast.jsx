import { useEffect, memo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'

function DiscoveryToast() {
  const { t } = useTranslation()
  const toastQueue = useStore((state) => state.toastQueue)
  const dismissToast = useStore((state) => state.dismissToast)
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
    <div
      style={{
        position: 'fixed',
        top: 108,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 70,
        pointerEvents: 'none',
        maxWidth: 'min(92vw, 360px)',
      }}
    >
      <AnimatePresence mode="wait">
        {latestToast && (
          <motion.div
            key={latestToast.id}
            initial={{ opacity: 0, y: -14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.25 }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontFamily: "'Be Vietnam Pro', system-ui, -apple-system, sans-serif",
              padding: '10px 14px',
              borderRadius: 14,
              background: 'rgba(15, 23, 42, 0.94)',
              color: '#f8fafc',
              border: '1px solid rgba(251, 191, 36, 0.45)',
              boxShadow: '0 12px 32px rgba(0,0,0,0.35)',
              whiteSpace: 'normal',
              lineHeight: 1.3,
            }}
          >
            <span style={{ fontSize: 18 }}>
              {latestToast.meta?.emoji ||
                latestToast.meta?.icon ||
                (latestToast.type === 'collect' ? '💎' : latestToast.type === 'quest' ? '🎯' : '✨')}
            </span>
            <div>
              <div style={{ fontSize: 10.5, fontWeight: 700, color: '#fbbf24', textTransform: 'uppercase' }}>
                {t(latestToast.subtitleKey)}
              </div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{t(latestToast.titleKey)}</div>
            </div>
            {latestToast.xp > 0 && (
              <span
                style={{
                  marginLeft: 4,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: 'rgba(56, 189, 248, 0.2)',
                  color: '#38bdf8',
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                +{latestToast.xp} XP
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default memo(DiscoveryToast)
