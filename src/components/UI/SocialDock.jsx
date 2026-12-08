import { memo, useEffect, useState, useRef } from 'react'
import { Cloud, CloudOff, Copy, Check, Timer, Trophy, RefreshCw, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import { HIDDEN_COLLECTIBLES } from '../../data/explorationData'
import playerState from '../../utils/playerState'
import { eventBus, APP_EVENTS, emitSound } from '../../utils/eventBus'
import './SocialDock.css'

const EMOTES = ['👋', '❤️', '✨', '🐱']

function formatDuration(ms) {
  const totalSec = Math.max(0, ms) / 1000
  const mins = Math.floor(totalSec / 60)
  const secs = Math.floor(totalSec % 60)
  const tenths = Math.floor((totalSec * 10) % 10)
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`
}

function SocialDock() {
  const { t } = useTranslation()
  const hasEnteredRoom = useStore((state) => state.hasEnteredRoom)
  const showWelcome = useStore((state) => state.showWelcome)
  const activePanel = useStore((state) => state.activePanel)
  const showPhotoMode = useStore((state) => state.showPhotoMode)
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)

  const cloudStatus = useStore((state) => state.cloudStatus)
  const onlineCount = useStore((state) => state.onlineCount)
  const roomStats = useStore((state) => state.roomStats)
  const speedrunActive = useStore((state) => state.speedrunActive)
  const speedrunStartTime = useStore((state) => state.speedrunStartTime)
  const bestSpeedrunMs = useStore((state) => state.bestSpeedrunMs)
  const startSpeedrun = useStore((state) => state.startSpeedrun)
  const cancelSpeedrun = useStore((state) => state.cancelSpeedrun)
  const openLeaderboard = useStore((state) => state.openLeaderboard)

  // Subscriptions for Cloud Profile Auto-Sync
  const xp = useStore((state) => state.xp)
  const discoveredIds = useStore((state) => state.discoveredIds)
  const collectedIds = useStore((state) => state.collectedIds)
  const collectedShards = useStore((state) => state.collectedShards)
  const unlockedTrophies = useStore((state) => state.unlockedTrophies)
  const completedQuestIds = useStore((state) => state.completedQuestIds)
  const unlockedAchievements = useStore((state) => state.unlockedAchievements)
  const holoBlueprintUnlocked = useStore((state) => state.holoBlueprintUnlocked)
  const roomAwakened = useStore((state) => state.roomAwakened)
  const avatarFlannel = useStore((state) => state.avatarFlannel)
  const avatarAccessory = useStore((state) => state.avatarAccessory)
  const rugTheme = useStore((state) => state.rugTheme)

  const [panelOpen, setPanelOpen] = useState(false)
  const [visitorId, setVisitorIdState] = useState('')
  const [displayName, setDisplayName] = useState('Explorer')
  const [cloudEnabled, setCloudEnabled] = useState(false)
  const [syncDone, setSyncDone] = useState(false)
  const [copiedId, setCopiedId] = useState(false)
  const [elapsedMs, setElapsedMs] = useState(0)

  const initSyncedRef = useRef(false)

  // Initial Cloud Bootstrap (hydrate cloud profile + increment visits + load telemetry)
  useEffect(() => {
    if (!hasEnteredRoom || initSyncedRef.current) return
    initSyncedRef.current = true

    import('../../services/dataService')
      .then(async ({ dataService, getOrCreateVisitorId, getVisitorName, isCloudConnected }) => {
        const id = getOrCreateVisitorId()
        const name = getVisitorName()
        setVisitorIdState(id)
        setDisplayName(name)
        setCloudEnabled(isCloudConnected())

        const [stats, cloudProfile] = await Promise.all([
          dataService.incrementRoomStat('total_visits'),
          dataService.loadCloudProfile(id),
        ])

        if (stats) {
          useStore.getState().setCloudMeta({ roomStats: stats })
        }
        if (cloudProfile) {
          useStore.getState().hydrateFromCloud(cloudProfile)
          if (cloudProfile.displayName) {
            setDisplayName(cloudProfile.displayName)
          }
        }
      })
      .catch(() => {})
  }, [hasEnteredRoom])

  // Debounced Auto-Sync Explorer Progress to Supabase
  useEffect(() => {
    if (!hasEnteredRoom || !cloudEnabled || !visitorId) return
    const timer = setTimeout(() => {
      import('../../services/dataService')
        .then(({ dataService }) => {
          dataService.syncCloudProfile(visitorId, {
            displayName,
            xp,
            discoveredIds,
            collectedIds,
            collectedShards,
            unlockedTrophies,
            completedQuestIds,
            unlockedAchievements,
            holoBlueprintUnlocked,
            roomAwakened,
            avatarFlannel,
            avatarAccessory,
            rugTheme,
            bestSpeedrunMs,
          })
        })
        .catch(() => {})
    }, 4000)
    return () => clearTimeout(timer)
  }, [
    hasEnteredRoom,
    cloudEnabled,
    visitorId,
    displayName,
    xp,
    discoveredIds,
    collectedIds,
    collectedShards,
    unlockedTrophies,
    completedQuestIds,
    unlockedAchievements,
    holoBlueprintUnlocked,
    roomAwakened,
    avatarFlannel,
    avatarAccessory,
    rugTheme,
    bestSpeedrunMs,
  ])

  // Live Speedrun Timer Ticker (10 Hz while active)
  useEffect(() => {
    if (!speedrunActive) {
      setElapsedMs(0)
      return
    }
    const interval = setInterval(() => {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
      setElapsedMs(Math.max(0, now - speedrunStartTime))
    }, 100)
    return () => clearInterval(interval)
  }, [speedrunActive, speedrunStartTime])

  if (!hasEnteredRoom || showWelcome || activePanel !== null || showPhotoMode) {
    return null
  }

  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const isDark =
    isNightMode || activePreset === 'rainy' || activePreset === 'sunset' || activePreset === 'aurora'

  const handleEmote = (emoji) => {
    emitSound('charHappy')
    import('../../services/realtimeService')
      .then(({ realtimeService }) => {
        realtimeService.broadcastEmote(emoji, playerState.position.x, playerState.position.z)
      })
      .catch(() => {
        eventBus.emit(APP_EVENTS.SOCIAL_EMOTE, {
          emoji,
          x: playerState.position.x,
          z: playerState.position.z,
          isSelf: true,
        })
      })
  }

  const handleManualSync = async () => {
    emitSound('click')
    try {
      const { dataService, setVisitorName } = await import('../../services/dataService')
      const cleanName = setVisitorName(displayName)
      setDisplayName(cleanName)
      await dataService.syncCloudProfile(visitorId, {
        displayName: cleanName,
        xp,
        discoveredIds,
        collectedIds,
        collectedShards,
        unlockedTrophies,
        completedQuestIds,
        unlockedAchievements,
        holoBlueprintUnlocked,
        roomAwakened,
        avatarFlannel,
        avatarAccessory,
        rugTheme,
        bestSpeedrunMs,
      })
      const freshStats = await dataService.getRoomStats()
      if (freshStats) {
        useStore.getState().setCloudMeta({ roomStats: freshStats })
      }
      setSyncDone(true)
      setTimeout(() => setSyncDone(false), 2000)
    } catch {}
  }

  const handleCopyId = () => {
    if (!visitorId) return
    emitSound('click')
    navigator.clipboard?.writeText(visitorId).catch(() => {})
    setCopiedId(true)
    setTimeout(() => setCopiedId(false), 1800)
  }

  const statusLabel =
    cloudStatus === 'live'
      ? `${t('game.social.live')} • ${onlineCount}`
      : cloudStatus === 'connecting'
        ? t('game.social.connecting')
        : t('game.social.local')

  return (
    <>
      {speedrunActive && (
        <div className="social-speedrun-bar">
          <Timer size={15} color="#fbbf24" />
          <span>{formatDuration(elapsedMs)}</span>
          <span style={{ color: '#38bdf8' }}>
            💎 {collectedIds.length}/{HIDDEN_COLLECTIBLES.length}
          </span>
          <button
            type="button"
            className="social-speedrun-cancel"
            onClick={cancelSpeedrun}
            title={t('game.speedrun.cancel')}
          >
            <X size={12} />
          </button>
        </div>
      )}

      {panelOpen && (
        <div className={`social-popover ${isDark ? 'dark' : ''}`}>
          <div className="social-popover-head">
            <span>{t('game.social.panel_title')}</span>
            <span className={`social-badge ${cloudEnabled ? 'live' : ''}`}>
              {cloudEnabled ? <Cloud size={12} /> : <CloudOff size={12} />}
              <span>{cloudEnabled ? t('game.social.cloud_connected') : t('game.social.cloud_offline')}</span>
            </span>
          </div>

          {!cloudEnabled && (
            <div style={{ fontSize: 11, opacity: 0.72, lineHeight: 1.4 }}>
              {t('game.social.cloud_env_hint')}
            </div>
          )}

          <div className="social-field-row">
            <input
              type="text"
              className="social-input"
              maxLength={24}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={t('game.social.name_placeholder')}
            />
            <button type="button" className="social-action-sm" onClick={handleManualSync}>
              {syncDone ? <Check size={13} /> : <RefreshCw size={13} />}
              <span>{syncDone ? t('game.social.synced') : t('game.social.sync_now')}</span>
            </button>
          </div>

          {visitorId && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11 }}>
              <span style={{ opacity: 0.75 }}>
                {t('game.social.sync_id_label')}: <strong>{visitorId}</strong>
              </span>
              <button
                type="button"
                onClick={handleCopyId}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#38bdf8',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                {copiedId ? <Check size={12} /> : <Copy size={12} />}
                <span>{t('game.social.copy_id')}</span>
              </button>
            </div>
          )}

          <div className="social-stats-grid">
            <div className="social-stat-box">
              <div className="social-stat-num">{roomStats?.totalVisits ?? 1}</div>
              <div className="social-stat-lbl">{t('game.social.stats_visits')}</div>
            </div>
            <div className="social-stat-box">
              <div className="social-stat-num">{roomStats?.totalCatPets ?? 0}</div>
              <div className="social-stat-lbl">{t('game.social.stats_pets')}</div>
            </div>
            <div className="social-stat-box">
              <div className="social-stat-num">{roomStats?.totalCipherSolves ?? 0}</div>
              <div className="social-stat-lbl">{t('game.social.stats_ciphers')}</div>
            </div>
          </div>

          <div className="social-btn-row">
            <button
              type="button"
              className="social-primary-btn"
              onClick={() => {
                setPanelOpen(false)
                startSpeedrun()
              }}
            >
              <Timer size={14} />
              <span>{t('game.speedrun.start_btn')}</span>
            </button>

            <button
              type="button"
              className="social-secondary-btn"
              onClick={() => {
                setPanelOpen(false)
                openLeaderboard('speedrun')
              }}
            >
              <Trophy size={14} />
              <span>{t('game.social.open_leaderboard')}</span>
            </button>
          </div>

          {bestSpeedrunMs && (
            <div style={{ fontSize: 11, textAlign: 'center', opacity: 0.78, fontWeight: 600 }}>
              ⏱️ {t('game.speedrun.best_label')}: {formatDuration(bestSpeedrunMs)}
            </div>
          )}
        </div>
      )}

      <div className={`social-dock-bar ${isDark ? 'dark' : ''}`}>
        <button
          type="button"
          className="social-status-btn"
          onClick={() => {
            emitSound('click')
            setPanelOpen((prev) => !prev)
          }}
        >
          <span className={`social-dot ${cloudStatus}`} />
          <span>{statusLabel}</span>
        </button>

        <div className="social-emote-row">
          {EMOTES.map((em) => (
            <button
              key={em}
              type="button"
              className="social-emote-btn"
              onClick={() => handleEmote(em)}
              title={em}
            >
              {em}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

export default memo(SocialDock)
