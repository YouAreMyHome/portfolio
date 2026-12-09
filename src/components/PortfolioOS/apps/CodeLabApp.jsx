import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Play, Pause, Shuffle, Footprints, Compass, BarChart2 } from 'lucide-react'
import {
  getWalkGridSnapshot,
  gridToWorld,
  tracePathAStar,
  worldToGrid,
} from '../../Room/PixelPerson/roomNavGrid'
import {
  SORT_ALGORITHMS,
  createSampleArray,
  generateSortSteps,
} from '../lab/sortingEngine'
import { emitGameWalkTo, emitSound } from '../../../utils/eventBus'
import { prefersReducedMotion } from '../../../utils/reducedMotion'
import useStore from '../../../store/useStore'

const ROUTE_PRESETS = [
  { id: 'spawn_books', label: 'Spawn → Books', start: [0, 1.2], goal: [2.7, -3.1] },
  { id: 'pc_bed', label: 'PC → Bed', start: [-1.4, -1.9], goal: [-1.35, 1.6] },
  { id: 'tv_cabinet', label: 'TV → Cabinet', start: [1.0, -2.5], goal: [2.35, -2.9] },
  { id: 'door_cat', label: 'Door → Cat', start: [2.4, 2.5], goal: [0.3, 1.05] },
]

const CANVAS_SIZE = 240

