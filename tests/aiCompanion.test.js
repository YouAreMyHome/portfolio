import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {
  sanitizeHistory,
  detectRoomIntent,
  buildLocalReply,
  shouldHandleLocally,
  askPortfolioCompanion,
} from '../src/services/aiCompanionService.js'
import { DEFAULT_AI_MEMORY, sanitizeAIMemory } from '../src/services/dataService.js'

function getByPath(obj, dotPath) {
  return String(dotPath || '')
    .split('.')
    .reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj)
}

const viLocale = JSON.parse(fs.readFileSync(path.resolve('src/i18n/locales/vi/common.json'), 'utf8'))
const enLocale = JSON.parse(fs.readFileSync(path.resolve('src/i18n/locales/en/common.json'), 'utf8'))

describe('AI Companion sanitizeHistory', () => {
  it('filters invalid entries, trims, truncates to 280 chars, and caps to 8 items', () => {
    const longText = 'x'.repeat(350)
    const raw = [
      null,
      { role: 'system', text: 'ignore' },
      { role: 'user', text: '   ' },
      ...Array.from({ length: 10 }, (_, idx) => ({
        role: idx % 2 === 0 ? 'user' : 'assistant',
        text: idx === 9 ? `  ${longText}  ` : `message ${idx}`,
      })),
    ]

    const cleaned = sanitizeHistory(raw)
    assert.equal(cleaned.length, 8)
    assert.equal(cleaned[0].text, 'message 2')
    assert.equal(cleaned[7].text.length, 280)
  })
})

describe('AI Companion 3D Room Intent Detection & Command Replies', () => {
  it('detects lighting, balcony, music, tour, and walk intents accurately', () => {
    assert.deepEqual(detectRoomIntent('bật chế độ ban đêm'), {
      category: 'lighting',
      target: 'night',
      autoExecute: true,
    })
    assert.deepEqual(detectRoomIntent('Switch to rainy mood'), {
      category: 'lighting',
      target: 'rainy',
      autoExecute: true,
    })
    assert.deepEqual(detectRoomIntent('bước ra ban công'), {
      category: 'balcony',
      autoExecute: true,
    })
    assert.deepEqual(detectRoomIntent('mở nhạc lo-fi'), {
      category: 'music',
      autoExecute: true,
    })
    assert.deepEqual(detectRoomIntent('chạy tour 3d 60s'), {
      category: 'tour_express',
      autoExecute: true,
    })
    assert.deepEqual(detectRoomIntent('đi tới bàn PC'), {
      category: 'walk',
      target: 'pc',
      autoExecute: true,
    })
  })

  it('returns auto-execute effect and localized follow-ups for room commands', () => {
    const resVi = buildLocalReply('bật chế độ ban đêm', 'vi')
    assert.deepEqual(resVi.effect, { type: 'lighting', target: 'night' })
    assert.ok(resVi.actions.some((a) => a.type === 'lighting' && a.target === 'night'))
    assert.ok(Array.isArray(resVi.followUps) && resVi.followUps.length >= 2)

    const resWalk = buildLocalReply('walk to tv', 'en')
    assert.deepEqual(resWalk.effect, { type: 'walk', target: 'tv' })
    assert.equal(resWalk.actions[0].labelKey, 'game.ai.action_walk_tv')
  })
})

