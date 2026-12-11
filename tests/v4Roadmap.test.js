import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { shouldPause3DCanvas } from '../src/utils/uiLayoutState.js'
import { parseRoomUrlParams, buildRoomShareUrl } from '../src/utils/roomUrlParams.js'
import {
  detectMultiRoomIntents,
  askPortfolioCompanion,
  recordAIFeedback,
  getAIFeedbackSummary,
} from '../src/services/aiCompanionService.js'
import { projects } from '../src/data/portfolio.js'

describe('v4.2 -> v4.6 Roadmap Features & Regressions', () => {
  it('pauses 3D canvas only for full-screen opaque overlays (QuickCV, OS, Admin)', () => {
    assert.equal(shouldPause3DCanvas({}), false)
    assert.equal(shouldPause3DCanvas({ activePanel: 'projects' }), false)
    assert.equal(shouldPause3DCanvas({ activePanel: 'playground' }), false)
    assert.equal(shouldPause3DCanvas({ showPhotoMode: true }), false)
    assert.equal(shouldPause3DCanvas({ showQuickCV: true }), true)
    assert.equal(shouldPause3DCanvas({ showPortfolioOS: true }), true)
    assert.equal(shouldPause3DCanvas({ showAdmin: true }), true)
  })

  it('parses valid recruiter flags & room mood URL overrides while ignoring invalid values', () => {
    const parsed = parseRoomUrlParams(
      '?recruiter=1&preset=rainy&wall=sage&rug=matcha&led=cyan&cat=snow&space=balcony',
      '/'
    )
    assert.equal(parsed.startRecruiterTour, true)
    assert.equal(parsed.openCV, false)
    assert.deepEqual(parsed.moodOverrides, {
      lightingPreset: 'rainy',
      wallTheme: 'sage',
      rugTheme: 'matcha',
      deskLedTheme: 'cyan',
      catTheme: 'snow',
      activeSpace: 'balcony',
    })

    const unsafe = parseRoomUrlParams('?preset=xss&wall=evil&space=mars&cv=1', '/admin')
    assert.equal(unsafe.openCV, true)
    assert.equal(unsafe.openAdmin, true)
    assert.deepEqual(unsafe.moodOverrides, {})

    const rebuilt = buildRoomShareUrl('https://www.nghiaroom.cv', '/', {
      lightingPreset: 'sunset',
      isNightMode: false,
      wallTheme: 'midnight',
      rugTheme: 'indigo',
      deskLedTheme: 'amber',
      catTheme: 'ginger',
      activeSpace: 'balcony',
    })
    assert.ok(rebuilt.includes('preset=sunset'))
    assert.ok(rebuilt.includes('wall=midnight'))
    assert.ok(rebuilt.includes('space=balcony'))
  })

  it('detects multi-step 3D room commands & executes SSE streamed Edge replies cleanly', async () => {
    const effects = detectMultiRoomIntents('ra ban công buổi tối và bật nhạc lo-fi')
    assert.equal(effects.length, 3)
    assert.deepEqual(effects, [
      { type: 'lighting', target: 'night' },
      { type: 'balcony' },
      { type: 'music' },
    ])

    const ssePayload = [
      'event: meta\n',
      'data: {"mode":"edge","model":"gemini-3.5-flash-lite","actions":[{"type":"quickcv","labelKey":"game.ai.action_open_quickcv"}],"followUps":["Tech Stack"]}\n\n',
      'event: delta\n',
      'data: {"text":"Xin chào "}\n\n',
      'event: delta\n',
      'data: {"text":"từ streaming!"}\n\n',
      'event: done\n',
      'data: {"ok":true}\n\n',
    ]

    const mockFetch = async (_url, init) => {
      const body = JSON.parse(init.body)
      assert.equal(body.stream, true)
      const stream = new ReadableStream({
        start(controller) {
          const encoder = new TextEncoder()
          ssePayload.forEach((chunk) => controller.enqueue(encoder.encode(chunk)))
          controller.close()
        },
      })
      return new Response(stream, {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' },
      })
    }

    const deltas = []
    const res = await askPortfolioCompanion({
      message: 'Hãy phân tích kiến trúc dự án',
      lang: 'vi',
      endpointOverride: 'https://edge.example.com/ai',
      fetchImpl: mockFetch,
      onDelta: (partial) => deltas.push(partial),
    })

    assert.equal(res.routedBy, 'edge')
    assert.equal(res.reply, 'Xin chào từ streaming!')
    assert.deepEqual(deltas, ['Xin chào ', 'Xin chào từ streaming!'])
  })

  it('stores and summarizes AI Companion 👍/👎 feedback without throwing in Node or browser', () => {
    const store = new Map()
    globalThis.localStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
    }

    recordAIFeedback({
      messageId: 'm1',
      prompt: 'Stack?',
      replyPreview: 'React, Node.js',
      rating: 'up',
      mode: 'local',
    })
    recordAIFeedback({
      messageId: 'm2',
      prompt: 'Compare?',
      replyPreview: 'Detailed answer',
      rating: 'down',
      mode: 'edge',
    })

    const summary = getAIFeedbackSummary()
    assert.equal(summary.total, 2)
    assert.equal(summary.upCount, 1)
    assert.equal(summary.downCount, 1)
    assert.equal(summary.helpfulRate, 50)
    delete globalThis.localStorage
  })

  it('ensures all portfolio projects include bilingual case studies & sw.js uses Cache-First for hashed /assets/', () => {
    for (const p of projects) {
      assert.ok(p.caseStudy?.problem && p.caseStudy?.architecture && p.caseStudy?.impact)
      assert.ok(p.caseStudyEn?.problem && p.caseStudyEn?.architecture && p.caseStudyEn?.impact)
    }

    const swSrc = fs.readFileSync(path.resolve('public/sw.js'), 'utf8')
    assert.match(swSrc, /CACHE_NAME\s*=\s*'pixel-room-v5\.2'/)
    assert.match(swSrc, /url\.pathname\.startsWith\('\/assets\/'\)/)
    assert.match(swSrc, /if\s*\(cached\)\s*return\s*cached/)
  })
})
