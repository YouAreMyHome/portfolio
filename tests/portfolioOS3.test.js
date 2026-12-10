import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import useStore from '../src/store/useStore.js'
import { consumePendingOSApp } from '../src/utils/eventBus.js'
import {
  WALLPAPERS,
  SNAP_MODES,
  computeSnapRect,
  clampWindowBounds,
  bringWindowToFront,
  filterLauncherItems,
} from '../src/components/PortfolioOS/windowManager.js'
import {
  SORT_ALGORITHMS,
  createSampleArray,
  generateSortSteps,
} from '../src/components/PortfolioOS/lab/sortingEngine.js'
import {
  BEAT_PRESETS,
  BEAT_STEPS,
  BEAT_TRACKS,
  MAX_BPM,
  MIN_BPM,
  clampBpm,
  clonePattern,
  countActiveSteps,
  createEmptyPattern,
  stepDurationMs,
  toggleBeatCell,
} from '../src/components/PortfolioOS/audio/beatEngine.js'

describe('PortfolioOS 3.0 CodeLab sortingEngine & Lo-Fi beatEngine', () => {
  it('sorts sample and reversed arrays deterministically across all 3 algorithms', () => {
    const inputs = [
      createSampleArray(20, 77),
      [99, 80, 64, 52, 41, 33, 25, 19, 12, 10],
    ]

    for (const algo of SORT_ALGORITHMS) {
      for (const sample of inputs) {
        const expected = [...sample].sort((a, b) => a - b)
        const result = generateSortSteps(sample, algo)

        assert.deepEqual(result.sortedArray, expected, `${algo} failed to sort ascending`)
        assert.ok(Array.isArray(result.steps) && result.steps.length >= 2)
        const lastFrame = result.steps[result.steps.length - 1]
        assert.deepEqual(lastFrame.array, expected)
        assert.ok(result.comparisons >= sample.length - 1)
      }
    }
  })

  it('maintains 4x16 beat preset matrix integrity and immutable step toggles', () => {
    for (const preset of Object.values(BEAT_PRESETS)) {
      for (const track of BEAT_TRACKS) {
        const row = preset.pattern[track.id]
        assert.ok(Array.isArray(row) && row.length === BEAT_STEPS)
      }
      assert.ok(countActiveSteps(preset.pattern) > 0)
    }

    const empty = createEmptyPattern()
    assert.equal(countActiveSteps(empty), 0)

    const toggled = toggleBeatCell(empty, 'kick', 0)
    assert.equal(toggled.kick[0], true)
    assert.equal(empty.kick[0], false)

    const cloned = clonePattern(toggled)
    cloned.kick[0] = false
    assert.equal(toggled.kick[0], true)
  })

  it('clamps BPM safely and computes straight vs swing 16th-note durations', () => {
    assert.equal(clampBpm(20), MIN_BPM)
    assert.equal(clampBpm(240), MAX_BPM)
    assert.equal(clampBpm(84), 84)

    const straight = stepDurationMs(100, 0, false)
    assert.equal(straight, 150)

    const swingEven = stepDurationMs(100, 0, true)
    const swingOdd = stepDurationMs(100, 1, true)
    assert.ok(swingEven > straight && swingOdd < straight)
  })
})

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

describe('Widow 11 Pro Max windowManager & full-viewport host architecture', () => {
  it('computes snap layouts cleanly for left, right, maximize, and center modes', () => {
    const left = computeSnapRect('left', 1440, 900)
    const right = computeSnapRect('right', 1440, 900)
    const max = computeSnapRect('maximize', 1440, 900)
    const center = computeSnapRect('center', 1440, 900)

    assert.equal(Object.keys(WALLPAPERS).length, 3)
    assert.ok(SNAP_MODES.includes('left') && SNAP_MODES.includes('maximize'))
    assert.ok(left.width < 1440 && right.x >= left.x + left.width)
    assert.equal(max.width, 1440)
    assert.equal(max.isMaximized, true)
    assert.ok(center.x > 0 && center.y > 0)
  })

  it('clamps window bounds and brings active windows to front deterministically', () => {
    const clamped = clampWindowBounds(
      { x: -500, y: -120 },
      { width: 640, height: 420 },
      1280,
      800
    )
    assert.equal(clamped.x, 0)
    assert.equal(clamped.y, 0)
    assert.equal(clamped.width, 640)
    assert.equal(clamped.height, 420)

    const updated = bringWindowToFront(
      [
        { id: 'terminal', zIndex: 101, isMinimized: true },
        { id: 'projects', zIndex: 104, isMinimized: false },
      ],
      'terminal'
    )
    const terminalWin = updated.find((w) => w.id === 'terminal')
    assert.equal(terminalWin.zIndex, 105)
    assert.equal(terminalWin.isMinimized, false)

    const filtered = filterLauncherItems(
      [
        { id: 'terminal', name: 'Terminal', subtitle: 'Shell', keywords: 'bash nova42' },
        { id: 'projects', name: 'Projects', subtitle: 'Portfolio', keywords: 'apps react' },
      ],
      'nova42'
    )
    assert.equal(filtered.length, 1)
    assert.equal(filtered[0].id, 'terminal')
  })

  it('mounts Widow 11 Pro Max as a full-viewport host and removes 3D tilted Html transform', () => {
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8')
    const configSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/PortfolioOS/osConfig.js'),
      'utf8'
    )
    const deskSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/Room/DeskSetup.jsx'),
      'utf8'
    )

    assert.match(appSrc, /<PortfolioOS\b/)
    assert.match(configSrc, /OS_NAME\s*=\s*['"]Widow 11 Pro Max['"]/)
    assert.doesNotMatch(deskSrc, /<PortfolioOSDesktop/)
  })

  it('embeds Admin CMS inside Widow 11 Pro Max and routes /admin + openAdmin() cleanly', () => {
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.jsx'), 'utf8')
    const osSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/PortfolioOS/PortfolioOS.jsx'),
      'utf8'
    )
    const adminAppPath = path.join(ROOT, 'src/components/PortfolioOS/apps/AdminApp.jsx')
    const adminLayoutSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/Admin/AdminLayout.jsx'),
      'utf8'
    )
    const adminLoginSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/Admin/AdminLogin.jsx'),
      'utf8'
    )

    assert.equal(fs.existsSync(adminAppPath), true)
    const adminAppSrc = fs.readFileSync(adminAppPath, 'utf8')
    assert.match(adminAppSrc, /AdminLogin/)
    assert.match(adminAppSrc, /AdminLayout/)

    assert.doesNotMatch(appSrc, /<AdminIndex/)
    assert.match(appSrc, /openAdmin\(\)/)
    assert.match(osSrc, /\badmin\s*:/)
    assert.match(osSrc, /\.\/apps\/AdminApp/)
    assert.doesNotMatch(adminLayoutSrc, /fixed inset-0 z-\[100\]/)
    assert.doesNotMatch(adminLoginSrc, /fixed inset-0 z-\[100\]/)

    const st = useStore.getState()
    st.setShowPortfolioOS(false)
    consumePendingOSApp()
    st.openAdmin()
    assert.equal(useStore.getState().showPortfolioOS, true)
    assert.equal(consumePendingOSApp(), 'admin')
    st.setShowPortfolioOS(false)
  })
})