export default function CodeLabApp() {
  const { t } = useTranslation()
  const canvasRef = useRef(null)
  const snapshot = useMemo(() => getWalkGridSnapshot(), [])

  const [activeTab, setActiveTab] = useState('astar')
  const [startPt, setStartPt] = useState({ x: 0, z: 1.2 })
  const [goalPt, setGoalPt] = useState({ x: 2.7, z: -3.1 })
  const [showRawPath, setShowRawPath] = useState(true)
  const [showSmoothedPath, setShowSmoothedPath] = useState(true)
  const [animProgress, setAnimProgress] = useState(Infinity)

  const trace = useMemo(
    () => tracePathAStar(startPt.x, startPt.z, goalPt.x, goalPt.z),
    [startPt.x, startPt.z, goalPt.x, goalPt.z]
  )

  // Replay A* expansion wave whenever route changes
  useEffect(() => {
    if (activeTab !== 'astar') return undefined
    if (prefersReducedMotion()) {
      setAnimProgress(trace.visitedOrder.length + trace.rawPathCells.length)
      return undefined
    }

    setAnimProgress(0)
    const maxFrames = trace.visitedOrder.length + trace.rawPathCells.length
    const timer = setInterval(() => {
      setAnimProgress((prev) => {
        if (prev >= maxFrames) {
          clearInterval(timer)
          return prev
        }
        return prev + 4
      })
    }, 18)

    return () => clearInterval(timer)
  }, [activeTab, trace])

  // Render A* 30x30 Room Grid Canvas
  useEffect(() => {
    if (activeTab !== 'astar') return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const { dim, cells, obstacles } = snapshot
    const cellPx = CANVAS_SIZE / dim

    ctx.fillStyle = '#070b14'
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)

    // Base grid + walkability
    for (let gz = 0; gz < dim; gz += 1) {
      for (let gx = 0; gx < dim; gx += 1) {
        const idx = gz * dim + gx
        const walkable = cells[idx] === 1
        ctx.fillStyle = walkable ? '#0f172a' : '#334155'
        ctx.fillRect(gx * cellPx, gz * cellPx, cellPx - 0.6, cellPx - 0.6)
      }
    }

    // Furniture obstacle tint + tiny label
    ctx.fillStyle = 'rgba(248, 113, 113, 0.28)'
    for (const obs of obstacles) {
      const [x1, z1] = worldToGrid(obs.minX, obs.minZ)
      const [x2, z2] = worldToGrid(obs.maxX, obs.maxZ)
      ctx.fillRect(
        x1 * cellPx,
        z1 * cellPx,
        (x2 - x1 + 1) * cellPx,
        (z2 - z1 + 1) * cellPx
      )
    }

    // Explored frontier wave
    const exploredLimit = Math.min(trace.visitedOrder.length, animProgress)
    for (let i = 0; i < exploredLimit; i += 1) {
      const idx = trace.visitedOrder[i]
      const gx = idx % dim
      const gz = Math.floor(idx / dim)
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)'
      ctx.fillRect(gx * cellPx + 0.8, gz * cellPx + 0.8, cellPx - 1.6, cellPx - 1.6)
    }

    const doneWave = animProgress >= trace.visitedOrder.length

    // Raw A* cells polyline
    if (showRawPath && doneWave && trace.rawPathCells.length > 0) {
      ctx.strokeStyle = '#fbbf24'
      ctx.lineWidth = 2
      ctx.beginPath()
      trace.rawPathCells.forEach((idx, i) => {
        const cx = (idx % dim + 0.5) * cellPx
        const cz = (Math.floor(idx / dim) + 0.5) * cellPx
        if (i === 0) ctx.moveTo(cx, cz)
        else ctx.lineTo(cx, cz)
      })
      ctx.stroke()
    }

    // String-pulled smoothed path
    if (showSmoothedPath && doneWave && trace.smoothedWorldPath.length > 0) {
      ctx.strokeStyle = '#4ade80'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      const sPt = worldToGrid(trace.safeStart.x, trace.safeStart.z)
      ctx.moveTo((sPt[0] + 0.5) * cellPx, (sPt[1] + 0.5) * cellPx)
      trace.smoothedWorldPath.forEach((wp) => {
        const [wx, wz] = worldToGrid(wp.x, wp.z)
        ctx.lineTo((wx + 0.5) * cellPx, (wz + 0.5) * cellPx)
      })
      ctx.stroke()
    }

    // Start & Goal markers
    const [sx, sz] = trace.startCell
    ctx.fillStyle = '#38bdf8'
    ctx.beginPath()
    ctx.arc((sx + 0.5) * cellPx, (sz + 0.5) * cellPx, cellPx * 0.6, 0, Math.PI * 2)
    ctx.fill()

    const [gx, gz] = trace.goalCell
    ctx.fillStyle = '#22c55e'
    ctx.beginPath()
    ctx.arc((gx + 0.5) * cellPx, (gz + 0.5) * cellPx, cellPx * 0.65, 0, Math.PI * 2)
    ctx.fill()
  }, [activeTab, snapshot, trace, animProgress, showRawPath, showSmoothedPath])

  const handleCanvasClick = (e) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const u = Math.max(0, Math.min(0.999, (e.clientX - rect.left) / rect.width))
    const v = Math.max(0, Math.min(0.999, (e.clientY - rect.top) / rect.height))
    const gx = Math.floor(u * snapshot.dim)
    const gz = Math.floor(v * snapshot.dim)
    const world = gridToWorld(gx, gz)
    emitSound('click')
    setGoalPt({ x: world.x, z: world.z })
  }

  const handleWalk3DAvatar = () => {
    emitSound('panelOpen')
    const store = useStore.getState()
    store.setShowPortfolioOS(false)
    if (store.activePanel) store.closePanel()
    emitGameWalkTo({ x: trace.safeGoal.x, z: trace.safeGoal.z })
  }

  // Sorting Lab State
  const [sortAlgo, setSortAlgo] = useState('quicksort')
  const [sortSeed, setSortSeed] = useState(42)
  const [sortSpeed, setSortSpeed] = useState(1)
  const [isSorting, setIsSorting] = useState(false)
  const [sortStepIdx, setSortStepIdx] = useState(0)

  const sortData = useMemo(() => {
    const sample = createSampleArray(24, sortSeed)
    return generateSortSteps(sample, sortAlgo)
  }, [sortSeed, sortAlgo])

  useEffect(() => {
    setIsSorting(false)
    setSortStepIdx(0)
  }, [sortAlgo, sortSeed])

  useEffect(() => {
    if (activeTab !== 'sort' || !isSorting) return undefined
    const maxIdx = Math.max(0, sortData.steps.length - 1)
    if (prefersReducedMotion()) {
      setSortStepIdx(maxIdx)
      setIsSorting(false)
      return undefined
    }

    const delayMs = sortSpeed === 2 ? 22 : 48
    const timer = setInterval(() => {
      setSortStepIdx((prev) => {
        if (prev >= maxIdx) {
          setIsSorting(false)
          clearInterval(timer)
          return prev
        }
        return prev + 1
      })
    }, delayMs)

    return () => clearInterval(timer)
  }, [activeTab, isSorting, sortData.steps.length, sortSpeed])

  const currentSortFrame = sortData.steps[sortStepIdx] || sortData.steps[0]
  const sortCompleted = sortStepIdx >= Math.max(0, sortData.steps.length - 1)

  return (
    <>
      <div className="window-menubar">
        <button
          type="button"
          className={`menu-item ${activeTab === 'astar' ? 'active-tab' : ''}`}
          onClick={() => {
            emitSound('click')
            setActiveTab('astar')
          }}
        >
          <Compass size={12} /> {t('os.codelab.tab_astar')}
        </button>
        <button
          type="button"
          className={`menu-item ${activeTab === 'sort' ? 'active-tab' : ''}`}
          onClick={() => {
            emitSound('click')
            setActiveTab('sort')
          }}
        >
          <BarChart2 size={12} /> {t('os.codelab.tab_sort')}
        </button>
      </div>

      {activeTab === 'astar' ? (
        <div className="codelab-toolbar">
          {ROUTE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="toolbar-btn"
              onClick={() => {
                emitSound('click')
                setStartPt({ x: preset.start[0], z: preset.start[1] })
                setGoalPt({ x: preset.goal[0], z: preset.goal[1] })
              }}
            >
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => {
              emitSound('click')
              setShowRawPath((v) => !v)
            }}
          >
            {t('os.codelab.raw_path')}
          </button>
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => {
              emitSound('click')
              setShowSmoothedPath((v) => !v)
            }}
          >
            {t('os.codelab.smooth_path')}
          </button>
          <button type="button" className="toolbar-btn primary" onClick={handleWalk3DAvatar}>
            <Footprints size={13} /> {t('os.codelab.walk_3d')}
          </button>
        </div>
      ) : (
        <div className="codelab-toolbar">
          {SORT_ALGORITHMS.map((algo) => (
            <button
              key={algo}
              type="button"
              className={`toolbar-btn ${sortAlgo === algo ? 'active' : ''}`}
              onClick={() => {
                emitSound('click')
                setSortAlgo(algo)
              }}
            >
              {algo === 'quicksort'
                ? 'QuickSort'
                : algo === 'mergesort'
                  ? 'MergeSort'
                  : 'InsertionSort'}
            </button>
          ))}
          <button
            type="button"
            className="toolbar-btn primary"
            onClick={() => {
              emitSound('click')
              if (sortCompleted) setSortStepIdx(0)
              setIsSorting((v) => !v)
            }}
          >
            {isSorting ? <Pause size={13} /> : <Play size={13} />}
            {isSorting ? t('os.codelab.pause') : t('os.codelab.run')}
          </button>
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => {
              emitSound('click')
              setSortSeed((s) => s + 17)
            }}
          >
            <Shuffle size={13} /> {t('os.codelab.shuffle')}
          </button>
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => {
              emitSound('click')
              setSortSpeed((s) => (s === 1 ? 2 : 1))
            }}
          >
            {sortSpeed}x
          </button>
        </div>
      )}

      <div className="window-content codelab-content">
        {activeTab === 'astar' ? (
          <div className="codelab-astar-layout">
            <canvas
              ref={canvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              className="codelab-grid-canvas"
              onClick={handleCanvasClick}
            />
            <div className="codelab-metrics-col">
              <div className="codelab-stat-box">
                <span>{t('os.codelab.explored')}</span>
                <strong>{trace.exploredCount} cells</strong>
              </div>
              <div className="codelab-stat-box">
                <span>{t('os.codelab.distance')}</span>
                <strong>{trace.pathLengthMeters} m</strong>
              </div>
              <div className="codelab-stat-box">
                <span>{t('os.codelab.waypoints')}</span>
                <strong>{trace.smoothedWorldPath.length}</strong>
              </div>
              <div className="codelab-legend">
                <div>
                  <span className="legend-dot cyan" /> {t('os.codelab.explored')}
                </div>
                <div>
                  <span className="legend-dot amber" /> {t('os.codelab.raw_path')}
                </div>
                <div>
                  <span className="legend-dot green" /> {t('os.codelab.smooth_path')}
                </div>
              </div>
              <p className="codelab-hint">{t('os.codelab.click_grid_hint')}</p>
            </div>
          </div>
        ) : (
          <div className="codelab-sort-layout">
            <div className="codelab-bars-wrap">
              {(currentSortFrame?.array || []).map((val, idx) => {
                const isSwapped = currentSortFrame.swapped.includes(idx)
                const isActive = currentSortFrame.active.includes(idx)
                const cls = sortCompleted
                  ? 'done'
                  : isSwapped
                    ? 'swapped'
                    : isActive
                      ? 'active'
                      : ''
                return (
                  <div
                    key={idx}
                    className={`codelab-bar ${cls}`}
                    style={{ height: `${Math.max(10, val)}%` }}
                    title={String(val)}
                  />
                )
              })}
            </div>
            <div className="codelab-sort-metrics">
              <span>
                {t('os.codelab.comparisons')}:{' '}
                <strong>{currentSortFrame?.comparisons ?? 0}</strong>
              </span>
              <span>
                {t('os.codelab.swaps')}: <strong>{currentSortFrame?.swaps ?? 0}</strong>
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="window-statusbar">
        <span className="statusbar-item">
          {activeTab === 'astar'
            ? `Grid ${snapshot.dim}×${snapshot.dim} (${snapshot.cellSize}m)`
            : sortAlgo.toUpperCase()}
        </span>
        <span className="statusbar-item">
          {activeTab === 'astar'
            ? `(${trace.safeGoal.x.toFixed(1)}, ${trace.safeGoal.z.toFixed(1)})`
            : `${sortStepIdx + 1}/${sortData.steps.length}`}
        </span>
      </div>
    </>
  )
}
