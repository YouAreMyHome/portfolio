import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { getIsStudioDark, selectIsStudioDark } from '../src/utils/uiLayoutState.js'

const read = (p) => fs.readFileSync(path.resolve(p), 'utf8')
const UI_DIR = path.resolve('src/components/UI')

function walk(dir, exts) {
  const out = []
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name)
    if (e.isDirectory()) out.push(...walk(full, exts))
    else if (exts.some((x) => e.name.endsWith(x))) out.push(full)
  }
  return out
}

function flatten(obj, prefix = '') {
  const keys = []
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) keys.push(...flatten(v, key))
    else keys.push(key)
  }
  return keys
}

const LANDSCAPE_QUERY = /@media\s*\(max-height:\s*520px\)\s*and\s*\(orientation:\s*landscape\)/

describe('Studio dark/light theme helper', () => {
  it('maps lighting presets to dark/light correctly', () => {
    assert.equal(getIsStudioDark(false, 'morning'), false)
    assert.equal(getIsStudioDark(false, undefined), false)
    assert.equal(getIsStudioDark(false, 'sunset'), true)
    assert.equal(getIsStudioDark(false, 'rainy'), true)
    assert.equal(getIsStudioDark(false, 'aurora'), true)
    assert.equal(getIsStudioDark(true, 'morning'), true)
  })

  it('selector reads isNightMode and lightingPreset from state', () => {
    assert.equal(selectIsStudioDark({ isNightMode: false, lightingPreset: 'morning' }), false)
    assert.equal(selectIsStudioDark({ isNightMode: true, lightingPreset: 'morning' }), true)
    assert.equal(selectIsStudioDark({ isNightMode: false, lightingPreset: 'rainy' }), true)
  })
})

