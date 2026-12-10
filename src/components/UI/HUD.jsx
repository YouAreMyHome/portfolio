import { useEffect, useRef, useState } from 'react'
import {
  Volume2,
  VolumeX,
  Move,
  ZoomIn,
  MousePointer,
  Sun,
  Sunset,
  CloudRain,
  Moon,
  ChevronDown,
  CloudLightning,
  Sparkles,
  Zap,
  FileText,
  Search,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useStore from '../../store/useStore'
import { useSounds, useSoundStore, resumeAudioContext } from '../../utils/useSounds'
import { shouldHideRoomChrome, shouldHideBottomHints } from '../../utils/uiLayoutState'
import './HUD.css'

/**
 * HUD - Heads Up Display (Redesigned)
 * Clean, minimal HUD with only essential controls:
 * - Lighting presets
 * - Language toggle
 * - Sound toggle
 */
function HUD({ isTouchDevice = false }) {
  const hoveredObject = useStore((state) => state.hoveredObject)
  const isNightMode = useStore((state) => state.isNightMode)
  const isRecordPlaying = useStore((state) => state.isRecordPlaying)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const setLightingPreset = useStore((state) => state.setLightingPreset)
  const hasEnteredRoom = useStore((state) => state.hasEnteredRoom)
  const showWelcome = useStore((state) => state.showWelcome)
  const hideRoomChrome = useStore(shouldHideRoomChrome)
  const hideBottomHints = useStore(shouldHideBottomHints)
  const ambientAudioOn = useStore((state) => state.ambientAudioOn)
  const toggleAmbientAudio = useStore((state) => state.toggleAmbientAudio)
  const graphicsMode = useStore((state) => state.graphicsMode)
  const toggleGraphicsMode = useStore((state) => state.toggleGraphicsMode)
  const auroraUnlocked = useStore((state) => state.auroraUnlocked)
  const gameMode = useStore((state) => state.gameMode)
  const openQuickCV = useStore((state) => state.openQuickCV)
  const showQuickCV = useStore((state) => state.showQuickCV)
  const openCommandPalette = useStore((state) => state.openCommandPalette)
  const showCommandPalette = useStore((state) => state.showCommandPalette)

  const { isMuted, toggleMute } = useSoundStore()
  const { playHover, playClick } = useSounds()
  const prevHovered = useRef(null)
  const { t, i18n } = useTranslation()

  const [presetOpen, setPresetOpen] = useState(false)
  const [showHints, setShowHints] = useState(true)
  const [hintsFaded, setHintsFaded] = useState(false)
  const presetRef = useRef(null)

  // Auto fade desktop hints after 4.5s or on first user activity
  useEffect(() => {
    if (!hasEnteredRoom || showWelcome) return

    const fadeTimer = setTimeout(() => {
      setHintsFaded(true)
      setTimeout(() => setShowHints(false), 700)
    }, 4500)

    const handleUserActivity = () => {
      setHintsFaded(true)
      setTimeout(() => setShowHints(false), 700)
    }

    window.addEventListener('mousedown', handleUserActivity, { once: true })
    window.addEventListener('wheel', handleUserActivity, { once: true, passive: true })

    return () => {
      clearTimeout(fadeTimer)
      window.removeEventListener('mousedown', handleUserActivity)
      window.removeEventListener('wheel', handleUserActivity)
    }
  }, [hasEnteredRoom, showWelcome])

  const currentLang = (i18n.language || 'vi').startsWith('vi') ? 'vi' : 'en'
  const isVI = currentLang === 'vi'

  const toggleLanguage = () => {
    const next = isVI ? 'en' : 'vi'
    i18n.changeLanguage(next)
    playClick()
  }

  // Close preset dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (presetRef.current && !presetRef.current.contains(e.target)) {
        setPresetOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Play hover sound when hovering new object
  useEffect(() => {
    if (hoveredObject && hoveredObject !== prevHovered.current) {
      playHover()
    }
    prevHovered.current = hoveredObject
  }, [hoveredObject, playHover])

  const getHoverText = () => {
    switch (hoveredObject) {
      case 'person':
        return t('hud.hover.person', 'Chào chủ phòng 👋')
      case 'pc':
        return t('hud.hover.pc')
      case 'board':
        return t('hud.hover.board')
      case 'planboard':
        return t('hud.hover.planboard')
      case 'tv':
        return t('hud.hover.tv')
      case 'bed':
        return t('hud.hover.bed')
      case 'chair':
        return t('hud.hover.chair')
      case 'window':
        return isNightMode
          ? t('hud.hover.window_night')
          : t('hud.hover.window_day')
      case 'cat':
        return t('hud.hover.cat')
      case 'recordplayer':
        return isRecordPlaying
          ? t('hud.hover.record_playing')
          : t('hud.hover.record_idle')
      case 'clock':
        return t('hud.hover.clock')
      case 'books':
        return t('hud.hover.books')
      case 'polaroid':
        return t('hud.hover.polaroid')
      case 'lightswitch':
        return t('hud.hover.lightswitch')
      case 'githubboard':
        return t('hud.hover.githubboard')
      case 'balcony_mat':
        return t('hud.hover.balcony_mat')
      case 'balcony_return':
        return t('hud.hover.balcony_return')
      case 'balcony_telescope':
        return t('hud.hover.balcony_telescope')
      case 'balcony_lanterns':
        return t('hud.hover.balcony_lanterns')
      case 'balcony_windchime':
        return t('hud.hover.balcony_windchime')
      default:
        return null
    }
  }

  const hoverText = getHoverText()
  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const isDark = isNightMode || activePreset === 'rainy' || activePreset === 'sunset' || activePreset === 'aurora'

  const presetList = [
    { id: 'morning', label: t('hud.preset.morning', 'Morning'), emoji: '☀️', icon: Sun },
    { id: 'sunset', label: t('hud.preset.sunset', 'Sunset'), emoji: '🌇', icon: Sunset },
    { id: 'rainy', label: t('hud.preset.rainy', 'Rainy'), emoji: '🌧️', icon: CloudRain },
    { id: 'night', label: t('hud.preset.night', 'Night'), emoji: '🌙', icon: Moon },
    ...(auroraUnlocked
      ? [{ id: 'aurora', label: t('game.story.aurora_label', 'Aurora'), emoji: '✨', icon: Sparkles }]
      : []),
  ]

  const currentPreset = presetList.find((p) => p.id === activePreset) || presetList[0]

  if (hideRoomChrome) return null

  return (
    <>
      {/* Hover tooltip */}
      {hoverText && !hideBottomHints && (
        <div className={`hud-tooltip ${isDark ? 'dark' : ''}`}>
          <span className="hud-tooltip-dot" />
          {hoverText}
        </div>
      )}

      {/* Top-right unified Studio capsule */}
      <div className={`hud-controls ${isDark ? 'dark' : ''}`}>
        <div className="hud-pill-group">
          {/* Quick-CV 2D Mode (1-click for recruiters) */}
          <button
            className={`hud-btn hud-cv-btn ${showQuickCV ? 'active' : ''}`}
            onClick={openQuickCV}
            title={t('game.quickcv.hud_tooltip')}
            aria-label={t('game.quickcv.title')}
          >
            <FileText size={14} />
            <span>CV</span>
          </button>

          {/* Command Palette (Ctrl+K) */}
          <button
            className={`hud-btn hud-cmd-btn ${showCommandPalette ? 'active' : ''}`}
            onClick={openCommandPalette}
            title={t('game.palette.hud_tooltip')}
            aria-label={t('game.palette.aria_label')}
          >
            <Search size={14} />
            <kbd className="hud-kbd">Ctrl K</kbd>
          </button>

          <span className="hud-divider hud-desktop-only" />

          {/* Graphics Quality Toggle (Smooth 60 FPS vs High Bloom) */}
          <button
            className={`hud-btn hud-desktop-only ${graphicsMode === 'high' ? 'active' : ''}`}
            onClick={toggleGraphicsMode}
            title={t(`game.hud.gfx_${graphicsMode}`)}
            aria-label="Toggle graphics quality"
          >
            {graphicsMode === 'high' ? <Sparkles size={15} /> : <Zap size={15} />}
          </button>

          {/* Ambient Soundscape toggle */}
          <button
            className={`hud-btn hud-desktop-only ${ambientAudioOn ? 'active' : ''}`}
            onClick={() => {
              resumeAudioContext()
              toggleAmbientAudio()
            }}
            title={t('game.hud.ambient_audio')}
            aria-label="Toggle ambient audio"
          >
            <CloudLightning size={15} />
          </button>

          <span className="hud-divider" />

          {/* Ambient Preset Picker */}
          <div className="hud-preset-wrapper" ref={presetRef}>
            <button
              className={`hud-btn hud-preset-trigger ${presetOpen ? 'active' : ''}`}
              onClick={() => {
                playClick()
                setPresetOpen(!presetOpen)
              }}
              aria-label="Change lighting"
              title={currentPreset.label}
            >
              <currentPreset.icon size={15} />
              <ChevronDown size={11} className={`hud-chevron ${presetOpen ? 'open' : ''}`} />
            </button>

            {presetOpen && (
              <div className="hud-preset-dropdown">
                {presetList.map((p) => {
                  const Icon = p.icon
                  const isActive = activePreset === p.id
                  return (
                    <button
                      key={p.id}
                      className={`hud-preset-item ${isActive ? 'active' : ''}`}
                      onClick={() => {
                        playClick()
                        setLightingPreset(p.id)
                        setPresetOpen(false)
                      }}
                    >
                      <Icon size={14} />
                      <span>{p.label}</span>
                      {isActive && <span className="hud-preset-check">✓</span>}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <span className="hud-divider" />

          {/* Language toggle */}
          <button
            className="hud-btn hud-lang"
            onClick={toggleLanguage}
            title={isVI ? 'Switch to English' : 'Chuyển sang Tiếng Việt'}
            aria-label="Toggle language"
          >
            <span className="hud-lang-code">{isVI ? 'VI' : 'EN'}</span>
          </button>

          {/* Sound toggle */}
          <button
            className="hud-btn hud-sound"
            onClick={() => {
              playClick()
              toggleMute()
            }}
            title={isMuted ? t('hud.sound.on') : t('hud.sound.off')}
            aria-label="Toggle sound"
          >
            {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
        </div>
      </div>

      {/* Bottom-left instructions — desktop non-explore fallback, auto-fades */}
      {!isTouchDevice && showHints && gameMode !== 'explore' && !hideBottomHints && (
        <div className={`hud-hints ${isDark ? 'dark' : ''} ${hintsFaded ? 'fade-out' : ''}`}>
          <div className="hud-hint">
            <Move size={12} />
            <span>{t('hud.instructions.drag')}</span>
          </div>
          <div className="hud-hint">
            <ZoomIn size={12} />
            <span>{t('hud.instructions.scroll')}</span>
          </div>
          <div className="hud-hint">
            <MousePointer size={12} />
            <span>{t('hud.instructions.click')}</span>
          </div>
        </div>
      )}
    </>
  )
}

export default HUD