describe('AI Companion Local Brain deep Q&A and multi-turn context', () => {
  it('answers specific project deep-dives with GitHub links and stack', () => {
    const shn = buildLocalReply('Chi tiết dự án SHN Gear', 'vi')
    assert.ok(shn.reply.includes('SHN Gear'))
    assert.ok(shn.reply.includes('Stripe'))
    assert.ok(shn.reply.includes('https://github.com/Waito3007/SHNGear.git'))

    const hotel = buildLocalReply('Tell me about Hotel Booking project', 'en')
    assert.ok(hotel.reply.includes('Hotel Booking'))
    assert.ok(hotel.reply.includes('Cloudinary'))
  })

  it('covers skills, experience/DataCamp awards, contact, secrets with live progress, and studio', () => {
    const skillsRes = buildLocalReply('tech stack', 'en')
    assert.ok(skillsRes.reply.includes('React (90%)'))

    const certRes = buildLocalReply('kinh nghiệm và chứng chỉ DataCamp', 'vi')
    assert.ok(certRes.reply.includes('HUFLIT'))
    assert.ok(certRes.reply.includes('Intermediate SQL Server'))

    const contactRes = buildLocalReply('contact Nghia', 'en')
    assert.ok(contactRes.reply.includes('ltn66441@gmail.com'))

    const secretsRes = buildLocalReply('bí mật NOVA42', 'vi', {
      discoveredCount: 7,
      relicsCount: 4,
      shardsCount: 2,
    })
    assert.ok(secretsRes.reply.includes('7/16'))
    assert.ok(secretsRes.reply.includes('4/8'))
    assert.ok(secretsRes.reply.includes('2/4'))

    const studioRes = buildLocalReply('đổi màu tường và mùa', 'vi')
    assert.ok(studioRes.actions.some((a) => a.type === 'customizer'))
  })

  it('resolves multi-turn follow-up prompts from conversation history', () => {
    const history = [
      { role: 'user', text: 'kỹ năng của Nghĩa là gì?' },
      {
        role: 'assistant',
        text: 'Tổng quan Kỹ năng Kỹ thuật: Frontend: React (90%), TypeScript (85%)...',
      },
    ]
    const followUp = buildLocalReply('chi tiết hơn', 'vi', {}, history)
    assert.ok(followUp.reply.includes('DataCamp') || followUp.reply.includes('HUFLIT'))
  })

  it('falls back cleanly to Local Brain via askPortfolioCompanion when Edge is unset', async () => {
    const res = await askPortfolioCompanion({
      message: 'Top Projects',
      lang: 'en',
      history: [{ role: 'user', text: 'hi' }],
    })
    assert.equal(res.mode, 'local')
    assert.ok(res.reply.includes('SHN Gear'))
    assert.ok(Array.isArray(res.followUps) && res.followUps.length > 0)
  })

  it('ensures every action labelKey returned by buildLocalReply exists in vi and en i18n', () => {
    const prompts = [
      'dự án',
      'chi tiết shn gear',
      'tech stack',
      'kinh nghiệm và chứng chỉ',
      'liên hệ',
      'bí mật act 2',
      'studio màu tường',
      'bật chế độ ban đêm',
      'chuyển hoàng hôn',
      'bật trời mưa',
      'bật trời sáng',
      'bước ra ban công',
      'mở nhạc lo-fi',
      'chạy tour 60s',
      'mở lưu bút',
      'chụp ảnh polaroid',
      'mở widow 11 os',
      'xem nhật ký tiến độ',
      'đi tới bàn pc',
      'đi tới tv',
      'đi tới mèo',
      'đi tới tủ sách',
      'đi tới đĩa than',
      'đi tới giường',
      'đi tới lưu bút',
      'hello',
    ]

    for (const p of prompts) {
      for (const lang of ['vi', 'en']) {
        const res = buildLocalReply(p, lang)
        for (const act of res.actions) {
          assert.ok(
            getByPath(viLocale, act.labelKey),
            `Missing vi key ${act.labelKey} for prompt "${p}"`
          )
          assert.ok(
            getByPath(enLocale, act.labelKey),
            `Missing en key ${act.labelKey} for prompt "${p}"`
          )
        }
      }
    }
  })
})