describe('Global CSS mobile safety', () => {
  const css = read('src/index.css')

  it('never forces 44px min size on all buttons/links', () => {
    assert.equal(/button,\s*a,\s*\[role="button"\]\s*\{[^}]*min-(height|width):\s*44px/.test(css), false)
  })

  it('defines Studio v5 tokens and safe-area anchors in :root', () => {
    for (const token of [
      '--studio-font', '--studio-mono', '--studio-backdrop', '--studio-backdrop-dark',
      '--studio-card', '--studio-card-dark', '--studio-danger', '--studio-success',
      '--hud-safe-top', '--hud-safe-bottom', '--hud-safe-left', '--hud-safe-right',
    ]) {
      assert.ok(css.includes(`${token}:`), `Missing token ${token}`)
    }
  })

  it('has no leftover !important panel overrides', () => {
    assert.equal(/\.panel-container[^{]*\{[^}]*!important/.test(css), false)
  })
})

describe('CSS variable integrity', () => {
  it('every var(--studio-*|--hud-*) used in src CSS is defined in index.css', () => {
    const root = read('src/index.css')
    const defined = new Set(Array.from(root.matchAll(/(--(?:studio|hud)-[\w-]+)\s*:/g)).map((m) => m[1]))
    const missing = []
    for (const file of walk(path.resolve('src'), ['.css'])) {
      const text = fs.readFileSync(file, 'utf8')
      for (const m of text.matchAll(/var\((--(?:studio|hud)-[\w-]+)/g)) {
        if (!defined.has(m[1])) missing.push(`${path.relative(process.cwd(), file)}: ${m[1]}`)
      }
    }
    assert.deepEqual([...new Set(missing)], [])
  })
})

describe('Modals and overlays are Studio-themed', () => {
  const THEMED = [
    'PanelOverlay', 'GuestbookOverlay', 'LeaderboardOverlay', 'PhotoMode', 'KanbanOverlay',
    'MusicPlayer', 'WorkstationOverlay', 'TVGameOverlay', 'DiscoveryToast', 'ClockTimeDisplay',
    'MobileGameControls', 'AICompanionModal',
  ]

  for (const name of THEMED) {
    it(`${name} subscribes to selectIsStudioDark`, () => {
      assert.ok(read(`src/components/UI/${name}.jsx`).includes('selectIsStudioDark'))
    })
  }

  it('overlay CSS defines a .dark variant', () => {
    for (const name of ['Panels', 'GuestbookOverlay', 'LeaderboardOverlay', 'PhotoMode', 'KanbanOverlay', 'MobileGameControls']) {
      assert.ok(/\.dark\b/.test(read(`src/components/UI/${name}.css`)), `${name}.css lacks .dark`)
    }
  })

  it('MobileGameControls has no hardcoded inline navy/cyan styles', () => {
    const jsx = read('src/components/UI/MobileGameControls.jsx')
    assert.equal(/rgba\(15,\s*23,\s*42/.test(jsx), false)
    assert.equal(/#38bdf8|#f59e0b/.test(jsx.replace(/color:\s*isDark[^\n]*/g, '')), false)
  })
})

describe('Responsive layouts', () => {
  const RESPONSIVE = [
    'HUD', 'GameHUD', 'SocialDock', 'Panels', 'GuestbookOverlay', 'LeaderboardOverlay',
    'PhotoMode', 'KanbanOverlay', 'MusicPlayer', 'WorkstationOverlay', 'TVGame',
    'ExplorationJournal', 'CustomizerModal', 'AICompanionModal', 'DialogueBox',
    'CommandPalette', 'QuickCVOverlay', 'PolaroidLightbox', 'MobileGameControls',
    'DiscoveryToast', 'ClockTime',
  ]

  for (const name of RESPONSIVE) {
    it(`${name}.css handles mobile landscape`, () => {
      assert.ok(LANDSCAPE_QUERY.test(read(`src/components/UI/${name}.css`)))
    })
  }

  it('mobile bottom sheets use dynamic viewport height (dvh)', () => {
    for (const name of ['Panels', 'GuestbookOverlay', 'LeaderboardOverlay', 'PhotoMode', 'KanbanOverlay']) {
      assert.ok(read(`src/components/UI/${name}.css`).includes('dvh'), `${name}.css lacks dvh`)
    }
  })

  it('portrait mode switcher sits below the explorer card (zero overlap)', () => {
    const css = read('src/components/UI/GameHUD.css')
    const card = css.match(/\.game-explorer-card\s*\{[^}]*height:\s*(\d+)px/g)
    assert.ok(card, 'portrait explorer card height not defined')
    const cardH = Number(card[card.length - 1].match(/height:\s*(\d+)px/)[1])
    const offset = Number(css.match(/\.game-center-stack\s*\{\s*top:\s*calc\(var\(--hud-safe-top\)\s*\+\s*(\d+)px\)/)[1])
    assert.ok(offset > cardH, `center stack offset ${offset}px must exceed card height ${cardH}px`)
  })

  it('floating dock and sheets stay below fullscreen overlays (z-index)', () => {
    for (const name of ['GameHUD', 'HUD', 'SocialDock', 'MobileGameControls']) {
      const zs = Array.from(read(`src/components/UI/${name}.css`).matchAll(/z-index:\s*(\d+)/g)).map((m) => Number(m[1]))
      for (const z of zs) assert.ok(z < 100, `${name}.css z-index ${z} should be < 100`)
    }
  })
})

describe('Mobile HUD interaction rules', () => {
  it('Social dock bar is hidden on compact viewports (opened via dock button)', () => {
    const css = read('src/components/UI/SocialDock.css')
    assert.ok(/@media \(max-width: 768px\)\s*\{\s*\.social-dock-bar\s*\{\s*display:\s*none/.test(css))
  })

  it('Minimap hidden on compact/landscape mobile', () => {
    assert.ok(/max-height:\s*520px\)\s*and\s*\(orientation:\s*landscape\)\s*\{\s*\.room-minimap-wrap\s*\{\s*display:\s*none/.test(read('src/components/UI/RoomMinimap.css')))
  })

  it('GameHUD swaps the Journal dock button for Social on touch/compact', () => {
    const jsx = read('src/components/UI/GameHUD.jsx')
    assert.ok(jsx.includes('isCompactDock'))
    assert.ok(jsx.includes('toggleSocialPanel'))
  })

  it('ProximityPrompt3D drops the keyboard [E] keycap on touch devices', () => {
    const jsx = read('src/components/Room/ProximityPrompt3D.jsx')
    assert.ok(jsx.includes('isTouchDevice ?'))
  })

  it('PhotoMode close button lives inside the modal header (no negative offset)', () => {
    const jsx = read('src/components/UI/PhotoMode.jsx')
    assert.equal(/-top-11/.test(jsx), false)
    assert.ok(jsx.includes('photo-header'))
  })
})

describe('i18n parity for UI strings', () => {
  const vi = JSON.parse(read('src/i18n/locales/vi/common.json'))
  const en = JSON.parse(read('src/i18n/locales/en/common.json'))

  it('vi and en have identical key sets', () => {
    const a = new Set(flatten(vi))
    const b = new Set(flatten(en))
    assert.deepEqual([...a].filter((k) => !b.has(k)), [], 'keys missing in en')
    assert.deepEqual([...b].filter((k) => !a.has(k)), [], 'keys missing in vi')
  })

  it('guestbook and leaderboard sections are fully translated', () => {
    for (const lang of [vi, en]) {
      for (const k of ['title', 'subtitle', 'loading', 'empty']) {
        assert.ok(lang.guestbook[k] || lang.leaderboard[k])
      }
      assert.equal(Object.keys(lang.guestbook.colors).length, 5)
    }
  })

  it('every t(\'guestbook.*\'/\'leaderboard.*\') key used in JSX exists', () => {
    const keys = new Set(flatten(vi))
    const used = []
    for (const name of ['GuestbookOverlay', 'LeaderboardOverlay']) {
      for (const m of read(`src/components/UI/${name}.jsx`).matchAll(/t\(['`]((?:guestbook|leaderboard)\.[\w.]+)['`]\)/g)) used.push(m[1])
    }
    assert.ok(used.length > 0)
    assert.deepEqual(used.filter((k) => !keys.has(k)), [])
  })
})

describe('Style hygiene across UI components', () => {
  it('UI CSS never uses the retro pixel/monospace body font for HUD text', () => {
    const offenders = []
    for (const file of walk(UI_DIR, ['.css'])) {
      if (/ErrorBoundary|TransitionOverlay|WelcomeScreen/.test(file)) continue
      if (/font-family:\s*'(VT323|Press Start 2P)'/.test(fs.readFileSync(file, 'utf8'))) offenders.push(path.basename(file))
    }
    assert.deepEqual(offenders, [])
  })
})

function readPngDimensions(relPath) {
  const buf = fs.readFileSync(path.resolve(relPath))
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${relPath} must be a valid PNG`)
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  }
}

describe('SEO Thumbnail & Open Graph Metadata', () => {
  it('provides valid 1200x630 OG image and 1280x720 website thumbnail PNGs', () => {
    assert.deepEqual(readPngDimensions('public/og-image.png'), { width: 1200, height: 630 })
    assert.deepEqual(readPngDimensions('public/thumbnail.png'), { width: 1280, height: 720 })
  })

  it('wires og:image, twitter:image, and JSON-LD thumbnailUrl to production URLs in index.html', () => {
    const html = read('index.html')
    assert.ok(html.includes('<link rel="canonical" href="https://www.nghiaroom.cv/" />'))
    assert.ok(html.includes('<meta property="og:url" content="https://www.nghiaroom.cv/" />'))
    assert.ok(html.includes('<meta property="og:image" content="https://www.nghiaroom.cv/og-image.png" />'))
    assert.ok(html.includes('<meta property="og:image:secure_url" content="https://www.nghiaroom.cv/og-image.png" />'))
    assert.ok(html.includes('<meta property="og:image:width" content="1200" />'))
    assert.ok(html.includes('<meta property="og:image:height" content="630" />'))
    assert.ok(html.includes('<meta name="twitter:image" content="https://www.nghiaroom.cv/og-image.png" />'))

    const ldMatch = html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/)
    assert.ok(ldMatch, 'JSON-LD script must exist')
    const ld = JSON.parse(ldMatch[1])
    assert.equal(ld.url, 'https://www.nghiaroom.cv/')
    assert.equal(ld.image, 'https://www.nghiaroom.cv/og-image.png')
    assert.equal(ld.thumbnailUrl, 'https://www.nghiaroom.cv/thumbnail.png')
  })
})
