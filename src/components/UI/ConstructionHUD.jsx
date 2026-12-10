import { useState, useEffect } from 'react'
import useStore from '../../store/useStore'
import { prefersReducedMotion } from '../../utils/reducedMotion'
import { selectIsStudioDark } from '../../utils/uiLayoutState'

/**
 * ConstructionHUD - Lớp HUD giao diện kiến trúc kỹ thuật số (Warm Architectural Studio CAD)
 */
export default function ConstructionHUD({ onComplete }) {
  const isDark = useStore(selectIsStudioDark)
  const [progress, setProgress] = useState(0)
  const [stageText, setStageText] = useState('INITIALIZING ARCHITECTURAL BLUEPRINT MATRIX...')
  const [isDone, setIsDone] = useState(false)

  useEffect(() => {
    const startTime = performance.now()
    const DURATION = prefersReducedMotion() ? 450 : 2350

    const stages = [
      { time: 0, text: 'INITIALIZING BLUEPRINT MATRIX & 8X8M BOUNDS...' },
      { time: 0.15, text: 'EXTRUDING CONCRETE PLINTH & FOUNDATION BED...' },
      { time: 0.35, text: 'LAYING 16 OAK TIMBER PLANKS IN CASCADE WAVE...' },
      { time: 0.65, text: 'LASER SINTERING WALL PANELS & WINDOW SLICING...' },
      { time: 1.05, text: 'ASSEMBLING PC DESK, DUAL MONITORS & JAPANDI BED...' },
      { time: 1.45, text: 'CABINET, TV CONSOLE & WALL SHELVING MOUNTED...' },
      { time: 1.85, text: 'BOTANICAL GROWTH, VINYL TURNTABLE & CAT SPAWNED...' },
      { time: 2.15, text: 'PIXEL PERSON TOUCHDOWN // FINALIZING ROOM...' },
      { time: 2.35, text: 'CONSTRUCTION COMPLETE // ENTERING ROOM...' },
    ]

    const interval = setInterval(() => {
      const elapsed = performance.now() - startTime
      const p = Math.min(100, Math.floor((elapsed / DURATION) * 100))
      setProgress(p)

      const currentSec = elapsed / 1000
      for (let i = stages.length - 1; i >= 0; i--) {
        if (currentSec >= stages[i].time) {
          setStageText(stages[i].text)
          break
        }
      }

      if (elapsed >= DURATION) {
        clearInterval(interval)
        setIsDone(true)
        if (onComplete) onComplete()
      }
    }, 40)

    return () => clearInterval(interval)
  }, [onComplete])

  const surfaceStyle = {
    background: isDark ? 'var(--studio-surface-dark)' : 'var(--studio-surface)',
    color: isDark ? 'var(--studio-ink-dark)' : 'var(--studio-ink)',
    border: `1px solid ${isDark ? 'var(--studio-border-dark)' : 'var(--studio-border)'}`,
    boxShadow: isDark ? 'var(--studio-shadow-dark)' : 'var(--studio-shadow)',
  }

  const accentColor = isDark ? 'var(--studio-accent-dark)' : 'var(--studio-accent)'
  const mutedColor = isDark ? 'var(--studio-muted-dark)' : 'var(--studio-muted)'

  return (
    <div
      className={`fixed inset-0 pointer-events-none z-40 transition-opacity duration-500 select-none ${
        isDone ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        fontFamily: 'var(--studio-mono)',
        paddingTop: 'max(12px, env(safe-area-inset-top, 12px))',
        paddingBottom: 'max(12px, env(safe-area-inset-bottom, 12px))',
        paddingLeft: 'max(12px, env(safe-area-inset-left, 12px))',
        paddingRight: 'max(12px, env(safe-area-inset-right, 12px))',
      }}
    >
      {/* ── TOP-LEFT: Architectural Engine Specs ── */}
      <div
        className="absolute top-3 left-3 sm:top-6 sm:left-6 flex flex-col gap-0.5 sm:gap-1 px-3 py-1.5 rounded-xl text-[10px] sm:text-[11px]"
        style={surfaceStyle}
      >
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span
            className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full animate-ping inline-block"
            style={{ backgroundColor: accentColor }}
          />
          <span className="font-bold tracking-wider">
            STUDIO ENGINE <span className="hidden sm:inline">// GENESIS</span>
          </span>
        </div>
        <div className="text-[9px] sm:text-[10px] pl-3 sm:pl-4" style={{ color: mutedColor }}>
          8.0M × 8.0M <span className="hidden md:inline">| GRID: 0.5M | WEBGL PBR</span>
        </div>
      </div>

      {/* ── TOP-RIGHT: Live Coordinate Reticle ── */}
      <div
        className="absolute top-3 right-3 sm:top-6 sm:right-6 text-right px-3 py-1.5 rounded-xl text-[10px] sm:text-[11px]"
        style={surfaceStyle}
      >
        <div className="tracking-widest font-bold" style={{ color: accentColor }}>
          DIORAMA ISO <span className="hidden sm:inline">// 45°</span>
        </div>
        <div className="text-[9px] sm:text-[10px]" style={{ color: mutedColor }}>
          ORTHO 3D
        </div>
      </div>

      {/* ── MOBILE UNIFIED BOTTOM BAR (< sm) ── */}
      <div
        className="sm:hidden absolute left-3 right-3 bottom-3 rounded-2xl p-3"
        style={surfaceStyle}
      >
        <div className="flex items-center justify-between text-[10px] uppercase font-bold mb-1">
          <span className="flex items-center gap-1.5" style={{ color: accentColor }}>
            <span
              className="w-1.5 h-1.5 rounded-full animate-pulse"
              style={{ backgroundColor: accentColor }}
            />
            ASSEMBLING ROOM
          </span>
          <span className="font-extrabold">{progress}%</span>
        </div>
        <div className="text-[11px] truncate mb-2 flex items-center gap-1.5" style={{ color: mutedColor }}>
          <span style={{ color: accentColor }}>&gt;</span>
          <span className="truncate">{stageText}</span>
        </div>
        <div
          className="w-full h-1.5 rounded-full overflow-hidden"
          style={{ background: isDark ? 'var(--studio-surface-dark-subtle)' : 'var(--studio-surface-subtle)' }}
        >
          <div
            className="h-full transition-all duration-75 rounded-full"
            style={{ width: `${progress}%`, backgroundColor: accentColor }}
          />
        </div>
      </div>

      {/* ── DESKTOP DUAL-CORNER BOTTOM (sm:) ── */}
      <div className="hidden sm:block absolute bottom-6 left-6 max-w-lg">
        <div className="rounded-xl px-4 py-2.5" style={surfaceStyle}>
          <div className="text-[10px] uppercase font-bold tracking-wider mb-1 flex items-center justify-between gap-4">
            <span style={{ color: accentColor }}>Active Construction Process</span>
            <span className="font-extrabold">{progress}%</span>
          </div>
          <div className="text-xs tracking-wide flex items-center gap-2" style={{ color: mutedColor }}>
            <span style={{ color: accentColor }}>&gt;</span>
            <span className="truncate">{stageText}</span>
          </div>
        </div>
      </div>

      <div className="hidden sm:flex absolute bottom-6 right-6 flex-col items-end gap-1.5 px-3.5 py-2.5 rounded-xl" style={surfaceStyle}>
        <div className="text-[10px] tracking-widest uppercase font-bold" style={{ color: mutedColor }}>
          STRUCTURAL ASSEMBLY: <span style={{ color: accentColor }}>{progress}%</span>
        </div>
        <div
          className="w-48 h-1.5 rounded-full overflow-hidden"
          style={{ background: isDark ? 'var(--studio-surface-dark-subtle)' : 'var(--studio-surface-subtle)' }}
        >
          <div
            className="h-full transition-all duration-75 rounded-full"
            style={{ width: `${progress}%`, backgroundColor: accentColor }}
          />
        </div>
      </div>
    </div>
  )
}
