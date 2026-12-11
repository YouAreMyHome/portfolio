import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Search,
  FileText,
  Route,
  FolderGit2,
  Cpu,
  User,
  Mail,
  BookOpen,
  Monitor,
  Kanban,
  StickyNote,
  Navigation,
  Sun,
  Sunset,
  CloudRain,
  Moon,
  Sparkles,
  Flower2,
  Leaf,
  Snowflake,
  Palette,
  Bot,
  Users,
  BookMarked,
  Camera,
  Trophy,
  Timer,
  Crosshair,
  Radar,
  Map,
  Video,
  Disc3,
  Globe,
  Volume2,
  CloudLightning,
  Zap,
  CornerDownLeft,
  Music,
  Telescope,
  Film,
  Sliders,
} from 'lucide-react'
import useStore from '../../store/useStore'
import { LANDMARK_MAP } from '../../data/explorationData'
import { emitGameWalkTo, emitRadarPulse, emitSound, requestOSApp } from '../../utils/eventBus'
import { triggerRadarPulse } from '../../utils/playerState'
import { useSoundStore } from '../../utils/useSounds'
import { useFocusTrap } from '../../utils/useFocusTrap'
import './CommandPalette.css'

function normalizeSearch(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
}

export default function CommandPalette() {
  const showCommandPalette = useStore((state) => state.showCommandPalette)
  const closeCommandPalette = useStore((state) => state.closeCommandPalette)
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const auroraUnlocked = useStore((state) => state.auroraUnlocked)
  const seasonTheme = useStore((state) => state.seasonTheme)
  const catLaserMode = useStore((state) => state.catLaserMode)
  const showMinimap = useStore((state) => state.showMinimap)
  const cameraMode = useStore((state) => state.cameraMode)
  const ambientAudioOn = useStore((state) => state.ambientAudioOn)
  const graphicsMode = useStore((state) => state.graphicsMode)
  const activeSpace = useStore((state) => state.activeSpace)
  const { isMuted, toggleMute } = useSoundStore()
  const { t, i18n } = useTranslation()

  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef(null)
  const itemRefs = useRef([])
  const dialogRef = useRef(null)
  useFocusTrap(dialogRef, showCommandPalette)

  useEffect(() => {
    if (!showCommandPalette) return
    setQuery('')
    setActiveIndex(0)
    const timer = setTimeout(() => {
      inputRef.current?.focus()
    }, 20)
    return () => clearTimeout(timer)
  }, [showCommandPalette])

  const currentLang = (i18n.language || 'vi').startsWith('en') ? 'en' : 'vi'
  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'

  const commands = useMemo(() => {
    const store = useStore.getState()

    const walkLandmark = (id) => {
      const lm = LANDMARK_MAP[id]
      if (!lm) return
      const s = useStore.getState()
      if (s.gameMode !== 'explore') {
        s.setGameMode('explore')
      }
      emitSound('click')
      emitGameWalkTo({
        x: lm.standPos[0],
        z: lm.standPos[1],
        lookAt: lm.lookAt,
      })
    }

    const walkIds = [
      'pc',
      'tv',
      'cat',
      'books',
      'bed',
      'recordplayer',
      'planboard',
      'polaroid',
      'window',
    ]

    const portfolioGroup = [
      {
        id: 'cv-2d',
        group: 'portfolio',
        icon: FileText,
        title: t('game.palette.cmd.cv_title'),
        subtitle: t('game.palette.cmd.cv_sub'),
        keywords: 'cv resume pdf recruiter 2d print',
        badge: t('game.palette.badge_featured'),
        action: () => store.openQuickCV(),
      },
      {
        id: 'tour-express',
        group: 'portfolio',
        icon: Route,
        title: t('game.palette.cmd.express_tour_title'),
        subtitle: t('game.palette.cmd.express_tour_sub'),
        keywords: 'express tour 60s recruiter nhanh tham quan',
        badge: '60s',
        action: () => store.startExpressTour(),
      },
      {
        id: 'panel-projects',
        group: 'portfolio',
        icon: FolderGit2,
        title: t('game.palette.cmd.projects_title'),
        subtitle: t('game.palette.cmd.projects_sub'),
        keywords: 'projects du an workstation code github',
        action: () => store.setActivePanel('projects'),
      },
      {
        id: 'panel-skills',
        group: 'portfolio',
        icon: Cpu,
        title: t('game.palette.cmd.skills_title'),
        subtitle: t('game.palette.cmd.skills_sub'),
        keywords: 'skills ky nang react nodejs threejs stack',
        action: () => store.setActivePanel('skills'),
      },
      {
        id: 'panel-about',
        group: 'portfolio',
        icon: User,
        title: t('game.palette.cmd.about_title'),
        subtitle: t('game.palette.cmd.about_sub'),
        keywords: 'about gioi thieu bio nghia huflit',
        action: () => store.setActivePanel('about'),
      },
      {
        id: 'panel-contact',
        group: 'portfolio',
        icon: Mail,
        title: t('game.palette.cmd.contact_title'),
        subtitle: t('game.palette.cmd.contact_sub'),
        keywords: 'contact lien he email hire',
        action: () => store.setActivePanel('contact'),
      },
      {
        id: 'panel-books',
        group: 'portfolio',
        icon: BookOpen,
        title: t('game.palette.cmd.books_title'),
        subtitle: t('game.palette.cmd.books_sub'),
        keywords: 'books sach reading blog shelf',
        action: () => store.setActivePanel('blog'),
      },
      {
        id: 'open-os',
        group: 'portfolio',
        icon: Monitor,
        title: t('game.palette.cmd.os_title'),
        subtitle: t('game.palette.cmd.os_sub'),
        keywords: 'portfolioos widow 11 pro max windows desktop terminal nova42 build os',
        action: () => store.setShowPortfolioOS(true),
      },
      {
        id: 'open-admin',
        group: 'portfolio',
        icon: Sliders,
        title: t('game.palette.cmd.admin_title'),
        subtitle: t('game.palette.cmd.admin_sub'),
        keywords: 'admin cms dashboard manage settings widow 11 pro max quan tri',
        action: () => store.openAdmin(),
      },
      {
        id: 'open-codelab',
        group: 'portfolio',
        icon: Cpu,
        title: t('game.palette.cmd.codelab_title'),
        subtitle: t('game.palette.cmd.codelab_sub'),
        keywords: 'codelab astar pathfinding sort quicksort visualizer algorithm',
        action: () => {
          requestOSApp('codelab')
          store.setShowPortfolioOS(true)
        },
      },
      {
        id: 'open-beatmaker',
        group: 'portfolio',
        icon: Music,
        title: t('game.palette.cmd.beatmaker_title'),
        subtitle: t('game.palette.cmd.beatmaker_sub'),
        keywords: 'lofi beat maker synth sequencer drum machine web audio',
        action: () => {
          requestOSApp('beatmaker')
          store.setShowPortfolioOS(true)
        },
      },
      {
        id: 'open-kanban',
        group: 'portfolio',
        icon: Kanban,
        title: t('game.palette.cmd.kanban_title'),
        subtitle: t('game.palette.cmd.kanban_sub'),
        keywords: 'kanban board roadmap tasks ke hoach',
        action: () => store.toggleKanbanBoard(),
      },
      {
        id: 'open-guestbook',
        group: 'portfolio',
        icon: StickyNote,
        title: t('game.palette.cmd.guestbook_title'),
        subtitle: t('game.palette.cmd.guestbook_sub'),
        keywords: 'guestbook so luu niem notes comment',
        action: () => store.openGuestbook(),
      },
    ]

    const walkGroup = walkIds
      .filter((id) => Boolean(LANDMARK_MAP[id]))
      .map((id) => ({
        id: `walk-${id}`,
        group: 'walk',
        icon: Navigation,
        title: `${t('game.palette.walk_prefix')} ${t(`game.landmarks.${id}.title`)}`,
        subtitle: t(`game.landmarks.${id}.subtitle`),
        keywords: `walk di toi jump ${id} ${t(`game.landmarks.${id}.title`)}`,
        action: () => walkLandmark(id),
      }))

    const atmosphereGroup = [
      {
        id: 'preset-morning',
        group: 'atmosphere',
        icon: Sun,
        title: t('hud.preset.morning', 'Morning'),
        subtitle: t('game.palette.cmd.lighting_sub'),
        keywords: 'morning sang light weather preset',
        active: activePreset === 'morning',
        action: () => store.setLightingPreset('morning'),
      },
      {
        id: 'preset-sunset',
        group: 'atmosphere',
        icon: Sunset,
        title: t('hud.preset.sunset', 'Sunset'),
        subtitle: t('game.palette.cmd.lighting_sub'),
        keywords: 'sunset hoang hon chieu weather preset',
        active: activePreset === 'sunset',
        action: () => store.setLightingPreset('sunset'),
      },
      {
        id: 'preset-rainy',
        group: 'atmosphere',
        icon: CloudRain,
        title: t('hud.preset.rainy', 'Rainy'),
        subtitle: t('game.palette.cmd.lighting_sub'),
        keywords: 'rainy mua weather preset',
        active: activePreset === 'rainy',
        action: () => store.setLightingPreset('rainy'),
      },
      {
        id: 'preset-night',
        group: 'atmosphere',
        icon: Moon,
        title: t('hud.preset.night', 'Night'),
        subtitle: t('game.palette.cmd.lighting_sub'),
        keywords: 'night dem dark weather preset',
        active: activePreset === 'night',
        action: () => store.setLightingPreset('night'),
      },
      ...(auroraUnlocked
        ? [
            {
              id: 'preset-aurora',
              group: 'atmosphere',
              icon: Sparkles,
              title: t('game.story.aurora_label', 'Aurora'),
              subtitle: t('game.palette.cmd.lighting_sub'),
              keywords: 'aurora cuc quang secret preset',
              active: activePreset === 'aurora',
              action: () => store.setLightingPreset('aurora'),
            },
          ]
        : []),
      {
        id: 'season-auto',
        group: 'atmosphere',
        icon: Sparkles,
        title: `${t('game.customizer.season')}: ${t('game.customizer.seasons.auto')}`,
        subtitle: t('game.palette.cmd.season_sub'),
        keywords: 'season mua auto',
        active: seasonTheme === 'auto',
        action: () => store.setSeasonTheme('auto'),
      },
      {
        id: 'season-spring',
        group: 'atmosphere',
        icon: Flower2,
        title: t('game.customizer.seasons.spring'),
        subtitle: t('game.palette.cmd.season_sub'),
        keywords: 'season mua xuan spring sakura hoa anh dao',
        active: seasonTheme === 'spring',
        action: () => store.setSeasonTheme('spring'),
      },
      {
        id: 'season-summer',
        group: 'atmosphere',
        icon: Sparkles,
        title: t('game.customizer.seasons.summer'),
        subtitle: t('game.palette.cmd.season_sub'),
        keywords: 'season mua he summer fireflies dom dom',
        active: seasonTheme === 'summer',
        action: () => store.setSeasonTheme('summer'),
      },
      {
        id: 'season-autumn',
        group: 'atmosphere',
        icon: Leaf,
        title: t('game.customizer.seasons.autumn'),
        subtitle: t('game.palette.cmd.season_sub'),
        keywords: 'season mua thu autumn leaves la roi',
        active: seasonTheme === 'autumn',
        action: () => store.setSeasonTheme('autumn'),
      },
      {
        id: 'season-winter',
        group: 'atmosphere',
        icon: Snowflake,
        title: t('game.customizer.seasons.winter'),
        subtitle: t('game.palette.cmd.season_sub'),
        keywords: 'season mua dong winter snow tuyet',
        active: seasonTheme === 'winter',
        action: () => store.setSeasonTheme('winter'),
      },
    ]

    const toolsGroup = [
      {
        id: 'tool-customizer',
        group: 'tools',
        icon: Palette,
        title: t('game.customizer.title'),
        subtitle: t('game.palette.cmd.customizer_sub'),
        keywords: 'studio style tuy bien wall flannel rug cat led',
        action: () => store.openCustomizer(),
      },
      {
        id: 'tool-ai',
        group: 'tools',
        icon: Bot,
        title: t('game.ai.title'),
        subtitle: t('game.palette.cmd.ai_sub'),
        keywords: 'ai assistant companion chat tro ly',
        action: () => store.openAICompanion(),
      },
      {
        id: 'tool-social',
        group: 'tools',
        icon: Users,
        title: t('game.social.panel_title'),
        subtitle: t('game.palette.cmd.social_sub'),
        keywords: 'social lounge multiplayer friends room online',
        action: () => store.openSocialPanel(),
      },
      {
        id: 'tool-journal',
        group: 'tools',
        icon: BookMarked,
        title: t('game.journal.title'),
        subtitle: t('game.palette.cmd.journal_sub'),
        keywords: 'journal nhat ky quests relics achievements j',
        shortcut: 'J',
        action: () => store.openJournal('codex'),
      },
      {
        id: 'tool-photo',
        group: 'tools',
        icon: Camera,
        title: t('game.palette.cmd.photo_title'),
        subtitle: t('game.palette.cmd.photo_sub'),
        keywords: 'photo mode chup anh polaroid snapshot',
        action: () => store.openPhotoMode(),
      },
      {
        id: 'tool-leaderboard',
        group: 'tools',
        icon: Trophy,
        title: t('game.social.open_leaderboard'),
        subtitle: t('game.palette.cmd.leaderboard_sub'),
        keywords: 'leaderboard bang xep hang score arcade speedrun',
        action: () => store.openLeaderboard('snake'),
      },
      {
        id: 'tool-speedrun',
        group: 'tools',
        icon: Timer,
        title: t('game.speedrun.start_btn'),
        subtitle: t('game.palette.cmd.speedrun_sub'),
        keywords: 'speedrun dua 8 ky vat timer',
        action: () => store.startSpeedrun(),
      },
      {
        id: 'toggle-balcony',
        group: 'tools',
        icon: Telescope,
        title: t('game.palette.cmd.balcony_title'),
        subtitle: t('game.palette.cmd.balcony_sub'),
        keywords: 'balcony ban cong telescope rooftop view outside',
        action: () => store.toggleBalconyWithTransition(),
      },
      {
        id: 'open-director',
        group: 'tools',
        icon: Film,
        title: t('game.palette.cmd.director_title'),
        subtitle: t('game.palette.cmd.director_sub'),
        keywords: 'camera director showcase auto orbit record 16:9 9:16 cover png',
        action: () => store.toggleDirectorMode(),
      },
      {
        id: 'tool-laser',
        group: 'tools',
        icon: Crosshair,
        title: t('game.palette.cmd.laser_title'),
        subtitle: t('game.palette.cmd.laser_sub'),
        keywords: 'laser cat toy meo duoi den',
        active: catLaserMode,
        action: () => store.toggleCatLaserMode(),
      },
      {
        id: 'tool-radar',
        group: 'tools',
        icon: Radar,
        title: t('game.palette.cmd.radar_title'),
        subtitle: t('game.palette.cmd.radar_sub'),
        keywords: 'radar q ping relics rune',
        shortcut: 'Q',
        action: () => {
          triggerRadarPulse()
          emitRadarPulse()
          emitSound('radarPing')
        },
      },
      {
        id: 'tool-minimap',
        group: 'tools',
        icon: Map,
        title: t('game.palette.cmd.minimap_title'),
        subtitle: t('game.palette.cmd.minimap_sub'),
        keywords: 'minimap ban do nho m',
        shortcut: 'M',
        active: showMinimap,
        action: () => store.toggleMinimap(),
      },
      {
        id: 'tool-camera',
        group: 'tools',
        icon: Video,
        title: t('game.palette.cmd.camera_title'),
        subtitle: `${cameraMode === 'follow' ? 'Follow' : 'Overview'}`,
        keywords: 'camera tab follow overview view',
        shortcut: 'Tab',
        action: () => store.toggleCameraMode(),
      },
      {
        id: 'tool-music',
        group: 'tools',
        icon: Disc3,
        title: t('game.palette.cmd.music_title'),
        subtitle: t('game.palette.cmd.music_sub'),
        keywords: 'music lofi record player nhac',
        action: () => store.toggleRecordPlayer(),
      },
    ]

    const prefsGroup = [
      {
        id: 'pref-lang',
        group: 'prefs',
        icon: Globe,
        title: t('game.palette.cmd.lang_title'),
        subtitle: currentLang === 'vi' ? 'VI → EN' : 'EN → VI',
        keywords: 'language ngon ngu tieng viet english',
        action: () => {
          emitSound('click')
          i18n.changeLanguage(currentLang === 'vi' ? 'en' : 'vi')
        },
      },
      {
        id: 'pref-sound',
        group: 'prefs',
        icon: Volume2,
        title: t('game.palette.cmd.sound_title'),
        subtitle: isMuted ? t('hud.sound.on') : t('hud.sound.off'),
        keywords: 'sound mute audio am thanh',
        action: () => {
          emitSound('click')
          toggleMute()
        },
      },
      {
        id: 'pref-ambient',
        group: 'prefs',
        icon: CloudLightning,
        title: t('game.hud.ambient_audio'),
        subtitle: t('game.palette.cmd.ambient_sub'),
        keywords: 'ambient weather audio rain wind',
        active: ambientAudioOn,
        action: () => store.toggleAmbientAudio(),
      },
      {
        id: 'pref-gfx',
        group: 'prefs',
        icon: Zap,
        title: t('game.palette.cmd.gfx_title'),
        subtitle: t(`game.hud.gfx_${graphicsMode}`),
        keywords: 'graphics fps bloom quality performance do hoa',
        action: () => store.toggleGraphicsMode(),
      },
    ]

    const roomOnlyTools = new Set([
      'tool-journal',
      'tool-speedrun',
      'tool-laser',
      'tool-radar',
      'tool-minimap',
      'tool-camera',
    ])
    const isBalcony = activeSpace === 'balcony'

    return [
      ...portfolioGroup,
      ...(isBalcony ? [] : walkGroup),
      ...atmosphereGroup,
      ...(isBalcony ? toolsGroup.filter((cmd) => !roomOnlyTools.has(cmd.id)) : toolsGroup),
      ...prefsGroup,
    ]
  }, [
    t,
    i18n,
    currentLang,
    activePreset,
    activeSpace,
    auroraUnlocked,
    seasonTheme,
    catLaserMode,
    showMinimap,
    cameraMode,
    ambientAudioOn,
    graphicsMode,
    isMuted,
    toggleMute,
  ])

  const filtered = useMemo(() => {
    const q = normalizeSearch(query)
    if (!q) return commands
    return commands.filter((cmd) => {
      const hay = normalizeSearch(`${cmd.title} ${cmd.subtitle || ''} ${cmd.keywords || ''}`)
      return hay.includes(q)
    })
  }, [commands, query])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  useEffect(() => {
    const el = itemRefs.current[activeIndex]
    if (el) {
      el.scrollIntoView({ block: 'nearest' })
    }
  }, [activeIndex])

  if (!showCommandPalette) return null

  const activeIsDark =
    isNightMode ||
    activePreset === 'rainy' ||
    activePreset === 'sunset' ||
    activePreset === 'aurora'

  const executeCommand = (cmd) => {
    if (!cmd) return
    closeCommandPalette()
    cmd.action()
  }

  const handleKeyDown = (e) => {
    if (filtered.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((prev) => (prev + 1) % filtered.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      executeCommand(filtered[activeIndex])
    }
  }

  const groupLabels = {
    portfolio: t('game.palette.groups.portfolio'),
    walk: t('game.palette.groups.walk'),
    atmosphere: t('game.palette.groups.atmosphere'),
    tools: t('game.palette.groups.tools'),
    prefs: t('game.palette.groups.prefs'),
  }

  let lastGroup = null

  return (
    <div
      ref={dialogRef}
      className={`cmd-backdrop ${activeIsDark ? 'dark' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeCommandPalette()
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t('game.palette.aria_label')}
    >
      <div className="cmd-palette" onKeyDown={handleKeyDown}>
        <div className="cmd-search-row">
          <Search size={17} className="cmd-search-icon" />
          <input
            ref={inputRef}
            type="text"
            className="cmd-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('game.palette.placeholder')}
            aria-label={t('game.palette.placeholder')}
          />
          <kbd className="cmd-esc-chip" onClick={closeCommandPalette}>
            ESC
          </kbd>
        </div>

        <div className="cmd-list" role="listbox">
          {filtered.length === 0 ? (
            <div className="cmd-empty">{t('game.palette.empty')}</div>
          ) : (
            filtered.map((cmd, idx) => {
              const Icon = cmd.icon
              const showGroupHeader = cmd.group !== lastGroup
              lastGroup = cmd.group
              const isSelected = idx === activeIndex
              return (
                <div key={cmd.id}>
                  {showGroupHeader && (
                    <div className="cmd-group-label">{groupLabels[cmd.group]}</div>
                  )}
                  <button
                    ref={(el) => {
                      itemRefs.current[idx] = el
                    }}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`cmd-item ${isSelected ? 'selected' : ''}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => executeCommand(cmd)}
                  >
                    <span className="cmd-item-icon">
                      <Icon size={15} />
                    </span>
                    <span className="cmd-item-body">
                      <span className="cmd-item-title">{cmd.title}</span>
                      {cmd.subtitle && (
                        <span className="cmd-item-sub">{cmd.subtitle}</span>
                      )}
                    </span>
                    {cmd.badge && <span className="cmd-item-badge">{cmd.badge}</span>}
                    {cmd.active && <span className="cmd-item-active-dot" />}
                    {cmd.shortcut && <kbd className="cmd-item-kbd">{cmd.shortcut}</kbd>}
                  </button>
                </div>
              )
            })
          )}
        </div>

        <footer className="cmd-footer">
          <span className="cmd-footer-hint">
            <kbd>↑</kbd>
            <kbd>↓</kbd>
            <span>{t('game.palette.hint_navigate')}</span>
          </span>
          <span className="cmd-footer-hint">
            <CornerDownLeft size={12} />
            <span>{t('game.palette.hint_run')}</span>
          </span>
          <span className="cmd-footer-hint">
            <kbd>Ctrl K</kbd>
            <span>{t('game.palette.hint_toggle')}</span>
          </span>
        </footer>
      </div>
    </div>
  )
}
