/**
 * Widow 11 Pro Max - Full-Viewport Web OS Coordinator
 * Fluent 1-click desktop & responsive mobile launcher with centered taskbar,
 * Start Menu search, Quick Settings, true z-index window stack, resize, and Snap Layouts.
 */

import { useState, useCallback, useEffect, useRef, memo, useMemo, lazy, Suspense } from 'react'
import {
  Monitor,
  FolderOpen,
  Terminal,
  FileText,
  Trash2,
  Sliders,
  Power,
  Volume2,
  VolumeX,
  ArrowLeft,
  Tv,
  MessageSquare,
  Cpu,
  Music,
  Search,
  Sparkles,
  Eye,
  XCircle,
  Home,
  FileCheck2,
  BookOpen,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DESKTOP_ICONS, OS_NAME, OS_BUILD } from './osConfig'
import { personalInfo, projects as portfolioProjects } from '../../data/portfolio'
import useStore from '../../store/useStore'
import { useSoundStore } from '../../utils/useSounds'
import { eventBus, APP_EVENTS, emitSound, consumePendingOSApp } from '../../utils/eventBus'
import {
  WALLPAPERS,
  computeSnapRect,
  clampWindowBounds,
  bringWindowToFront,
  filterLauncherItems,
} from './windowManager'
import OSWindow from './OSWindow'
import TerminalApp from './apps/TerminalApp'
import SkillsApp from './apps/SkillsApp'
import ProjectsApp from './apps/ProjectsApp'
import AboutApp from './apps/AboutApp'
import RecycleApp from './apps/RecycleApp'
import BBSChatApp from './apps/BBSChatApp'
import CodeLabApp from './apps/CodeLabApp'
import LoFiBeatMakerApp from './apps/LoFiBeatMakerApp'
import './PortfolioOS.css'

const AdminApp = lazy(() => import('./apps/AdminApp'))

const APP_META = {
  skills: { title: 'System & Skills', icon: '▣', size: { width: 660, height: 470 } },
  projects: { title: 'My Projects', icon: '□', size: { width: 760, height: 500 } },
  terminal: { title: 'Terminal — nghia-shell', icon: '■', size: { width: 680, height: 440 } },
  about: { title: 'About Me', icon: '≡', size: { width: 620, height: 460 } },
  recycle: { title: 'Recycle Bin', icon: '✕', size: { width: 540, height: 390 } },
  bbs: { title: 'Room BBS — #lobby', icon: '💬', size: { width: 620, height: 440 } },
  codelab: { title: 'CodeLab — A* & Sort', icon: '⌘', size: { width: 720, height: 480 } },
  beatmaker: { title: 'Lo-Fi Studio', icon: '♫', size: { width: 720, height: 475 } },
  admin: { title: 'Admin CMS — Studio Control', icon: '⚙', size: { width: 1020, height: 640 } },
}

const ICON_COMPONENTS = {
  'my-computer': Monitor,
  'my-projects': FolderOpen,
  terminal: Terminal,
  'about-me': FileText,
  'recycle-bin': Trash2,
  'bbs-chat': MessageSquare,
  'code-lab': Cpu,
  'beat-maker': Music,
  'admin-console': Sliders,
}

function renderAppIcon(iconId, size = 22) {
  const IconComp = ICON_COMPONENTS[iconId] || FolderOpen
  return <IconComp size={size} />
}

function getViewportSize() {
  if (typeof window === 'undefined') return { width: 1280, height: 800 }
  return { width: window.innerWidth, height: window.innerHeight }
}

/**
 * PortfolioOSDesktop - Core Widow 11 Pro Max interactive desktop & mobile launcher
 */
