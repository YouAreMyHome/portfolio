import { memo, useEffect, useState, useRef } from 'react'
import { Cloud, CloudOff, Copy, Check, Timer, Trophy, RefreshCw, X, Users, Navigation, Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import { HIDDEN_COLLECTIBLES, getExplorerRank } from '../../data/explorationData'
import playerState from '../../utils/playerState'
import { eventBus, APP_EVENTS, emitSound, emitGameWalkTo } from '../../utils/eventBus'
import { shouldHideRoomChrome, shouldHideBottomHints, getIsStudioDark } from '../../utils/uiLayoutState'
import './SocialDock.css'

const EMOTES = ['👋', '❤️', '✨', '🐱']
const FLANNEL_HEX = {
  navy: '#38bdf8',
  sage: '#4ade80',
  terracotta: '#fb923c',
  charcoal: '#94a3b8',
  lavender: '#c084fc',
}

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
  const hideRoomChrome = useStore(shouldHideRoomChrome)
  const hideBottomHints = useStore(shouldHideBottomHints)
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
  const wallTheme = useStore((state) => state.wallTheme)
  const deskLedTheme = useStore((state) => state.deskLedTheme)
  const catTheme = useStore((state) => state.catTheme)
  const visitingRoom = useStore((state) => state.visitingRoom)
  const exitVisitedRoom = useStore((state) => state.exitVisitedRoom)
  const showSocialPanel = useStore((state) => state.showSocialPanel)
  const toggleSocialPanel = useStore((state) => state.toggleSocialPanel)
  const closeSocialPanel = useStore((state) => state.closeSocialPanel)

  const [visitorId, setVisitorIdState] = useState('')
  const [displayName, setDisplayName] = useState('Explorer')
  const [cloudEnabled, setCloudEnabled] = useState(false)
  const [syncDone, setSyncDone] = useState(false)
  const [copiedId, setCopiedId] = useState(false)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [selectedVisitor, setSelectedVisitor] = useState(null)
  const [onlinePeers, setOnlinePeers] = useState([])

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

        // Check shareable room link (?visit=<visitor_id>&wall=...&led=...&cat=...)
        const params = new URLSearchParams(window.location.search)
        const visitId = params.get('visit')
        if (visitId && visitId !== id) {
          const hostProfile = await dataService.loadCloudProfile(visitId)
          useStore.getState().enterVisitedRoom({
            visitorId: visitId,
            displayName: hostProfile?.displayName || params.get('name') || visitId,
            wallTheme: hostProfile?.wallTheme || params.get('wall'),
            deskLedTheme: hostProfile?.deskLedTheme || params.get('led'),
            catTheme: hostProfile?.catTheme || params.get('cat'),
            rugTheme: hostProfile?.rugTheme || params.get('rug'),
            avatarFlannel: hostProfile?.avatarFlannel || params.get('flannel'),
            avatarAccessory: hostProfile?.avatarAccessory || params.get('acc'),
          })
        }
      })
      .catch(() => {})
  }, [hasEnteredRoom])

  // Debounced Auto-Sync Explorer Progress to Supabase
  useEffect(() => {
    if (!hasEnteredRoom || !cloudEnabled || !visitorId || visitingRoom) return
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
            wallTheme,
            deskLedTheme,
            catTheme,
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
    visitingRoom,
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
    wallTheme,
    deskLedTheme,
    catTheme,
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

  // Subscribe to Visitor Selection (from 3D Ghost click)
  useEffect(() => {
    const unsub = eventBus.on(APP_EVENTS.SOCIAL_VISITOR_SELECT, (ghost) => {
      setSelectedVisitor(ghost || null)
    })
    return unsub
  }, [])

  // Subscribe to Online Peers list when live or popover opened
  useEffect(() => {
    if (!hasEnteredRoom || (!showSocialPanel && cloudStatus !== 'live')) return
    let mounted = true
    let cleanupFn = null
    import('../../services/realtimeService')
      .then((mod) => {
        if (!mounted) return
        cleanupFn = mod.realtimeService.connect({
          onPeersChange: (list) => {
            if (mounted) setOnlinePeers(list || [])
          },
        })
      })
      .catch(() => {})
    return () => {
      mounted = false
      cleanupFn?.()
    }
  }, [hasEnteredRoom, showSocialPanel, cloudStatus])

  // Sync live Presence metadata when appearance / stats change
  useEffect(() => {
    if (!hasEnteredRoom || cloudStatus !== 'live') return
    const timer = setTimeout(() => {
      import('../../services/realtimeService')
        .then(({ realtimeService }) => {
          realtimeService.updatePresence({
            name: displayName,
            flannel: avatarFlannel,
            accessory: avatarAccessory,
            xp,
            relicsCount: collectedIds.length,
            bestSpeedrunMs,
          })
        })
        .catch(() => {})
    }, 1200)
    return () => clearTimeout(timer)
  }, [
    hasEnteredRoom,
    cloudStatus,
    displayName,
    avatarFlannel,
    avatarAccessory,
    xp,
    collectedIds.length,
    bestSpeedrunMs,
  ])

  if (hideRoomChrome) {
    return null
  }

  const isDark = getIsStudioDark(isNightMode, lightingPreset)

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
    if (visitingRoom) return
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
        wallTheme,
        deskLedTheme,
        catTheme,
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

  const handleGreetVisitor = (visitor) => {
    if (!visitor) return
    emitSound('charHappy')
    import('../../services/realtimeService')
      .then(({ realtimeService }) => {
        realtimeService.sendGreet(visitor.id, '👋', playerState.position.x, playerState.position.z)
      })
      .catch(() => {})
  }

  const handleWalkToVisitor = (visitor) => {
    if (!visitor) return
    emitSound('click')
    const tx = Math.max(-2.9, Math.min(2.9, (visitor.x ?? 0.95) + 0.55))
    const tz = Math.max(-2.9, Math.min(2.9, (visitor.z ?? 1.35) + 0.55))
    emitGameWalkTo({
      x: tx,
      z: tz,
      lookAt: [visitor.x ?? 0.95, 0.7, visitor.z ?? 1.35],
    })
    setSelectedVisitor(null)
  }

  const statusLabel =
    cloudStatus === 'live'
      ? `${t('game.social.live')} • ${onlineCount}`
      : cloudStatus === 'connecting'
        ? t('game.social.connecting')
        : t('game.social.local')

  return (
    <>
      {visitingRoom && (
        <div className={`social-visit-banner ${isDark ? 'dark' : ''}`}>
          <span>🏠 {t('game.social.visiting_banner', { name: visitingRoom.displayName })}</span>
          <button
            type="button"
            className="social-visit-exit"
            onClick={exitVisitedRoom}
          >
            {t('game.social.return_own_room')}
          </button>
        </div>
      )}

      {speedrunActive && (
        <div className={`social-speedrun-bar ${isDark ? 'dark' : ''}`}>
          <Timer size={15} color={isDark ? '#fbbf24' : '#b4532a'} />
          <span>{formatDuration(elapsedMs)}</span>
          <span style={{ color: isDark ? '#38bdf8' : '#0284c7' }}>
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

      {selectedVisitor && (
        <div className={`social-visitor-card ${isDark ? 'dark' : ''}`}>
          <div className="social-visitor-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <span
                className="social-dot"
                style={{
                  width: 10,
                  height: 10,
                  background: FLANNEL_HEX[selectedVisitor.flannel] || FLANNEL_HEX.navy,
                }}
              />
              <span style={{ fontWeight: 800, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {selectedVisitor.name || 'Explorer'}
              </span>
              <span className="social-badge">
                {getExplorerRank(selectedVisitor.xp || 0).badge}
              </span>
            </div>
            <button
              type="button"
              className="social-speedrun-cancel"
              style={{ background: 'rgba(148,163,184,0.18)', color: 'inherit' }}
              onClick={() => setSelectedVisitor(null)}
              aria-label="Close"
            >
              <X size={12} />
            </button>
          </div>

          <div className="social-visitor-stats">
            <div className="social-stat-box">
              <div className="social-stat-num">{selectedVisitor.xp || 0}</div>
              <div className="social-stat-lbl">{t('game.social.visitor_xp')}</div>
            </div>
            <div className="social-stat-box">
              <div className="social-stat-num">
                {selectedVisitor.relicsCount ?? 0}/{HIDDEN_COLLECTIBLES.length}
              </div>
              <div className="social-stat-lbl">{t('game.social.visitor_relics')}</div>
            </div>
            <div className="social-stat-box">
              <div className="social-stat-num">
                {typeof selectedVisitor.bestSpeedrunMs === 'number'
                  ? formatDuration(selectedVisitor.bestSpeedrunMs)
                  : '--:--'}
              </div>
              <div className="social-stat-lbl">{t('game.social.visitor_speedrun')}</div>
            </div>
          </div>

          <div className="social-btn-row">
            <button
              type="button"
              className="social-primary-btn"
              onClick={() => handleGreetVisitor(selectedVisitor)}
            >
              <Sparkles size={13} />
              <span>{t('game.social.visitor_greet')}</span>
            </button>
            <button
              type="button"
              className="social-secondary-btn"
              onClick={() => handleWalkToVisitor(selectedVisitor)}
            >
              <Navigation size={13} />
              <span>{t('game.social.visitor_walk_to')}</span>
            </button>
          </div>
        </div>
      )}

      {showSocialPanel && (
        <div className={`social-popover ${isDark ? 'dark' : ''}`}>
          <div className="social-popover-head">
            <span className="social-popover-title">{t('game.social.panel_title')}</span>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <span className={`social-badge ${cloudEnabled ? 'live' : ''}`}>
                {cloudEnabled ? <Cloud size={12} /> : <CloudOff size={12} />}
                <span>{cloudEnabled ? t('game.social.cloud_connected') : t('game.social.cloud_offline')}</span>
              </span>
              <button
                type="button"
                className="social-popover-close"
                onClick={closeSocialPanel}
                aria-label="Close"
              >
                <X size={13} />
              </button>
            </div>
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
                className="social-copy-btn"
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

          {onlinePeers.length > 0 && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 700, opacity: 0.78, marginBottom: 6 }}>
                <Users size={12} />
                <span>{t('game.social.online_peers')} ({onlinePeers.length})</span>
              </div>
              <div className="social-peer-list">
                {onlinePeers.map((peer) => (
                  <button
                    key={peer.id}
                    type="button"
                    className="social-peer-chip"
                    onClick={() => {
                      emitSound('click')
                      setSelectedVisitor(peer)
                      closeSocialPanel()
                    }}
                  >
                    <span
                      className="social-dot"
                      style={{ background: FLANNEL_HEX[peer.flannel] || FLANNEL_HEX.navy }}
                    />
                    <span>{peer.name || 'Explorer'}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="social-coop-tip">
            🤝 {t('game.social.coop_hint')}
          </div>

          <div className="social-popover-emotes">
            {EMOTES.map((em) => (
              <button
                key={`pop_${em}`}
                type="button"
                className="social-emote-btn"
                onClick={() => handleEmote(em)}
                title={em}
              >
                {em}
              </button>
            ))}
          </div>

          <div className="social-btn-row">
            <button
              type="button"
              className="social-primary-btn"
              onClick={() => {
                closeSocialPanel()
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
                closeSocialPanel()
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

      <div className={`social-dock-bar ${isDark ? 'dark' : ''} ${hideBottomHints && !showSocialPanel ? 'dock-hidden-compact' : ''}`}>
        <button
          type="button"
          className={`social-status-btn ${showSocialPanel ? 'active' : ''}`}
          onClick={toggleSocialPanel}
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
