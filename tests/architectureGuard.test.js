import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { IMAGES } from '../src/data/images.js'

function walkFiles(dir, exts) {
  const results = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, exts))
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full)
    }
  }
  return results
}

function stripBlockComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '')
}

describe('GEMINI.md 3D performance & architecture invariants', () => {
  it('uses zero backdrop-filter / backdrop-blur / backdropFilter in active CSS and JS/JSX code', () => {
    const files = walkFiles(path.resolve('src'), ['.css', '.js', '.jsx'])
    const offenders = []
    for (const file of files) {
      const cleaned = stripBlockComments(fs.readFileSync(file, 'utf8'))
      if (/backdrop-filter|backdrop-blur|backdropFilter/.test(cleaned)) {
        offenders.push(path.relative(process.cwd(), file))
      }
    }
    assert.deepEqual(offenders, [], `Found forbidden backdrop-filter in: ${offenders.join(', ')}`)
  })

  it('has zero misplaced rotation props directly on Three.js Geometry JSX tags', () => {
    const roomFiles = walkFiles(path.resolve('src/components/Room'), ['.jsx'])
    const offenders = []
    for (const file of roomFiles) {
      const content = fs.readFileSync(file, 'utf8')
      if (/Geometry[^>]*rotation=/.test(content)) {
        offenders.push(path.relative(process.cwd(), file))
      }
    }
    assert.deepEqual(offenders, [], `Found geometry rotation prop in: ${offenders.join(', ')}`)
  })

  it('avoids matrixAutoUpdate={false} in Room JSX components', () => {
    const roomFiles = walkFiles(path.resolve('src/components/Room'), ['.jsx'])
    const offenders = []
    for (const file of roomFiles) {
      const content = fs.readFileSync(file, 'utf8')
      if (/matrixAutoUpdate=\{\s*false\s*\}/.test(content)) {
        offenders.push(path.relative(process.cwd(), file))
      }
    }
    assert.deepEqual(offenders, [], `Found matrixAutoUpdate={false} in: ${offenders.join(', ')}`)
  })

  it('isolates static @supabase/supabase-js imports strictly to supabaseClient.js', () => {
    const srcFiles = walkFiles(path.resolve('src'), ['.js', '.jsx'])
    const offenders = []
    for (const file of srcFiles) {
      const rel = path.relative(process.cwd(), file).replace(/\\/g, '/')
      if (rel === 'src/services/supabaseClient.js') continue
      const content = fs.readFileSync(file, 'utf8')
      if (/from\s+['"]@supabase\/supabase-js['"]/.test(content)) {
        offenders.push(rel)
      }
    }
    assert.deepEqual(offenders, [], `Found direct Supabase SDK import in: ${offenders.join(', ')}`)
  })

  it('preserves Orthographic-safe PostProcessing (no N8AO, Bloom threshold >= 1.0)', () => {
    const pp = fs.readFileSync(path.resolve('src/components/Room/PostProcessingEffects.jsx'), 'utf8')
    assert.equal(/\bN8AO\b/.test(pp), false)
    const match = pp.match(/luminanceThreshold=\{([0-9.]+)\}/)
    assert.ok(match, 'Bloom luminanceThreshold prop must be explicitly defined')
    assert.ok(Number(match[1]) >= 1.0, `Bloom threshold must be >= 1.0, got ${match[1]}`)
  })

  it('contains non-empty cloud schemas and Edge AI function artifacts', () => {
    const required = [
      'supabase/schema_v3.sql',
      'supabase/schema_v3_1_security.sql',
      'supabase/schema_v3_3_studio.sql',
      'supabase/functions/ai-companion/index.ts',
    ]
    for (const rel of required) {
      const full = path.resolve(rel)
      assert.equal(fs.existsSync(full), true, `Missing required file: ${rel}`)
      assert.ok(fs.readFileSync(full, 'utf8').trim().length > 100, `Empty artifact: ${rel}`)
    }
  })

  it('has zero PASTE_ placeholders, valid local project SVGs, SEO files, and Node 22 CI gate', () => {
    const imagesSrc = fs.readFileSync(path.resolve('src/data/images.js'), 'utf8')
    assert.equal(/PASTE_/.test(imagesSrc), false, 'Found placeholder PASTE_ URL in src/data/images.js')

    for (const key of ['project1', 'project2', 'project3', 'project4']) {
      const val = IMAGES[key]
      assert.ok(typeof val === 'string' && val.length > 0, `Missing IMAGES.${key}`)
      if (val.startsWith('/assets/')) {
        const assetPath = path.resolve('public', val.slice(1))
        assert.equal(fs.existsSync(assetPath), true, `Missing public asset: ${val}`)
      }
    }

    for (const seoFile of ['public/robots.txt', 'public/sitemap.xml']) {
      const full = path.resolve(seoFile)
      assert.equal(fs.existsSync(full), true, `Missing SEO artifact: ${seoFile}`)
      assert.ok(fs.readFileSync(full, 'utf8').trim().length > 20, `Empty SEO artifact: ${seoFile}`)
    }

    const ci = fs.readFileSync(path.resolve('.github/workflows/deploy.yml'), 'utf8')
    assert.match(ci, /node-version:\s*22/)
    assert.match(ci, /npm run check/)
  })

  it('uses InstancedMesh consolidation across high-repetition 3D room components', () => {
    const instancedComponents = [
      'src/components/Room/Floor.jsx',
      'src/components/Room/Window.jsx',
      'src/components/Room/DeskSetup.jsx',
      'src/components/Room/Cabinet.jsx',
      'src/components/Room/RecordPlayer.jsx',
      'src/components/Room/Plant.jsx',
      'src/components/Room/Shelf.jsx',
      'src/components/Room/GitHubWallBoard.jsx',
      'src/components/Room/BalconyDiorama.jsx',
      'src/components/Room/BalconyProps.jsx',
    ]
    for (const rel of instancedComponents) {
      const content = fs.readFileSync(path.resolve(rel), 'utf8')
      assert.equal(
        /<instancedMesh\b/.test(content),
        true,
        `Expected <instancedMesh> draw-call consolidation in ${rel}`
      )
    }
  })

  it('enforces startup performance invariants (lazy 3D subsystems, compileAsync, sync viewport detection, lean shadows/geometry)', () => {
    const appSrc = fs.readFileSync(path.resolve('src/App.jsx'), 'utf8')
    assert.match(appSrc, /lazy\(\(\)\s*=>\s*import\(['"]\.\/components\/Room\/BalconyDiorama['"]\)\)/)
    assert.match(appSrc, /lazy\(\(\)\s*=>\s*import\(['"]\.\/components\/Room\/PostProcessingEffects['"]\)\)/)
    assert.match(appSrc, /gl\.compileAsync\(/)

    const mobileSrc = fs.readFileSync(path.resolve('src/utils/useMobile.js'), 'utf8')
    assert.match(mobileSrc, /function\s+detectDeviceMetrics\s*\(/)
    assert.match(mobileSrc, /useState\(\(\)\s*=>\s*detectDeviceMetrics\(\)\)/)

    const roomFiles = walkFiles(path.resolve('src/components/Room'), ['.js', '.jsx'])
    const heavySmoothness = []
    const eagerTexturePool = []
    let castShadowCount = 0

    for (const file of roomFiles) {
      const rel = path.relative(process.cwd(), file).replace(/\\/g, '/')
      const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/)
      lines.forEach((line, idx) => {
        if (/smoothness=\{[46]\}/.test(line)) {
          heavySmoothness.push(`${rel}:${idx + 1}`)
        }
        if (/^[^ \t].*texturePool\.get/.test(line)) {
          eagerTexturePool.push(`${rel}:${idx + 1}`)
        }
        if (/castShadow/.test(line)) {
          castShadowCount += 1
        }
      })
    }

    assert.deepEqual(
      heavySmoothness,
      [],
      `Found high RoundedBox smoothness (>2) in: ${heavySmoothness.join(', ')}`
    )
    assert.deepEqual(
      eagerTexturePool,
      [],
      `Found top-level module TexturePool call in: ${eagerTexturePool.join(', ')}`
    )
    assert.ok(
      castShadowCount <= 130,
      `Expected Room castShadow count <= 130 to limit shadow map passes, got ${castShadowCount}`
    )

    const roomSrc = fs.readFileSync(path.resolve('src/components/Room/Room.jsx'), 'utf8')
    assert.match(roomSrc, /lazy\(\(\)\s*=>\s*import\(['"]\.\/AtmosphericParticles['"]\)\)/)
    assert.match(roomSrc, /lazy\(\(\)\s*=>\s*import\(['"]\.\/HiddenCollectibles['"]\)\)/)

    const tvSetupSrc = fs.readFileSync(path.resolve('src/components/Room/TVSetup.jsx'), 'utf8')
    assert.match(tvSetupSrc, /lazy\(\(\)\s*=>\s*import\(['"]\.\/TVScreen['"]\)\)/)

    const deskSrc = fs.readFileSync(path.resolve('src/components/Room/DeskSetup.jsx'), 'utf8')
    assert.match(deskSrc, /function\s+KeyboardKeysInstanced/)
    assert.match(deskSrc, /KEYBOARD_KEY_COUNT/)
  })
})