describe('AI Companion Hybrid Routing (0-token fast-path vs Edge escalation)', () => {
  const FAKE_ENDPOINT = 'https://example.supabase.co/functions/v1/ai-companion'

  it('routes 3D room commands and quick chips locally with 0 fetch calls even when Edge is configured', async () => {
    let fetchCalls = 0
    const mockFetch = async () => {
      fetchCalls += 1
      throw new Error('Should not call fetch for local fast-path')
    }

    const roomRes = await askPortfolioCompanion({
      message: 'bật chế độ ban đêm',
      lang: 'vi',
      endpointOverride: FAKE_ENDPOINT,
      fetchImpl: mockFetch,
    })
    assert.equal(fetchCalls, 0)
    assert.equal(roomRes.routedBy, 'hybrid-local')
    assert.equal(roomRes.mode, 'local')
    assert.deepEqual(roomRes.effect, { type: 'lighting', target: 'night' })

    const walkRes = await askPortfolioCompanion({
      message: 'đi tới bàn PC',
      lang: 'vi',
      endpointOverride: FAKE_ENDPOINT,
      fetchImpl: mockFetch,
    })
    assert.equal(fetchCalls, 0)
    assert.equal(walkRes.routedBy, 'hybrid-local')

    const chipRes = await askPortfolioCompanion({
      message: 'Dự án nổi bật',
      lang: 'vi',
      isQuickChip: true,
      endpointOverride: FAKE_ENDPOINT,
      fetchImpl: mockFetch,
    })
    assert.equal(fetchCalls, 0)
    assert.equal(chipRes.routedBy, 'hybrid-local')
    assert.ok(chipRes.reply.includes('SHN Gear'))
  })

  it('escalates open-ended analytical and unmatched prompts to Edge LLM', async () => {
    assert.equal(
      shouldHandleLocally('Tại sao Nghĩa chọn Three.js và React Three Fiber cho dự án này?'),
      false
    )
    assert.equal(shouldHandleLocally('Nghĩa làm dự án nào hay nhất?'), false)
    assert.equal(shouldHandleLocally('kể về Nghĩa đi'), false)
    assert.equal(
      shouldHandleLocally('chi tiết hơn', [
        { role: 'user', text: 'dự án' },
        { role: 'assistant', text: 'SHN Gear' },
      ]),
      false
    )
    assert.equal(shouldHandleLocally('Nghĩa biết React không?'), false)
    assert.equal(shouldHandleLocally('tech stack'), true)

    let receivedBody = null
    const mockFetch = async (_url, opts) => {
      receivedBody = JSON.parse(opts.body)
      return {
        ok: true,
        json: async () => ({
          reply: 'Nghĩa chọn R3F để tích hợp declarative React state với Three.js.',
          mode: 'edge',
          model: 'gemini-3.5-flash-lite',
          actions: [{ type: 'panel', target: 'projects', labelKey: 'game.ai.action_open_projects' }],
          followUps: ['Chi tiết 3D Portfolio Room'],
        }),
      }
    }

    const res = await askPortfolioCompanion({
      message: 'Tại sao Nghĩa chọn Three.js và React Three Fiber cho portfolio này?',
      lang: 'vi',
      history: [{ role: 'user', text: 'Xin chào' }],
      endpointOverride: FAKE_ENDPOINT,
      fetchImpl: mockFetch,
    })

    assert.equal(res.routedBy, 'edge')
    assert.equal(res.mode, 'edge')
    assert.equal(res.model, 'gemini-3.5-flash-lite')
    assert.equal(receivedBody.history.length, 1)
    assert.ok(res.reply.includes('R3F'))
  })

  it('falls back gracefully to Local Brain when Edge request fails or returns non-200', async () => {
    const failingFetch = async () => ({ ok: false, status: 500 })

    const res = await askPortfolioCompanion({
      message: 'Giải thích kiến trúc dự án SHN Gear và so sánh với Hotel Booking',
      lang: 'vi',
      endpointOverride: FAKE_ENDPOINT,
      fetchImpl: failingFetch,
    })

    assert.equal(res.routedBy, 'edge-fallback')
    assert.equal(res.mode, 'local')
    assert.ok(res.reply.includes('SHN Gear'))
  })

  it('supports skipLocalFastPath and forceRefresh for Admin live AI memory testing', async () => {
    let sentBody = null
    const mockFetch = async (_url, opts) => {
      sentBody = JSON.parse(opts.body)
      return {
        ok: true,
        json: async () => ({
          reply: 'Mình hiểu Nghĩa rất thích trải nghiệm 3D tương tác!',
          mode: 'edge',
          model: 'gemini-3.5-flash-lite',
          memoryLoaded: true,
          actions: [],
          followUps: [],
        }),
      }
    }

    const res = await askPortfolioCompanion({
      message: 'tech stack',
      lang: 'vi',
      forceRefresh: true,
      skipLocalFastPath: true,
      endpointOverride: FAKE_ENDPOINT,
      fetchImpl: mockFetch,
    })

    assert.equal(sentBody.forceRefresh, true)
    assert.equal(res.routedBy, 'edge')
    assert.equal(res.mode, 'edge')
    assert.equal(res.model, 'gemini-3.5-flash-lite')
    assert.equal(res.memoryLoaded, true)
  })
})

describe('AI Companion Memory & Persona sanitization', () => {
  it('normalizes snake_case rows, falls back invalid toneStyle, and clamps lengths', () => {
    assert.equal(DEFAULT_AI_MEMORY.personaName, 'Pixel Room Companion')
    const normalized = sanitizeAIMemory({
      persona_name: '  Studio Guide  ',
      tone_style: 'unknown-tone',
      owner_bio: 'x'.repeat(4500),
      memory_notes: '  Thích Lo-Fi và 3D  ',
      custom_rules: 'y'.repeat(2500),
      updated_at: '2026-12-11T00:00:00Z',
    })

    assert.equal(normalized.personaName, 'Studio Guide')
    assert.equal(normalized.toneStyle, 'friendly')
    assert.equal(normalized.ownerBio.length, 4000)
    assert.equal(normalized.memoryNotes, 'Thích Lo-Fi và 3D')
    assert.equal(normalized.customRules.length, 2000)
    assert.equal(normalized.updatedAt, '2026-12-11T00:00:00Z')
  })
})
