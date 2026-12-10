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
  Crosshair,
  Bot,
  SlidersHorizontal,
  Sparkles,
  Zap,
  CloudLightning,
  X,
  Film,
  Telescope,
  ArrowLeft,
  Users,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import { resumeAudioContext } from '../../utils/useSounds'
import { shouldHideRoomChrome, shouldHideBottomHints, getIsStudioDark } from '../../utils/uiLayoutState'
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

function GameHUD({ isTouchDevice = false, isCompactViewport = false }) {
  const { t } = useTranslation()
  const hideRoomChrome = useStore(shouldHideRoomChrome)
  const hideBottomHints = useStore(shouldHideBottomHints)
  const activeDialogue = useStore((state) => state.activeDialogue)
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const graphicsMode = useStore((state) => state.graphicsMode)
  const toggleGraphicsMode = useStore((state) => state.toggleGraphicsMode)
  const ambientAudioOn = useStore((state) => state.ambientAudioOn)
  const toggleAmbientAudio = useStore((state) => state.toggleAmbientAudio)
  const activeSpace = useStore((state) => state.activeSpace)
  const toggleBalconyWithTransition = useStore((state) => state.toggleBalconyWithTransition)
  const toggleDirectorMode = useStore((state) => state.toggleDirectorMode)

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
  const catLaserMode = useStore((state) => state.catLaserMode)
  const toggleCatLaserMode = useStore((state) => state.toggleCatLaserMode)
  const showAICompanion = useStore((state) => state.showAICompanion)
  const toggleAICompanion = useStore((state) => state.toggleAICompanion)
  const showSocialPanel = useStore((state) => state.showSocialPanel)
  const toggleSocialPanel = useStore((state) => state.toggleSocialPanel)
  const cloudStatus = useStore((state) => state.cloudStatus)

  const [selectedOrbId, setSelectedOrbId] = useState(null)
  const [showLegend, setShowLegend] = useState(true)
  const [toolsOpen, setToolsOpen] = useState(false)

  // Close secondary tools drawer if another floating studio panel opens
  useEffect(() => {
    if (showCustomizer || showAICompanion || showSocialPanel || hideRoomChrome || activeDialogue) {
      setToolsOpen(false)
    }
  }, [showCustomizer, showAICompanion, showSocialPanel, hideRoomChrome, activeDialogue])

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

  if (hideRoomChrome) {
    return null
  }

  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const isDark = getIsStudioDark(isNightMode, lightingPreset)
  const isCompactDock = isCompactViewport || isTouchDevice

  const rank = getExplorerRank(xp)
  const nextRank = getNextExplorerRank(xp)
  const xpProgress = nextRank
    ? Math.min(100, Math.round(((xp - rank.minXp) / Math.max(1, nextRank.minXp - rank.minXp)) * 100))
    : 100

  const nextChapter = STORY_CHAPTERS.find((c) => !collectedShards.includes(c.id))
  const inspectedChapter = STORY_CHAPTERS.find((c) => c.id === selectedOrbId) || null
  const anyFloatingOpen = showSocialPanel || showCustomizer || showAICompanion || toolsOpen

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
      {/* Top-Left Explorer Card + Integrated Story Constellation (Main Room Only) */}
      {activeSpace === 'room' && (
        <div className="game-top-left-stack">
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
            <div
              className="game-story-orbs-inline"
              onClick={(e) => e.stopPropagation()}
            >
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
                      boxShadow: isCollected || isAwakened ? `0 0 8px ${ch.color}` : undefined,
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
          </div>

          <div className="game-xp-bar-wrap">
            <div className="game-xp-bar-fill" style={{ width: `${xpProgress}%` }} />
          </div>
        </div>

        {inspectedChapter && (
          <div className={`game-formula-popover ${isDark ? 'dark' : ''}`}>
            <span>{t(`game.story.chapters.${inspectedChapter.id}.title`)}</span>
            <span className="game-formula-code">{inspectedChapter.formula} → ✦</span>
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
      )}

      {/* Top-Center Slim Mode Switcher (Room Apex Stays Unblocked, Main Room Only) */}
      {activeSpace === 'room' && (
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
        </div>
      )}

      {/* Right Unified Studio Capsule (4 Core Actions + Tools Drawer) */}
      <div className={`game-action-dock ${isDark ? 'dark' : ''}`}>
        {activeSpace === 'room' && !isCompactDock && (
          <button
            type="button"
            className="game-dock-btn"
            onClick={() => openJournal('codex')}
            title={t('game.hud.open_journal')}
          >
            <BookMarked size={17} />
            <span className="game-dock-key">J</span>
          </button>
        )}

        {isCompactDock && (
          <button
            type="button"
            className={`game-dock-btn ${showSocialPanel ? 'active' : ''}`}
            onClick={() => {
              emitSound('click')
              toggleSocialPanel()
            }}
            title={t('game.social.panel_title')}
            aria-label={t('game.social.panel_title')}
          >
            <Users size={16} />
            <span className={`game-dock-live-dot ${cloudStatus}`} />
          </button>
        )}

        <button
          type="button"
          className={`game-dock-btn ${showCustomizer ? 'active' : ''}`}
          onClick={toggleCustomizer}
          title={t('game.hud.customizer')}
        >
          <Palette size={17} />
        </button>

        <button
          type="button"
          className={`game-dock-btn ${showAICompanion ? 'active' : ''}`}
          onClick={toggleAICompanion}
          title={t('game.hud.ai_companion')}
        >
          <Bot size={17} />
        </button>

        <button
          type="button"
          className="game-dock-btn"
          onClick={openPhotoMode}
          title={t('game.hud.photo_mode')}
        >
          <Camera size={17} />
        </button>

        <span className="game-dock-sep" />

        <button
          type="button"
          className={`game-dock-btn ${toolsOpen ? 'active' : ''}`}
          onClick={() => {
            emitSound('click')
            setToolsOpen((prev) => !prev)
          }}
          title={t('game.hud.more_tools')}
        >
          <SlidersHorizontal size={17} />
        </button>
      </div>

      {/* Expandable Secondary Tools Drawer */}
      {toolsOpen && (
        <div className={`game-tools-drawer ${isDark ? 'dark' : ''}`}>
          <div className="game-tools-header">
            <div className="game-tools-title">{t('game.hud.more_tools')}</div>
            <button
              type="button"
              className="game-tools-close"
              onClick={() => setToolsOpen(false)}
              aria-label="Close tools"
            >
              <X size={14} />
            </button>
          </div>

          {activeSpace === 'room' && isCompactDock && (
            <button
              type="button"
              className="game-tool-row"
              onClick={() => {
                setToolsOpen(false)
                openJournal('codex')
              }}
            >
              <BookMarked size={15} />
              <span className="game-tool-label">{t('game.hud.open_journal')}</span>
            </button>
          )}

          <button
            type="button"
            className={`game-tool-row ${graphicsMode === 'high' ? 'active' : ''}`}
            onClick={toggleGraphicsMode}
          >
            {graphicsMode === 'high' ? <Sparkles size={15} /> : <Zap size={15} />}
            <span className="game-tool-label">{t(`game.hud.gfx_${graphicsMode}`)}</span>
          </button>

          <button
            type="button"
            className={`game-tool-row ${ambientAudioOn ? 'active' : ''}`}
            onClick={() => {
              resumeAudioContext()
              toggleAmbientAudio()
            }}
          >
            <CloudLightning size={15} />
            <span className="game-tool-label">{t('game.hud.ambient_audio')}</span>
          </button>

          <button
            type="button"
            className={`game-tool-row ${activeSpace === 'balcony' ? 'active' : ''}`}
            onClick={() => {
              setToolsOpen(false)
              toggleBalconyWithTransition()
            }}
          >
            <Telescope size={15} />
            <span className="game-tool-label">
              {activeSpace === 'balcony'
                ? t('game.balcony.return_room')
                : t('game.balcony.step_out')}
            </span>
          </button>

          <button
            type="button"
            className="game-tool-row"
            onClick={() => {
              setToolsOpen(false)
              toggleDirectorMode()
            }}
          >
            <Film size={15} />
            <span className="game-tool-label">{t('game.director.title')}</span>
          </button>

          {activeSpace === 'room' && gameMode === 'explore' && (
            <button
              type="button"
              className="game-tool-row"
              onClick={handleRadar}
            >
              <Radar size={15} />
              <span className="game-tool-label">{t('game.hud.radar_hint')}</span>
              {!isTouchDevice && <kbd className="game-kbd">Q</kbd>}
            </button>
          )}

          {activeSpace === 'room' && gameMode === 'explore' && (
            <button
              type="button"
              className={`game-tool-row ${cameraMode === 'follow' ? 'active' : ''}`}
              onClick={toggleCameraMode}
            >
              <Video size={15} />
              <span className="game-tool-label">{t(`game.hud.cam_${cameraMode}`)}</span>
              {!isTouchDevice && <kbd className="game-kbd">Tab</kbd>}
            </button>
          )}

          {activeSpace === 'room' && (
            <button
              type="button"
              className={`game-tool-row ${showMinimap ? 'active' : ''}`}
              onClick={toggleMinimap}
            >
              <MapIcon size={15} />
              <span className="game-tool-label">{t('game.hud.toggle_minimap')}</span>
              {!isTouchDevice && <kbd className="game-kbd">M</kbd>}
            </button>
          )}

          {activeSpace === 'room' && gameMode === 'explore' && (
            <button
              type="button"
              className={`game-tool-row ${catLaserMode ? 'active' : ''}`}
              onClick={toggleCatLaserMode}
            >
              <Crosshair size={15} />
              <span className="game-tool-label">{t('game.hud.cat_laser')}</span>
            </button>
          )}

          {activeSpace === 'room' && crownUnlocked && (
            <button
              type="button"
              className={`game-tool-row ${crownEquipped ? 'active' : ''}`}
              onClick={toggleCrown}
            >
              <Crown size={15} />
              <span className="game-tool-label">{t('game.hud.toggle_crown')}</span>
            </button>
          )}

          {activeSpace === 'room' && holoBlueprintUnlocked && (
            <button
              type="button"
              className={`game-tool-row ${holoBlueprintOn ? 'active' : ''}`}
              onClick={toggleHoloBlueprint}
            >
              <Layers size={15} />
              <span className="game-tool-label">{t('game.hud.holo_blueprint')}</span>
            </button>
          )}
        </div>
      )}

      {/* Active Balcony Banner with 1-Click Return */}
      {activeSpace === 'balcony' && (
        <div className={`game-balcony-banner ${isDark ? 'dark' : ''}`}>
          <Telescope size={14} className="game-balcony-icon" />
          <span>{t('game.balcony.banner_label')}</span>
          <button
            type="button"
            className="game-balcony-back"
            onClick={toggleBalconyWithTransition}
          >
            <ArrowLeft size={12} />
            <span>{t('game.balcony.return_room')}</span>
          </button>
        </div>
      )}

      {/* Fleeting Poetic Story Whisper */}
      {storyWhisper && (
        <div className={`game-story-whisper ${isDark ? 'dark' : ''}`}>
          <span>{storyWhisper.emoji}</span>
          <span>{t(storyWhisper.key)}</span>
        </div>
      )}

      {/* Bottom-Center Controls Legend (Auto-hides on move or open floating panel) */}
      {!isTouchDevice && activeSpace === 'room' && gameMode === 'explore' && showLegend && !anyFloatingOpen && !hideBottomHints && (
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
