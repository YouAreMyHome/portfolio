/**
 * Portfolio OS - Main Desktop Coordinator
 * Windows 95 inspired portfolio operating system
 * Supports both 3D Monitor Embedding (via Drei Html transform) and Fullscreen modes.
 */

import { useState, useCallback, useEffect, useRef, memo } from 'react'
import {
  Monitor,
  FolderOpen,
  Terminal,
  FileText,
  Trash2,
  Sliders,
  Power,
  Volume2,
  LayoutGrid,
  ArrowLeft,
  Maximize2,
  Tv,
  MessageSquare,
  Cpu,
  Music,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DESKTOP_ICONS } from './osConfig'
import useStore from '../../store/useStore'
import { eventBus, APP_EVENTS, emitSound, consumePendingOSApp } from '../../utils/eventBus'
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

// Icon mapping for desktop icons (Lucide React)
const ICON_MAP = {
  'my-computer': <Monitor size={32} />,
  'my-projects': <FolderOpen size={32} />,
  terminal: <Terminal size={32} />,
  'about-me': <FileText size={32} />,
  'recycle-bin': <Trash2 size={32} />,
  'bbs-chat': <MessageSquare size={32} />,
  'code-lab': <Cpu size={32} />,
  'beat-maker': <Music size={32} />,
  'admin-console': <Sliders size={32} />,
}

// Small icons for taskbar/menus
const ICON_MAP_SMALL = {
  'my-computer': <Monitor size={16} />,
  'my-projects': <FolderOpen size={16} />,
  terminal: <Terminal size={16} />,
  'about-me': <FileText size={16} />,
  'recycle-bin': <Trash2 size={16} />,
  'bbs-chat': <MessageSquare size={16} />,
  'code-lab': <Cpu size={16} />,
  'beat-maker': <Music size={16} />,
  'admin-console': <Sliders size={16} />,
}

/**
 * PortfolioOSDesktop - Core interactive Windows 95 desktop environment
 * Can be mounted directly inside the 3D monitor in the room or in fullscreen mode.
 */
