import { useState, useEffect, useRef } from 'react'
import { Minus, Square, Copy, X, ArrowLeft, Columns2 } from 'lucide-react'
import { clampWindowBounds } from './windowManager'

/**
 * OSWindow - Widow 11 Pro Max Fluent Window
 * Handles 1:1 pointer drag, corner resize, Snap Layouts flyout, true z-index stack,
 * double-click titlebar maximize, and thumb-friendly mobile full-sheet mode.
 */
export default function OSWindow({
  id,
  title,
  icon,
  children,
  position,
  size,
  zIndex = 110,
  isActive,
  isMinimized,
  isMaximized,
  snapMode = null,
  isMobile = false,
  onClose,
  onMinimize,
  onMaximize,
  onSnap,
  onFocus,
  onDrag,
  onResize,
}) {
  const windowRef = useRef(null)
  const [dragState, setDragState] = useState(null) // { startX, startY, origX, origY }
  const [resizeState, setResizeState] = useState(null) // { startX, startY, origW, origH }
  const [showSnapMenu, setShowSnapMenu] = useState(false)
  const snapCloseTimerRef = useRef(null)

  const handleTitlePointerDown = (e) => {
    if (isMobile) return
    if (e.target.closest('.w11-window-controls')) return
    onFocus(id)
    if (isMaximized) return
    setDragState({
      startX: e.clientX,
      startY: e.clientY,
      origX: position.x,
      origY: position.y,
    })
  }

  const handleResizePointerDown = (e) => {
    if (isMobile || isMaximized) return
    e.stopPropagation()
    onFocus(id)
    setResizeState({
      startX: e.clientX,
      startY: e.clientY,
      origW: size.width,
      origH: size.height,
    })
  }

  useEffect(() => {
    if (!dragState) return
    const onMove = (e) => {
      const parent = windowRef.current?.parentElement
      const vw = parent ? parent.clientWidth : window.innerWidth
      const vh = parent ? parent.clientHeight : window.innerHeight
      const clamped = clampWindowBounds(
        {
          x: dragState.origX + (e.clientX - dragState.startX),
          y: dragState.origY + (e.clientY - dragState.startY),
        },
        size,
        vw,
        vh,
        56
      )
      onDrag(id, { x: clamped.x, y: clamped.y })
    }
    const onUp = () => setDragState(null)

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [dragState, id, onDrag, size])

  useEffect(() => {
    if (!resizeState) return
    const onMove = (e) => {
      const parent = windowRef.current?.parentElement
      const vw = parent ? parent.clientWidth : window.innerWidth
      const vh = parent ? parent.clientHeight : window.innerHeight
      const clamped = clampWindowBounds(
        position,
        {
          width: resizeState.origW + (e.clientX - resizeState.startX),
          height: resizeState.origH + (e.clientY - resizeState.startY),
        },
        vw,
        vh,
        56,
        380,
        280
      )
      onResize?.(id, { width: clamped.width, height: clamped.height })
    }
    const onUp = () => setResizeState(null)

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [resizeState, id, onResize, position])

  useEffect(() => {
    return () => {
      if (snapCloseTimerRef.current) clearTimeout(snapCloseTimerRef.current)
    }
  }, [])

  if (isMinimized) return null

  const openSnapFlyout = () => {
    if (snapCloseTimerRef.current) clearTimeout(snapCloseTimerRef.current)
    setShowSnapMenu(true)
  }

  const scheduleCloseSnapFlyout = () => {
    if (snapCloseTimerRef.current) clearTimeout(snapCloseTimerRef.current)
    snapCloseTimerRef.current = setTimeout(() => setShowSnapMenu(false), 180)
  }

  if (isMobile) {
    return (
      <div
        ref={windowRef}
        className="w11-window w11-window-mobile active"
        style={{ zIndex }}
        onClick={() => onFocus(id)}
      >
        <div className="w11-window-titlebar mobile">
          <button
            type="button"
            className="w11-mobile-back"
            onClick={(e) => {
              e.stopPropagation()
              onMinimize(id)
            }}
            aria-label="Back to launcher"
          >
            <ArrowLeft size={16} />
          </button>
          <span className="w11-window-icon">{icon}</span>
          <span className="w11-window-title">{title}</span>
          <button
            type="button"
            className="w11-win-btn close"
            onClick={(e) => {
              e.stopPropagation()
              onClose(id)
            }}
            aria-label={`Close ${title}`}
          >
            <X size={15} />
          </button>
        </div>
        <div className="w11-window-body">{children}</div>
      </div>
    )
  }

  const isSnapped = Boolean(snapMode && snapMode !== 'center')

  return (
    <div
      ref={windowRef}
      className={`w11-window ${isActive ? 'active' : 'inactive'} ${isMaximized ? 'maximized' : ''} ${isSnapped ? 'snapped' : ''}`}
      style={{
        left: isMaximized ? 0 : position.x,
        top: isMaximized ? 0 : position.y,
        width: isMaximized ? '100%' : size.width,
        height: isMaximized ? 'calc(100% - 56px)' : size.height,
        zIndex,
      }}
      onPointerDown={() => onFocus(id)}
    >
      <div
        className="w11-window-titlebar"
        onPointerDown={handleTitlePointerDown}
        onDoubleClick={() => onMaximize(id)}
      >
        <span className="w11-window-icon">{icon}</span>
        <span className="w11-window-title">{title}</span>

        <div className="w11-window-controls">
          <button
            type="button"
            className="w11-win-btn"
            onClick={(e) => {
              e.stopPropagation()
              onMinimize(id)
            }}
            aria-label={`Minimize ${title}`}
            title="Minimize"
          >
            <Minus size={13} />
          </button>

          <div
            className="w11-snap-anchor"
            onMouseEnter={openSnapFlyout}
            onMouseLeave={scheduleCloseSnapFlyout}
          >
            <button
              type="button"
              className="w11-win-btn"
              onClick={(e) => {
                e.stopPropagation()
                setShowSnapMenu(false)
                onMaximize(id)
              }}
              aria-label={`Maximize ${title}`}
              title="Maximize / Hover for Snap Layouts"
            >
              {isMaximized ? <Copy size={11} /> : <Square size={11} />}
            </button>

            <button
              type="button"
              className="w11-win-btn snap-trigger"
              onClick={(e) => {
                e.stopPropagation()
                setShowSnapMenu((prev) => !prev)
              }}
              aria-label={`Snap layouts for ${title}`}
              title="Snap Layouts"
            >
              <Columns2 size={12} />
            </button>

            {showSnapMenu && (
              <div
                className="w11-snap-flyout"
                onClick={(e) => e.stopPropagation()}
                onMouseEnter={openSnapFlyout}
                onMouseLeave={scheduleCloseSnapFlyout}
              >
                <button
                  type="button"
                  className="w11-snap-option"
                  title="Snap Left (50%)"
                  aria-label="Snap Left"
                  onClick={() => {
                    setShowSnapMenu(false)
                    onSnap?.(id, 'left')
                  }}
                >
                  <span className="w11-snap-preview left">
                    <span />
                  </span>
                </button>
                <button
                  type="button"
                  className="w11-snap-option"
                  title="Snap Right (50%)"
                  aria-label="Snap Right"
                  onClick={() => {
                    setShowSnapMenu(false)
                    onSnap?.(id, 'right')
                  }}
                >
                  <span className="w11-snap-preview right">
                    <span />
                  </span>
                </button>
                <button
                  type="button"
                  className="w11-snap-option"
                  title="Maximize"
                  aria-label="Snap Maximize"
                  onClick={() => {
                    setShowSnapMenu(false)
                    onSnap?.(id, 'maximize')
                  }}
                >
                  <span className="w11-snap-preview full">
                    <span />
                  </span>
                </button>
                <button
                  type="button"
                  className="w11-snap-option"
                  title="Restore Center"
                  aria-label="Restore Center"
                  onClick={() => {
                    setShowSnapMenu(false)
                    onSnap?.(id, 'center')
                  }}
                >
                  <span className="w11-snap-preview center">
                    <span />
                  </span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            className="w11-win-btn close"
            onClick={(e) => {
              e.stopPropagation()
              onClose(id)
            }}
            aria-label={`Close ${title}`}
            title="Close"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="w11-window-body">{children}</div>

      {!isMaximized && (
        <div
          className="w11-resize-handle"
          onPointerDown={handleResizePointerDown}
          title="Resize"
        />
      )}
    </div>
  )
}
