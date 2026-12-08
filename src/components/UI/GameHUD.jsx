import { memo, useEffect, useState } from 'react'
import {
  Compass,
  Route,
  Eye,
  Radar,
  BookMarked,
  Map as MapIcon,
  Camera,
  Crown,
  Video,
  Palette,
  Layers,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import {
  ROOM_LANDMARKS,
  HIDDEN_COLLECTIBLES,
  STORY_CHAPTERS,
  LANDMARK_MAP,
  getExplorerRank,
  getNextExplorerRank,
} from '../../data/explorationData'
import playerState, { triggerRadarPulse } from '../../utils/playerState'
import { emitRadarPulse, emitSound, emitGameWalkTo } from '../../utils/eventBus'
import './GameHUD.css'

function GameHUD({ isTouchDevice = false }) {
  const { t } = useTranslation()
  const hasEnteredRoom = useStore((state) => state.hasEnteredRoom)
  const showWelcome = useStore((state) => state.showWelcome)
  const activePanel = useStore((state) => state.activePanel)
  const showPhotoMode = useStore((state) => state.showPhotoMode)
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)

  const gameMode = useStore((state) => state.gameMode)
  const setGameMode = useStore((state) => state.setGameMode)
  const cameraMode = useStore((state) => state.cameraMode)
  const toggleCameraMode = useStore((state) => state.toggleCameraMode)
  const discoveredIds = useStore((state) => state.discoveredIds)
  const collectedIds = useStore((state) => state.collectedIds)
  const collectedShards = useStore((state) => state.collectedShards)
  const awakenedShards = useStore((state) => state.awakenedShards)
  const storyWhisper = useStore((state) => state.storyWhisper)
  const clearStoryWhisper = useStore((state) => state.clearStoryWhisper)
  const xp = useStore((state) => state.xp)
  const showMinimap = useStore((state) => state.showMinimap)
  const toggleMinimap = useStore((state) => state.toggleMinimap)
  const openJournal = useStore((state) => state.openJournal)
  const openPhotoMode = useStore((state) => state.openPhotoMode)
  const crownUnlocked = useStore((state) => state.crownUnlocked)
  const crownEquipped = useStore((state) => state.crownEquipped)
  const toggleCrown = useStore((state) => state.toggleCrown)
  const showCustomizer = useStore((state) => state.showCustomizer)
  const toggleCustomizer = useStore((state) => state.toggleCustomizer)
  const holoBlueprintUnlocked = useStore((state) => state.holoBlueprintUnlocked)
  const holoBlueprintOn = useStore((state) => state.holoBlueprintOn)
  const toggleHoloBlueprint = useStore((state) => state.toggleHoloBlueprint)

  const [selectedOrbId, setSelectedOrbId] = useState(null)
  const [showLegend, setShowLegend] = useState(true)

  // Auto-dismiss poetic story whisper after 4.5s
  useEffect(() => {
    if (!storyWhisper) return
    const timer = setTimeout(() => {
      clearStoryWhisper()
    }, 4500)
    return () => clearTimeout(timer)
  }, [storyWhisper, clearStoryWhisper])

  // Auto-hide keyboard legend cleanly shortly after player starts moving
  useEffect(() => {
    if (!showLegend || isTouchDevice) return
    const checkMoved = () => {
      if (playerState.isMoving || playerState.clickPath.length > 0) {
        setTimeout(() => setShowLegend(false), 1500)
      }
    }
    const id = setInterval(checkMoved, 500)
    return () => clearInterval(id)
  }, [showLegend, isTouchDevice])

  if (!hasEnteredRoom || showWelcome || activePanel !== null || showPhotoMode) {
    return null
  }

  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const isDark =
    isNightMode || activePreset === 'rainy' || activePreset === 'sunset' || activePreset === 'aurora'

  const rank = getExplorerRank(xp)
  const nextRank = getNextExplorerRank(xp)
  const xpProgress = nextRank
    ? Math.min(100, Math.round(((xp - rank.minXp) / Math.max(1, nextRank.minXp - rank.minXp)) * 100))
    : 100

  const nextChapter = STORY_CHAPTERS.find((c) => !collectedShards.includes(c.id))
  const inspectedChapter = STORY_CHAPTERS.find((c) => c.id === selectedOrbId) || null

  const handleRadar = () => {
    triggerRadarPulse()
    emitRadarPulse()
    emitSound('radarPing')
  }

  const handleFollowFirefly = (ch) => {
    emitSound('fireflyChime')
    if (gameMode !== 'explore') setGameMode('explore')
    setSelectedOrbId(null)
    if (awakenedShards.includes(ch.id)) {
      emitGameWalkTo({ x: ch.shardPos[0], z: ch.shardPos[2] })
      return
    }
    if (activePreset !== ch.mood) {
      const winLm = LANDMARK_MAP.window
      if (winLm) emitGameWalkTo({ x: winLm.standPos[0], z: winLm.standPos[1], lookAt: winLm.lookAt })
      return
    }
    const clueLm = LANDMARK_MAP[ch.clueLandmark]
    if (clueLm) {
      emitGameWalkTo({ x: clueLm.standPos[0], z: clueLm.standPos[1], lookAt: clueLm.lookAt })
    }
  }

  return (
    <>
      {/* Top-Left Explorer Card */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => openJournal('codex')}
        onKeyDown={(e) => {
          if (e.key === 'Enter') openJournal('codex')
        }}
        className={`game-explorer-card ${isDark ? 'dark' : ''}`}
        title={t('game.hud.open_journal')}
      >
        <div className="game-card-top">
          <span className="game-card-title">{t('hud.title')}</span>
          <span className="game-rank-pill">
            <span>{rank.badge}</span>
            <span>{t(`game.ranks.${rank.id}`)}</span>
          </span>
        </div>

        <div className="game-stats-row">
          <span className="game-stat-chip">
            🧭 {discoveredIds.length}/{ROOM_LANDMARKS.length}
          </span>
          <span className="game-stat-chip">
            💎 {collectedIds.length}/{HIDDEN_COLLECTIBLES.length}
          </span>
          <span className="game-stat-chip">
            ✦ {collectedShards.length}/{STORY_CHAPTERS.length}
          </span>
        </div>

        <div className="game-xp-bar-wrap">
          <div className="game-xp-bar-fill" style={{ width: `${xpProgress}%` }} />
        </div>
      </div>

      {/* Top-Center Mode Switcher & 4-Orb Story Constellation */}
      <div className="game-center-stack">
        <div className={`game-mode-switcher ${isDark ? 'dark' : ''}`}>
          <button
            type="button"
            className={`game-mode-btn ${gameMode === 'explore' ? 'active' : ''}`}
            onClick={() => setGameMode('explore')}
          >
            <Compass size={14} />
            <span>{t('game.modes.explore')}</span>
          </button>
          <button
            type="button"
            className={`game-mode-btn ${gameMode === 'tour' ? 'active' : ''}`}
            onClick={() => setGameMode('tour')}
          >
            <Route size={14} />
            <span>{t('game.modes.tour')}</span>
          </button>
          <button
            type="button"
            className={`game-mode-btn ${gameMode === 'diorama' ? 'active' : ''}`}
            onClick={() => setGameMode('diorama')}
          >
            <Eye size={14} />
            <span>{t('game.modes.diorama')}</span>
          </button>
        </div>

        <div className={`game-story-orbs ${isDark ? 'dark' : ''}`}>
          {STORY_CHAPTERS.map((ch) => {
            const isCollected = collectedShards.includes(ch.id)
            const isAwakened = awakenedShards.includes(ch.id)
            const isNext = nextChapter?.id === ch.id
            return (
              <button
                key={ch.id}
                type="button"
                className={`game-orb-btn ${isCollected ? 'collected' : ''} ${isNext || isAwakened ? 'active' : ''}`}
                style={{
                  borderColor: isCollected || isAwakened || isNext ? ch.color : undefined,
                  boxShadow: isCollected || isAwakened ? `0 0 10px ${ch.color}` : undefined,
                }}
                onClick={() => {
                  emitSound('click')
                  setSelectedOrbId((prev) => (prev === ch.id ? null : ch.id))
                }}
                title={`${t(`game.story.chapters.${ch.id}.title`)} (${ch.formula})`}
              >
                {ch.emoji}
              </button>
            )
          })}
        </div>

        {inspectedChapter && (
          <div className="game-formula-popover">
            <span>{t(`game.story.chapters.${inspectedChapter.id}.title`)}</span>
            <span style={{ color: inspectedChapter.color }}>{inspectedChapter.formula} → ✦</span>
            {!collectedShards.includes(inspectedChapter.id) && (
              <button
                type="button"
                className="game-formula-go"
                onClick={() => handleFollowFirefly(inspectedChapter)}
              >
                {t('game.story.follow_firefly')}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Right Action Dock */}
      <div className={`game-action-dock ${isDark ? 'dark' : ''}`}>
        {gameMode === 'explore' && (
          <button
            type="button"
            className="game-dock-btn"
            onClick={handleRadar}
            title={t('game.hud.radar_hint')}
          >
            <Radar size={18} />
            {!isTouchDevice && <span className="game-dock-key">Q</span>}
          </button>
        )}

        {gameMode === 'explore' && (
          <button
            type="button"
            className={`game-dock-btn ${cameraMode === 'follow' ? 'active' : ''}`}
            onClick={toggleCameraMode}
            title={t(`game.hud.cam_${cameraMode}`)}
          >
            <Video size={18} />
            {!isTouchDevice && <span className="game-dock-key">Tab</span>}
          </button>
        )}

        <button
          type="button"
          className="game-dock-btn"
          onClick={() => openJournal('codex')}
          title={t('game.hud.open_journal')}
        >
          <BookMarked size={18} />
          {!isTouchDevice && <span className="game-dock-key">J</span>}
        </button>

        <button
          type="button"
          className={`game-dock-btn ${showMinimap ? 'active' : ''}`}
          onClick={toggleMinimap}
          title={t('game.hud.toggle_minimap')}
        >
          <MapIcon size={18} />
          {!isTouchDevice && <span className="game-dock-key">M</span>}
        </button>

        <button
          type="button"
          className={`game-dock-btn ${showCustomizer ? 'active' : ''}`}
          onClick={toggleCustomizer}
          title={t('game.hud.customizer')}
        >
          <Palette size={18} />
        </button>

        <button
          type="button"
          className="game-dock-btn"
          onClick={openPhotoMode}
          title={t('game.hud.photo_mode')}
        >
          <Camera size={18} />
        </button>

        {crownUnlocked && (
          <button
            type="button"
            className={`game-dock-btn ${crownEquipped ? 'active' : ''}`}
            onClick={toggleCrown}
            title={t('game.hud.toggle_crown')}
          >
            <Crown size={18} />
          </button>
        )}

        {holoBlueprintUnlocked && (
          <button
            type="button"
            className={`game-dock-btn ${holoBlueprintOn ? 'active' : ''}`}
            onClick={toggleHoloBlueprint}
            title={t('game.hud.holo_blueprint')}
          >
            <Layers size={18} />
          </button>
        )}
      </div>

      {/* Fleeting Poetic Story Whisper */}
      {storyWhisper && (
        <div className="game-story-whisper">
          <span>{storyWhisper.emoji}</span>
          <span>{t(storyWhisper.key)}</span>
        </div>
      )}

      {/* Desktop Controls Legend (auto-fades once player starts moving) */}
      {!isTouchDevice && gameMode === 'explore' && showLegend && (
        <div className={`game-controls-legend ${isDark ? 'dark' : ''}`}>
          <span>
            <span className="game-kbd">WASD</span> {t('game.hud.ctrl_move')}
          </span>
          <span>
            <span className="game-kbd">Shift</span> {t('game.hud.ctrl_run')}
          </span>
          <span>
            <span className="game-kbd">Space</span> {t('game.hud.ctrl_jump')}
          </span>
          <span>
            <span className="game-kbd">E</span> {t('game.hud.ctrl_interact')}
          </span>
          <span>{t('game.hud.ctrl_click_floor')}</span>
        </div>
      )}
    </>
  )
}

export default memo(GameHUD)