export const PortfolioOSDesktop = memo(function PortfolioOSDesktop({
  onExit,
  onViewDesk,
  crtFilter = false,
  onToggleCrt,
}) {
  const { t } = useTranslation()
  const openQuickCV = useStore((state) => state.openQuickCV)
  const openGuestbook = useStore((state) => state.openGuestbook)
  const { isMuted, toggleMute } = useSoundStore()

  const [viewport, setViewport] = useState(getViewportSize)
  const isMobile = viewport.width <= 768

  const [windows, setWindows] = useState(() => {
    const vp = getViewportSize()
    if (vp.width <= 768) return []
    const rect = computeSnapRect('center', vp.width, vp.height, 56, APP_META.projects.size)
    return [
      {
        id: 'window-1',
        appId: 'projects',
        title: APP_META.projects.title,
        icon: APP_META.projects.icon,
        size: { width: rect.width, height: rect.height },
        position: { x: rect.x, y: rect.y },
        zIndex: 110,
        isMinimized: false,
        isMaximized: false,
        snapMode: null,
      },
    ]
  })

  const [activeWindowId, setActiveWindowId] = useState(() =>
    getViewportSize().width <= 768 ? null : 'window-1'
  )
  const [selectedIcon, setSelectedIcon] = useState(null)
  const [showStartMenu, setShowStartMenu] = useState(false)
  const [showQuickSettings, setShowQuickSettings] = useState(false)
  const [wallpaper, setWallpaper] = useState('bloom-midnight')
  const [searchQuery, setSearchQuery] = useState('')
  const [currentTime, setCurrentTime] = useState(() => new Date())

  const windowCounter = useRef(1)
  const startSearchInputRef = useRef(null)

  useEffect(() => {
    const onResize = () => setViewport(getViewportSize())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])

  const wallpaperCfg = WALLPAPERS[wallpaper] || WALLPAPERS['bloom-midnight']
  const isLightTheme = wallpaperCfg.theme === 'light'

  const openApp = useCallback(
    (appId) => {
      setShowStartMenu(false)
      setShowQuickSettings(false)
      setSearchQuery('')
      emitSound('click')

      if (appId === 'quickcv') {
        openQuickCV()
        return
      }
      if (appId === 'guestbook') {
        openGuestbook()
        return
      }

      const config = APP_META[appId]
      if (!config) return

      const vp = getViewportSize()
      setWindows((prev) => {
        const existing = prev.find((w) => w.appId === appId)
        if (existing) {
          setActiveWindowId(existing.id)
          return bringWindowToFront(prev, existing.id)
        }

        const rect = computeSnapRect('center', vp.width, vp.height, 56, config.size)
        const offset = (prev.length * 24) % 96
        const clamped = clampWindowBounds(
          { x: rect.x + offset - 24, y: Math.max(12, rect.y + offset - 24) },
          { width: rect.width, height: rect.height },
          vp.width,
          vp.height,
          56
        )

        let maxZ = 109
        for (let i = 0; i < prev.length; i++) {
          if ((prev[i].zIndex || 100) > maxZ) maxZ = prev[i].zIndex
        }

        const nextWin = {
          id: `window-${++windowCounter.current}`,
          appId,
          title: config.title,
          icon: config.icon,
          size: { width: clamped.width, height: clamped.height },
          position: { x: clamped.x, y: clamped.y },
          zIndex: maxZ + 1,
          isMinimized: false,
          isMaximized: false,
          snapMode: null,
        }
        setActiveWindowId(nextWin.id)
        return [...prev, nextWin]
      })
    },
    [openQuickCV, openGuestbook]
  )

  useEffect(() => {
    const queued = consumePendingOSApp()
    if (queued) openApp(queued)

    const unsub = eventBus.on(APP_EVENTS.OS_OPEN_APP, (appId) => {
      consumePendingOSApp()
      openApp(appId)
    })
    return () => unsub()
  }, [openApp])

  const closeWindow = useCallback((windowId) => {
    emitSound('click')
    setWindows((prev) => {
      const remaining = prev.filter((w) => w.id !== windowId)
      setActiveWindowId((curr) => {
        if (curr !== windowId) return curr
        const visible = remaining.filter((w) => !w.isMinimized)
        if (visible.length === 0) return remaining[remaining.length - 1]?.id || null
        visible.sort((a, b) => (b.zIndex || 100) - (a.zIndex || 100))
        return visible[0].id
      })
      return remaining
    })
  }, [])

  const minimizeWindow = useCallback((windowId) => {
    emitSound('click')
    setWindows((prev) => {
      const updated = prev.map((w) => (w.id === windowId ? { ...w, isMinimized: true } : w))
      const visible = updated.filter((w) => !w.isMinimized)
      visible.sort((a, b) => (b.zIndex || 100) - (a.zIndex || 100))
      setActiveWindowId(visible[0]?.id || null)
      return updated
    })
  }, [])

  const focusWindow = useCallback((windowId) => {
    setActiveWindowId(windowId)
    setWindows((prev) => bringWindowToFront(prev, windowId))
  }, [])

  const maximizeWindow = useCallback((windowId) => {
    emitSound('click')
    setWindows((prev) =>
      bringWindowToFront(
        prev.map((w) =>
          w.id === windowId
            ? {
                ...w,
                isMaximized: !w.isMaximized,
                snapMode: !w.isMaximized ? 'maximize' : null,
              }
            : w
        ),
        windowId
      )
    )
    setActiveWindowId(windowId)
  }, [])

  const snapWindow = useCallback((windowId, mode) => {
    emitSound('click')
    const vp = getViewportSize()
    setWindows((prev) => {
      const target = prev.find((w) => w.id === windowId)
      const defaultSz = (target && APP_META[target.appId]?.size) || { width: 680, height: 460 }
      const rect = computeSnapRect(mode, vp.width, vp.height, 56, defaultSz)
      return bringWindowToFront(
        prev.map((w) =>
          w.id === windowId
            ? {
                ...w,
                position: { x: rect.x, y: rect.y },
                size: { width: rect.width, height: rect.height },
                isMaximized: rect.isMaximized,
                snapMode: rect.snapMode,
                isMinimized: false,
              }
            : w
        ),
        windowId
      )
    })
    setActiveWindowId(windowId)
  }, [])

  const dragWindow = useCallback((windowId, newPosition) => {
    setWindows((prev) =>
      prev.map((w) =>
        w.id === windowId
          ? { ...w, position: newPosition, snapMode: null, isMaximized: false }
          : w
      )
    )
  }, [])

  const resizeWindow = useCallback((windowId, newSize) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === windowId ? { ...w, size: newSize, snapMode: null } : w))
    )
  }, [])

  const handleTaskbarAppClick = useCallback(
    (appId) => {
      const existing = windows.find((w) => w.appId === appId)
      if (!existing) {
        openApp(appId)
        return
      }
      if (existing.id === activeWindowId && !existing.isMinimized) {
        minimizeWindow(existing.id)
      } else {
        emitSound('click')
        focusWindow(existing.id)
      }
    },
    [windows, activeWindowId, openApp, minimizeWindow, focusWindow]
  )

  const handleCloseAllWindows = () => {
    emitSound('click')
    setWindows([])
    setActiveWindowId(null)
    setShowQuickSettings(false)
  }

  // Smart keyboard navigation: Escape layered dismiss + Alt+Tab cycling
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (typeof document !== 'undefined' && document.querySelector('[data-admin-modal="true"]')) {
          return
        }
        e.preventDefault()
        e.stopPropagation()
        if (showQuickSettings) {
          setShowQuickSettings(false)
          return
        }
        if (showStartMenu) {
          setShowStartMenu(false)
          return
        }
        const visibleWins = windows.filter((w) => !w.isMinimized)
        if (visibleWins.length > 0) {
          const targetId =
            visibleWins.find((w) => w.id === activeWindowId)?.id ||
            visibleWins[visibleWins.length - 1].id
          closeWindow(targetId)
          return
        }
        onExit?.()
        return
      }

      if (e.altKey && e.key === 'Tab' && windows.length > 0) {
        e.preventDefault()
        const idx = windows.findIndex((w) => w.id === activeWindowId)
        const nextWin = windows[(idx + 1) % windows.length]
        if (nextWin) focusWindow(nextWin.id)
      }
    }

    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [showQuickSettings, showStartMenu, windows, activeWindowId, closeWindow, focusWindow, onExit])

  const launcherItems = useMemo(() => {
    return [
      ...DESKTOP_ICONS,
      {
        id: 'quick-cv',
        name: t('game.quickcv.title', 'Quick-CV 2D'),
        subtitle: t('os.recommended_cv_sub', 'Printable Recruiter View'),
        keywords: 'cv resume pdf print recruiter quick',
        accent: '#06b6d4',
        app: 'quickcv',
      },
      {
        id: 'guestbook-quick',
        name: t('game.palette.cmd.guestbook_title', 'Guestbook'),
        subtitle: t('game.palette.cmd.guestbook_sub', 'Visitor Notes'),
        keywords: 'guestbook notes luu niem',
        accent: '#f43f5e',
        app: 'guestbook',
      },
    ]
  }, [t])

  const filteredLauncherItems = useMemo(
    () => filterLauncherItems(launcherItems, searchQuery),
    [launcherItems, searchQuery]
  )

  const pinnedApps = useMemo(() => DESKTOP_ICONS.filter((icon) => icon.pinned), [])

  const taskbarApps = useMemo(() => {
    const pinnedSet = new Set(pinnedApps.map((p) => p.app))
    const extras = windows
      .filter((w) => !pinnedSet.has(w.appId))
      .map((w) => DESKTOP_ICONS.find((d) => d.app === w.appId))
      .filter(Boolean)
    return [...pinnedApps, ...extras]
  }, [pinnedApps, windows])

  const activeMobileWindow = useMemo(() => {
    if (!isMobile) return null
    const visible = windows.filter((w) => !w.isMinimized)
    if (visible.length === 0) return null
    return (
      visible.find((w) => w.id === activeWindowId) ||
      [...visible].sort((a, b) => (b.zIndex || 100) - (a.zIndex || 100))[0]
    )
  }, [isMobile, windows, activeWindowId])

  const renderWindowContent = (appId, windowId) => {
    switch (appId) {
      case 'skills':
        return <SkillsApp />
      case 'projects':
        return <ProjectsApp />
      case 'terminal':
        return <TerminalApp />
      case 'about':
        return <AboutApp />
      case 'recycle':
        return <RecycleApp />
      case 'bbs':
        return <BBSChatApp />
      case 'codelab':
        return <CodeLabApp />
      case 'beatmaker':
        return <LoFiBeatMakerApp />
      case 'admin':
        return (
          <Suspense
            fallback={
              <div className="w11-app-loading">
                {t('os.loading_admin', 'Loading Admin CMS...')}
              </div>
            }
          >
            <AdminApp onClose={() => closeWindow(windowId)} onExitOS={onExit} />
          </Suspense>
        )
      default:
        return null
    }
  }

  const featuredProject = portfolioProjects[0]

  return (
    <div
      className={`w11-os ${wallpaper} ${isLightTheme ? 'w11-light' : 'w11-dark'} ${crtFilter ? 'crt-scanlines-on' : ''}`}
      onClick={() => {
        setShowStartMenu(false)
        setShowQuickSettings(false)
      }}
    >
      {crtFilter && <div className="crt-scanline-subtle" />}

      {/* ── DESKTOP MODE (viewport > 768px) ── */}
      {!isMobile && (
        <>
          <div className="w11-desktop" onClick={() => setSelectedIcon(null)}>
            <div className="w11-desktop-grid">
              {DESKTOP_ICONS.map((icon) => (
                <button
                  key={icon.id}
                  type="button"
                  className={`w11-desktop-icon ${selectedIcon === icon.id ? 'selected' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedIcon(icon.id)
                    openApp(icon.app)
                  }}
                  title={icon.subtitle || icon.name}
                >
                  <span className="w11-icon-badge" style={{ borderColor: `${icon.accent}55` }}>
                    <span style={{ color: icon.accent }}>{renderAppIcon(icon.id, 24)}</span>
                  </span>
                  <span className="w11-icon-label">{icon.name}</span>
                </button>
              ))}
            </div>

            <div className="w11-watermark" aria-hidden="true">
              <strong>{OS_NAME}</strong>
              <span>{OS_BUILD}</span>
            </div>
          </div>

          {/* Windows Layer */}
          {windows.map((win) => (
            <OSWindow
              key={win.id}
              id={win.id}
              title={win.title}
              icon={win.icon}
              position={win.position}
              size={win.size}
              zIndex={win.zIndex}
              isActive={activeWindowId === win.id && !win.isMinimized}
              isMinimized={win.isMinimized}
              isMaximized={win.isMaximized}
              snapMode={win.snapMode}
              onClose={closeWindow}
              onMinimize={minimizeWindow}
              onMaximize={maximizeWindow}
              onSnap={snapWindow}
              onFocus={focusWindow}
              onDrag={dragWindow}
              onResize={resizeWindow}
            >
              {renderWindowContent(win.appId, win.id)}
            </OSWindow>
          ))}

          {/* Centered Start Menu Flyout */}
          {showStartMenu && (
            <div className="w11-start-menu" onClick={(e) => e.stopPropagation()}>
              <div className="w11-start-search-wrap">
                <Search size={15} className="w11-search-icon" />
                <input
                  ref={startSearchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('os.search_placeholder', 'Search apps, terminal, CV...')}
                  className="w11-start-search"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="w11-search-clear"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                  >
                    <XCircle size={14} />
                  </button>
                )}
              </div>

              {searchQuery.trim() ? (
                <div className="w11-start-section">
                  <div className="w11-section-head">
                    <span>{t('os.search_results', 'Search Results')}</span>
                    <span className="w11-badge">{filteredLauncherItems.length}</span>
                  </div>
                  <div className="w11-search-results">
                    {filteredLauncherItems.length === 0 ? (
                      <div className="w11-empty-search">{t('os.search_empty', 'No matching apps')}</div>
                    ) : (
                      filteredLauncherItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="w11-rec-card"
                          onClick={() => openApp(item.app)}
                        >
                          <span className="w11-rec-icon" style={{ color: item.accent }}>
                            {renderAppIcon(item.id, 18)}
                          </span>
                          <span className="w11-rec-text">
                            <strong>{item.name}</strong>
                            <small>{item.subtitle}</small>
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="w11-start-section">
                    <div className="w11-section-head">
                      <span>{t('os.pinned_title', 'Pinned')}</span>
                      <span className="w11-badge">{OS_NAME}</span>
                    </div>
                    <div className="w11-pinned-grid">
                      {DESKTOP_ICONS.map((icon) => (
                        <button
                          key={icon.id}
                          type="button"
                          className="w11-pinned-item"
                          onClick={() => openApp(icon.app)}
                        >
                          <span className="w11-pinned-tile" style={{ borderColor: `${icon.accent}55` }}>
                            <span style={{ color: icon.accent }}>{renderAppIcon(icon.id, 22)}</span>
                          </span>
                          <span className="w11-pinned-name">{icon.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="w11-start-section">
                    <div className="w11-section-head">
                      <span>{t('os.recommended_title', 'Recommended')}</span>
                    </div>
                    <div className="w11-recommended-grid">
                      <button type="button" className="w11-rec-card" onClick={() => openApp('quickcv')}>
                        <span className="w11-rec-icon" style={{ color: '#06b6d4' }}>
                          <FileCheck2 size={18} />
                        </span>
                        <span className="w11-rec-text">
                          <strong>{t('game.quickcv.title', 'Quick-CV 2D')}</strong>
                          <small>{t('os.recommended_cv_sub', 'Recruiter Ready PDF')}</small>
                        </span>
                      </button>
                      <button type="button" className="w11-rec-card" onClick={() => openApp('projects')}>
                        <span className="w11-rec-icon" style={{ color: '#38bdf8' }}>
                          <BookOpen size={18} />
                        </span>
                        <span className="w11-rec-text">
                          <strong>{featuredProject?.title || 'My Projects'}</strong>
                          <small>{t('os.recommended_project_sub', 'Featured Case Study')}</small>
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              )}

              <div className="w11-start-footer">
                <div className="w11-user-pill">
                  <span className="w11-user-avatar">{personalInfo.name.charAt(0)}</span>
                  <div>
                    <strong>{personalInfo.name}</strong>
                    <small>{OS_NAME}</small>
                  </div>
                </div>
                {onExit && (
                  <button
                    type="button"
                    className="w11-power-btn"
                    onClick={onExit}
                    title={t('os.back_to_room', 'Back to Room')}
                  >
                    <Power size={15} />
                    <span>{t('os.back_to_room', 'Back to Room')}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Quick Settings Flyout */}
          {showQuickSettings && (
            <div className="w11-quick-settings" onClick={(e) => e.stopPropagation()}>
              <div className="w11-qs-title">{t('os.quick_settings', 'Quick Settings')}</div>

              <div className="w11-qs-subtitle">{t('os.wallpaper_label', 'Bloom Wallpaper')}</div>
              <div className="w11-wallpaper-row">
                {Object.values(WALLPAPERS).map((wp) => (
                  <button
                    key={wp.id}
                    type="button"
                    className={`w11-wp-swatch ${wp.id} ${wallpaper === wp.id ? 'active' : ''}`}
                    onClick={() => {
                      emitSound('click')
                      setWallpaper(wp.id)
                    }}
                    title={wp.name}
                  >
                    <span>{wp.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>

              <div className="w11-qs-grid">
                <button
                  type="button"
                  className={`w11-qs-tile ${!isMuted ? 'active' : ''}`}
                  onClick={() => {
                    emitSound('click')
                    toggleMute()
                  }}
                >
                  {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                  <span>{isMuted ? t('hud.sound.on', 'Muted') : t('hud.sound.off', 'Sound On')}</span>
                </button>

                {onToggleCrt && (
                  <button
                    type="button"
                    className={`w11-qs-tile ${crtFilter ? 'active' : ''}`}
                    onClick={() => {
                      emitSound('click')
                      onToggleCrt()
                    }}
                  >
                    <Tv size={16} />
                    <span>{t('os.crt_filter', 'CRT Filter')}</span>
                  </button>
                )}

                {onViewDesk && (
                  <button
                    type="button"
                    className="w11-qs-tile"
                    onClick={() => {
                      emitSound('click')
                      onViewDesk()
                    }}
                  >
                    <Eye size={16} />
                    <span>{t('os.desk_view', '3D Desk')}</span>
                  </button>
                )}

                <button type="button" className="w11-qs-tile" onClick={handleCloseAllWindows}>
                  <XCircle size={16} />
                  <span>{t('os.close_all', 'Close All')}</span>
                </button>
              </div>
            </div>
          )}

          {/* Centered Windows 11 Taskbar */}
          <div className="w11-taskbar" onClick={(e) => e.stopPropagation()}>
            <div className="w11-taskbar-left">
              {onExit && (
                <button type="button" className="w11-exit-pill" onClick={onExit}>
                  <ArrowLeft size={14} />
                  <span>{t('os.back_to_room', 'Back to Room')}</span>
                </button>
              )}
              {onViewDesk && (
                <button
                  type="button"
                  className="w11-desk-pill"
                  onClick={onViewDesk}
                  title={t('os.desk_view', '3D Desk')}
                >
                  <Eye size={14} />
                  <span>{t('os.desk_view', '3D Desk')}</span>
                </button>
              )}
            </div>

            <div className="w11-taskbar-center">
              <button
                type="button"
                className={`w11-start-btn ${showStartMenu ? 'active' : ''}`}
                onClick={() => {
                  emitSound('click')
                  setShowQuickSettings(false)
                  setShowStartMenu((prev) => !prev)
                }}
                aria-label="Start Menu"
                title={OS_NAME}
              >
                <span className="w11-logo-grid" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                </span>
              </button>

              <button
                type="button"
                className="w11-taskbar-search-btn"
                onClick={() => {
                  emitSound('click')
                  setShowQuickSettings(false)
                  setShowStartMenu(true)
                  setTimeout(() => startSearchInputRef.current?.focus(), 40)
                }}
              >
                <Search size={13} />
                <span>{t('os.taskbar_search', 'Search')}</span>
              </button>

              <span className="w11-taskbar-sep" />

              {taskbarApps.map((icon) => {
                const win = windows.find((w) => w.appId === icon.app)
                const isRunning = Boolean(win)
                const isFocused = Boolean(win && win.id === activeWindowId && !win.isMinimized)
                return (
                  <button
                    key={icon.id}
                    type="button"
                    className={`w11-task-icon-btn ${isRunning ? 'running' : ''} ${isFocused ? 'focused' : ''}`}
                    onClick={() => handleTaskbarAppClick(icon.app)}
                    title={icon.name}
                    aria-label={icon.name}
                  >
                    <span style={{ color: icon.accent }}>{renderAppIcon(icon.id, 19)}</span>
                    {isRunning && <span className="w11-task-indicator" />}
                  </button>
                )
              })}
            </div>

            <div className="w11-taskbar-right">
              <button
                type="button"
                className={`w11-tray-pill ${showQuickSettings ? 'active' : ''}`}
                onClick={() => {
                  emitSound('click')
                  setShowStartMenu(false)
                  setShowQuickSettings((prev) => !prev)
                }}
                aria-label={t('os.quick_settings', 'Quick Settings')}
                title={t('os.quick_settings', 'Quick Settings')}
              >
                <Sparkles size={13} />
                {isMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                <Sliders size={13} />
              </button>

              <div className="w11-tray-clock">
                <span>{currentTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
                <small>{currentTime.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}</small>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── MOBILE LAUNCHER & SHEET MODE (viewport <= 768px) ── */}
      {isMobile && (
        <div className="w11-mobile-shell">
          <div className="w11-mobile-statusbar">
            <strong>{OS_NAME}</strong>
            <div className="w11-mobile-status-actions">
              <span>{currentTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
              {onExit && (
                <button type="button" className="w11-mobile-exit" onClick={onExit}>
                  <ArrowLeft size={13} />
                  <span>{t('os.back_to_room', 'Room 3D')}</span>
                </button>
              )}
            </div>
          </div>

          {activeMobileWindow ? (
            <OSWindow
              id={activeMobileWindow.id}
              title={activeMobileWindow.title}
              icon={activeMobileWindow.icon}
              isMobile
              zIndex={200}
              isActive
              isMinimized={false}
              onClose={closeWindow}
              onMinimize={minimizeWindow}
              onFocus={focusWindow}
            >
              {renderWindowContent(activeMobileWindow.appId, activeMobileWindow.id)}
            </OSWindow>
          ) : (
            <div className="w11-mobile-launcher">
              <div className="w11-start-search-wrap">
                <Search size={15} className="w11-search-icon" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('os.search_placeholder', 'Search apps, terminal, CV...')}
                  className="w11-start-search"
                />
              </div>

              <button type="button" className="w11-mobile-hero-card" onClick={() => openApp('quickcv')}>
                <FileCheck2 size={20} color="#38bdf8" />
                <div>
                  <strong>{personalInfo.name} — Quick-CV 2D</strong>
                  <small>{t('os.recommended_cv_sub', 'Instant Recruiter View')}</small>
                </div>
              </button>

              <div className="w11-mobile-grid">
                {filteredLauncherItems.map((icon) => (
                  <button
                    key={icon.id}
                    type="button"
                    className="w11-mobile-tile"
                    onClick={() => openApp(icon.app)}
                  >
                    <span className="w11-pinned-tile" style={{ borderColor: `${icon.accent}55` }}>
                      <span style={{ color: icon.accent }}>{renderAppIcon(icon.id, 24)}</span>
                    </span>
                    <span>{icon.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="w11-mobile-dock">
            <button
              type="button"
              className={`w11-dock-item ${!activeMobileWindow ? 'active' : ''}`}
              onClick={() => {
                if (activeMobileWindow) minimizeWindow(activeMobileWindow.id)
              }}
            >
              <Home size={18} />
              <span>{t('os.mobile_apps', 'Apps')}</span>
            </button>
            <button
              type="button"
              className={`w11-dock-item ${activeMobileWindow?.appId === 'projects' ? 'active' : ''}`}
              onClick={() => openApp('projects')}
            >
              <FolderOpen size={18} />
              <span>Projects</span>
            </button>
            <button
              type="button"
              className={`w11-dock-item ${activeMobileWindow?.appId === 'terminal' ? 'active' : ''}`}
              onClick={() => openApp('terminal')}
            >
              <Terminal size={18} />
              <span>Terminal</span>
            </button>
            {onExit && (
              <button type="button" className="w11-dock-item exit" onClick={onExit}>
                <Power size={18} />
                <span>{t('os.mobile_room', 'Room')}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
})

/**
 * PortfolioOS - Full-viewport Widow 11 Pro Max Wrapper
 */
function PortfolioOS({ onExit, onViewDesk }) {
  const [crtFilter, setCrtFilter] = useState(false)
  const [isPoweringOff, setIsPoweringOff] = useState(false)

  const handlePowerOff = useCallback(() => {
    if (isPoweringOff) return
    setIsPoweringOff(true)
    emitSound('click')
    emitSound('panelClose')
    setTimeout(() => {
      onExit?.()
    }, 220)
  }, [isPoweringOff, onExit])

  return (
    <div className={`w11-viewport-root ${isPoweringOff ? 'is-shutting-down' : ''}`}>
      <PortfolioOSDesktop
        onExit={handlePowerOff}
        onViewDesk={onViewDesk}
        crtFilter={crtFilter}
        onToggleCrt={() => setCrtFilter((prev) => !prev)}
      />
    </div>
  )
}

export default memo(PortfolioOS)