export const PortfolioOSDesktop = memo(function PortfolioOSDesktop({
  onExit,
  onOpenFullscreen,
  crtFilter = false,
}) {
  const { t } = useTranslation()
  const openAdmin = useStore((state) => state.openAdmin)

  // Mở sẵn cửa sổ My Projects khi vừa bước vào góc làm việc
  const [windows, setWindows] = useState(() => [
    {
      id: 'window-1',
      appId: 'projects',
      title: 'My Projects',
      icon: '□',
      size: { width: 490, height: 350 },
      position: { x: 75, y: 35 },
      isMinimized: false,
      isMaximized: false,
    },
  ])
  const [activeWindowId, setActiveWindowId] = useState('window-1')
  const [selectedIcon, setSelectedIcon] = useState(null)
  const [showStartMenu, setShowStartMenu] = useState(false)
  const [currentTime, setCurrentTime] = useState(new Date())

  // Cập nhật đồng hồ mỗi phút
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])

  const windowCounter = useRef(1)

  const openApp = useCallback(
    (appId) => {
      setShowStartMenu(false)
      emitSound('click')

      const appConfigs = {
        skills: { title: 'My Computer', icon: '▣', size: { width: 470, height: 340 } },
        projects: { title: 'My Projects', icon: '□', size: { width: 490, height: 350 } },
        terminal: { title: 'Terminal', icon: '■', size: { width: 510, height: 330 } },
        about: { title: 'About Me.txt', icon: '≡', size: { width: 430, height: 330 } },
        recycle: { title: 'Recycle Bin', icon: '✘', size: { width: 410, height: 290 } },
        bbs: { title: 'Room BBS — #lobby', icon: '💬', size: { width: 470, height: 340 } },
        codelab: { title: 'CodeLab — A* & Sort', icon: '⌘', size: { width: 560, height: 370 } },
        beatmaker: { title: 'Lo-Fi Beat Maker', icon: '♫', size: { width: 560, height: 365 } },
      }

      const config = appConfigs[appId]
      if (!config) return

      setWindows((prev) => {
        const existingWindow = prev.find((w) => w.appId === appId)
        if (existingWindow) {
          setActiveWindowId(existingWindow.id)
          return prev.map((w) =>
            w.id === existingWindow.id ? { ...w, isMinimized: false } : w
          )
        }

        const newWindow = {
          id: `window-${++windowCounter.current}`,
          appId,
          ...config,
          position: {
            x: 50 + ((prev.length * 25) % 140),
            y: 25 + ((prev.length * 25) % 60),
          },
          isMinimized: false,
          isMaximized: false,
        }
        setActiveWindowId(newWindow.id)
        return [...prev, newWindow]
      })
    },
    []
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

  const closeWindow = useCallback(
    (windowId) => {
      emitSound('click')
      setWindows((prev) => prev.filter((w) => w.id !== windowId))
      if (activeWindowId === windowId) {
        setActiveWindowId(windows.length > 1 ? windows[windows.length - 2]?.id : null)
      }
    },
    [activeWindowId, windows]
  )

  const minimizeWindow = useCallback((windowId) => {
    emitSound('click')
    setWindows((prev) =>
      prev.map((w) => (w.id === windowId ? { ...w, isMinimized: true } : w))
    )
  }, [])

  const maximizeWindow = useCallback((windowId) => {
    emitSound('click')
    setWindows((prev) =>
      prev.map((w) => (w.id === windowId ? { ...w, isMaximized: !w.isMaximized } : w))
    )
  }, [])

  const focusWindow = useCallback((windowId) => {
    setActiveWindowId(windowId)
    setWindows((prev) =>
      prev.map((w) => (w.id === windowId ? { ...w, isMinimized: false } : w))
    )
  }, [])

  const dragWindow = useCallback((windowId, newPosition) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === windowId ? { ...w, position: newPosition } : w))
    )
  }, [])

  const handleIconDoubleClick = (icon) => {
    if (icon.app === 'admin') {
      openAdmin()
      return
    }
    openApp(icon.app)
  }

  // Hỗ trợ cảm ứng trên thiết bị di động
  const [isTouchDevice, setIsTouchDevice] = useState(false)
  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0)
  }, [])

  const handleIconClick = (e, icon) => {
    e.stopPropagation()
    emitSound('click')
    if (isTouchDevice) {
      if (selectedIcon === icon.id) {
        handleIconDoubleClick(icon)
      } else {
        setSelectedIcon(icon.id)
      }
    } else {
      setSelectedIcon(icon.id)
    }
  }

  const renderWindowContent = (appId) => {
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
      default:
        return null
    }
  }

  return (
    <div
      className={`portfolio-os ${crtFilter ? 'crt-scanlines-on' : ''}`}
      onClick={() => setShowStartMenu(false)}
    >
      {/* Hiệu ứng mờ scanline kính CRT nhẹ nhàng */}
      <div className="crt-scanline-subtle" />

      {/* Desktop Workspace */}
      <div className="os-desktop" onClick={() => setSelectedIcon(null)}>
        {DESKTOP_ICONS.map((icon) => (
          <div
            key={icon.id}
            className={`desktop-icon ${selectedIcon === icon.id ? 'selected' : ''}`}
            onClick={(e) => handleIconClick(e, icon)}
            onDoubleClick={() => handleIconDoubleClick(icon)}
          >
            <span className="icon-image">{ICON_MAP[icon.id] || icon.icon}</span>
            <span className="icon-name">{icon.name}</span>
          </div>
        ))}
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
          isActive={activeWindowId === win.id}
          isMinimized={win.isMinimized}
          isMaximized={win.isMaximized}
          onClose={() => closeWindow(win.id)}
          onMinimize={() => minimizeWindow(win.id)}
          onMaximize={() => maximizeWindow(win.id)}
          onFocus={() => focusWindow(win.id)}
          onDrag={dragWindow}
        >
          {renderWindowContent(win.appId)}
        </OSWindow>
      ))}

      {/* Start Menu */}
      {showStartMenu && (
        <div className="start-menu" onClick={(e) => e.stopPropagation()}>
          <div className="start-menu-header">
            Portfolio
            <br />
            OS
          </div>
          <div className="start-menu-items">
            {DESKTOP_ICONS.map((icon) => (
              <div key={icon.id} className="start-menu-item" onClick={() => openApp(icon.app)}>
                <span className="menu-icon">{ICON_MAP_SMALL[icon.id] || icon.icon}</span>
                <span>{icon.name}</span>
              </div>
            ))}
            <div className="start-menu-divider" />
            {onExit && (
              <div className="start-menu-item" onClick={onExit}>
                <span className="menu-icon">
                  <Power size={16} />
                </span>
                <span>{t('os.step_back', 'Rời bàn làm việc...')}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Taskbar */}
      <div className="os-taskbar">
        <button
          className="start-button"
          onClick={(e) => {
            e.stopPropagation()
            emitSound('click')
            setShowStartMenu(!showStartMenu)
          }}
        >
          <span className="start-icon">
            <LayoutGrid size={16} />
          </span>
          Start
        </button>

        <div className="taskbar-items">
          {windows.map((win) => (
            <div
              key={win.id}
              className={`taskbar-item ${activeWindowId === win.id && !win.isMinimized ? 'active' : ''}`}
              onClick={() => focusWindow(win.id)}
            >
              <span className="task-icon">{win.icon}</span>
              <span>{win.title}</span>
            </div>
          ))}
        </div>

        <div className="system-tray">
          {onOpenFullscreen && (
            <button
              className="tray-fullscreen-btn"
              onClick={onOpenFullscreen}
              title={t('os.fullscreen', 'Toàn màn hình')}
            >
              <Maximize2 size={13} />
            </button>
          )}
          <span>
            <Volume2 size={14} />
          </span>
          <span className="tray-time">
            {currentTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      </div>
    </div>
  )
})

/**
 * PortfolioOS - Fullscreen/Modal operating system wrapper
 * Rendered when user requests full-viewport focus.
 */
function PortfolioOS({ onExit }) {
  const { t } = useTranslation()
  const [crtFilter, setCrtFilter] = useState(false)
  const [isPoweringOff, setIsPoweringOff] = useState(false)

  const handlePowerOff = useCallback(() => {
    if (isPoweringOff) return
    setIsPoweringOff(true)
    emitSound('click')
    emitSound('panelClose')
    setTimeout(() => {
      onExit()
    }, 380)
  }, [isPoweringOff, onExit])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handlePowerOff()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handlePowerOff])

  return (
    <div className={`workstation-environment mode-fullscreen ${isPoweringOff ? 'is-shutting-down' : ''}`}>
      {/* Top bar */}
      <div className="workstation-top-bar">
        <button className="workstation-exit-btn" onClick={handlePowerOff}>
          <ArrowLeft size={16} />
          <span>{t('os.back_to_room', 'Rời bàn làm việc')}</span>
          <kbd className="exit-kbd">ESC</kbd>
        </button>

        <div className="workstation-quick-controls">
          <button
            className={`osd-btn ${crtFilter ? 'active' : ''}`}
            onClick={() => setCrtFilter((prev) => !prev)}
            title={t('os.crt_filter', 'Hiệu ứng CRT')}
          >
            <Tv size={12} />
            <span>CRT</span>
          </button>
        </div>
      </div>

      <div className="fullscreen-os-container">
        <PortfolioOSDesktop onExit={handlePowerOff} crtFilter={crtFilter} />
      </div>
    </div>
  )
}

export default memo(PortfolioOS)
