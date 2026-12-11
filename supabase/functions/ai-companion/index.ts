// Supabase Edge Function: AI Portfolio Companion (Deno Web APIs + Gemini REST)
// Deploy with: supabase functions deploy ai-companion --no-verify-jwt

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const RATE_WINDOW_MS = 60_000
const MAX_REQ_PER_WINDOW = 15
const rateBuckets = new Map<string, number[]>()

interface ActionPill {
  type:
    | 'quickcv'
    | 'panel'
    | 'customizer'
    | 'laser'
    | 'lighting'
    | 'balcony'
    | 'music'
    | 'tour_express'
    | 'guestbook'
    | 'photo'
    | 'os'
    | 'journal'
    | 'walk'
  target?: string
  labelKey: string
}

interface RoomEffect {
  type: 'lighting' | 'balcony' | 'music' | 'tour_express' | 'walk' | 'laser'
  target?: string
}

interface HistoryItem {
  role: 'user' | 'assistant'
  text: string
}

interface MemoryRecord {
  persona_name?: string
  tone_style?: string
  owner_bio?: string
  memory_notes?: string
  custom_rules?: string
  updated_at?: string
}

const MEMORY_CACHE_TTL_MS = 60_000
let cachedMemory: MemoryRecord | null = null
let cachedMemoryAt = 0

const TONE_DIRECTIVES: Record<string, string> = {
  friendly: 'Warm, approachable, natural, and conversational — helpful like a thoughtful friend.',
  professional: 'Crisp, recruiter-ready, structured, polite, and confident with clear evidence.',
  playful: 'Energetic, witty, and lighthearted dev humor while staying accurate and respectful.',
  mentor: 'Thoughtful, engineering-minded, clear architectural insights, and encouraging.',
}

async function loadAIMemory(forceRefresh = false): Promise<MemoryRecord | null> {
  const now = Date.now()
  if (!forceRefresh && cachedMemory && now - cachedMemoryAt < MEMORY_CACHE_TTL_MS) {
    return cachedMemory
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY')
  if (!supabaseUrl || !supabaseKey) {
    return cachedMemory
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 2500)
  try {
    const endpoint = `${supabaseUrl}/rest/v1/ai_companion_memory?id=eq.default&select=persona_name,tone_style,owner_bio,memory_notes,custom_rules,updated_at`
    const res = await fetch(endpoint, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
      signal: controller.signal,
    })
    clearTimeout(timer)
    if (!res.ok) {
      console.warn('loadAIMemory HTTP error:', res.status, (await res.text().catch(() => '')).slice(0, 200))
      return cachedMemory
    }

    const rows = await res.json()
    if (Array.isArray(rows) && rows.length > 0 && rows[0]) {
      cachedMemory = rows[0] as MemoryRecord
      cachedMemoryAt = now
      return cachedMemory
    }
  } catch (err) {
    clearTimeout(timer)
    console.warn('loadAIMemory warning:', err)
  }

  return cachedMemory
}

function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return req.headers.get('cf-connecting-ip') || 'anonymous'
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now()
  const history = (rateBuckets.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS)
  if (history.length >= MAX_REQ_PER_WINDOW) {
    rateBuckets.set(ip, history)
    return false
  }
  history.push(now)
  rateBuckets.set(ip, history)
  return true
}

function inferRoomEffect(message: string): RoomEffect | null {
  const q = message.toLowerCase()
  const hasActionVerb =
    /(bật|bat|chuyển|chuyen|đổi|doi|mở|mo|ra|bước|buoc|đi|di|dẫn|dan|chạy|chay|bắt đầu|bat dau|nghe|switch|turn|set|change|enable|open|go|step|visit|walk|play|start|run)/.test(
      q
    )

  if (!hasActionVerb) return null

  if (/(đi tới|di toi|dẫn tới|dan toi|walk to|go to)/.test(q)) {
    if (/(pc|máy tính|may tinh|desk)/.test(q)) return { type: 'walk', target: 'pc' }
    if (/(tv|game|arcade|console)/.test(q)) return { type: 'walk', target: 'tv' }
    if (/(mèo|meo|cat)/.test(q)) return { type: 'walk', target: 'cat' }
    if (/(sách|sach|book)/.test(q)) return { type: 'walk', target: 'books' }
    if (/(đĩa than|dia than|nhạc|record|vinyl)/.test(q)) return { type: 'walk', target: 'recordplayer' }
    if (/(giường|giuong|bed)/.test(q)) return { type: 'walk', target: 'bed' }
    if (/(lưu bút|luu but|guestbook)/.test(q)) return { type: 'walk', target: 'guestbook' }
  }

  if (/(ban đêm|ban dem|chế độ đêm|che do dem|night mode|\bnight\b)/.test(q)) {
    return { type: 'lighting', target: 'night' }
  }
  if (/(hoàng hôn|hoang hon|\bsunset\b)/.test(q)) return { type: 'lighting', target: 'sunset' }
  if (/(trời mưa|troi mua|\brainy\b)/.test(q)) return { type: 'lighting', target: 'rainy' }
  if (/(trời sáng|troi sang|ban ngày|ban ngay|\bmorning\b)/.test(q)) {
    return { type: 'lighting', target: 'morning' }
  }
  if (/(ban công|ban cong|balcony)/.test(q)) return { type: 'balcony' }
  if (/(nhạc|nhac|lo-?fi|music|đĩa than|vinyl)/.test(q)) return { type: 'music' }
  if (/(tour 3d|tour 60s|60s tour|express tour)/.test(q)) return { type: 'tour_express' }

  return null
}

function detectMultiRoomEffects(message: string): RoomEffect[] {
  const q = message.toLowerCase()
  const hasActionVerb =
    /(bật|bat|chuyển|chuyen|đổi|doi|mở|mo|ra|bước|buoc|đi|di|dẫn|dan|chạy|chay|bắt đầu|bat dau|nghe|switch|turn|set|change|enable|open|go|step|visit|walk|play|start|run)/.test(
      q
    )
  if (!hasActionVerb) return []

  const effects: RoomEffect[] = []
  const seen = new Set<string>()
  const pushUnique = (eff: RoomEffect) => {
    const key = `${eff.type}:${eff.target || ''}`
    if (!seen.has(key)) {
      seen.add(key)
      effects.push(eff)
    }
  }

  if (/(ban đêm|ban dem|chế độ đêm|che do dem|buổi tối|buoi toi|night mode|\bnight\b)/.test(q)) {
    pushUnique({ type: 'lighting', target: 'night' })
  } else if (/(hoàng hôn|hoang hon|\bsunset\b)/.test(q)) {
    pushUnique({ type: 'lighting', target: 'sunset' })
  } else if (/(trời mưa|troi mua|\brainy\b)/.test(q)) {
    pushUnique({ type: 'lighting', target: 'rainy' })
  } else if (/(trời sáng|troi sang|ban ngày|ban ngay|\bmorning\b)/.test(q)) {
    pushUnique({ type: 'lighting', target: 'morning' })
  }

  if (/(ban công|ban cong|balcony)/.test(q)) pushUnique({ type: 'balcony' })
  if (/(nhạc|nhac|lo-?fi|music|đĩa than|vinyl)/.test(q)) pushUnique({ type: 'music' })
  if (/(tour 3d|tour 60s|60s tour|express tour)/.test(q)) pushUnique({ type: 'tour_express' })

  if (effects.length === 0) {
    const single = inferRoomEffect(message)
    if (single) pushUnique(single)
  }

  return effects
}

function formatSseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
}

function buildSingleMessageSseResponse(
  meta: Record<string, unknown>,
  replyText: string
): Response {
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(formatSseEvent('meta', meta)))
      controller.enqueue(encoder.encode(formatSseEvent('delta', { text: replyText })))
      controller.enqueue(encoder.encode(formatSseEvent('done', { ok: true })))
      controller.close()
    },
  })
  return new Response(stream, {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache',
    },
  })
}

function inferActions(message: string, effect: RoomEffect | null): ActionPill[] {
  const q = message.toLowerCase()
  if (effect?.type === 'lighting' && effect.target) {
    return [
      { type: 'lighting', target: effect.target, labelKey: `game.ai.action_lighting_${effect.target}` },
      { type: 'customizer', labelKey: 'game.ai.action_open_customizer' },
    ]
  }
  if (effect?.type === 'walk' && effect.target) {
    return [{ type: 'walk', target: effect.target, labelKey: `game.ai.action_walk_${effect.target}` }]
  }
  if (effect?.type === 'balcony') {
    return [
      { type: 'balcony', labelKey: 'game.ai.action_balcony' },
      { type: 'guestbook', labelKey: 'game.ai.action_guestbook' },
    ]
  }
  if (effect?.type === 'music') {
    return [{ type: 'music', labelKey: 'game.ai.action_music' }]
  }
  if (effect?.type === 'tour_express') {
    return [
      { type: 'tour_express', labelKey: 'game.ai.action_express_tour' },
      { type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' },
    ]
  }
  if (/(lưu bút|luu but|guestbook)/.test(q)) {
    return [{ type: 'guestbook', labelKey: 'game.ai.action_guestbook' }]
  }
  if (/(chụp ảnh|chup anh|photo mode|polaroid)/.test(q)) {
    return [{ type: 'photo', labelKey: 'game.ai.action_photo' }]
  }
  if (/(widow|portfolio ?os|\bos\b|terminal)/.test(q)) {
    return [{ type: 'os', labelKey: 'game.ai.action_os' }]
  }
  if (/(nhật ký|nhat ky|journal|tiến độ|progress)/.test(q)) {
    return [{ type: 'journal', labelKey: 'game.ai.action_journal' }]
  }
  if (/(cv|resume|tuyển|tuyen|hire|recruit|about|giới thiệu|gioi thieu|huflit|kinh nghiệm|chứng chỉ|datacamp)/.test(q)) {
    return [
      { type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' },
      { type: 'panel', target: 'contact', labelKey: 'game.ai.action_open_contact' },
    ]
  }
  if (/(project|dự án|du an|shn|hotel|portfolio|workstation|code)/.test(q)) {
    return [
      { type: 'panel', target: 'projects', labelKey: 'game.ai.action_open_projects' },
      { type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' },
    ]
  }
  if (/(skill|kỹ năng|ky nang|stack|react|node|three|sql|python)/.test(q)) {
    return [{ type: 'panel', target: 'skills', labelKey: 'game.ai.action_open_skills' }]
  }
  if (/(secret|bí mật|bi mat|nova|act ?2|cipher|mèo|cat|laser|game|tv)/.test(q)) {
    return [
      { type: 'laser', labelKey: 'game.hud.cat_laser' },
      { type: 'os', labelKey: 'game.ai.action_os' },
    ]
  }
  if (/(studio|season|mùa|mua|theme|tường|tuong|led|flannel)/.test(q)) {
    return [{ type: 'customizer', labelKey: 'game.ai.action_open_customizer' }]
  }
  return [
    { type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' },
    { type: 'panel', target: 'projects', labelKey: 'game.ai.action_open_projects' },
  ]
}

function inferFollowUps(message: string, lang: 'vi' | 'en'): string[] {
  const q = message.toLowerCase()
  const isEn = lang === 'en'
  if (/(project|dự án|du an|shn|hotel)/.test(q)) {
    return isEn
      ? ['Details on SHN Gear', 'Details on Hotel Booking', 'Tech Stack']
      : ['Chi tiết SHN Gear', 'Chi tiết Hotel Booking', 'Tech Stack']
  }
  if (/(skill|kỹ năng|stack)/.test(q)) {
    return isEn
      ? ['Experience & Certifications', 'Top Projects', 'Open Quick-CV 2D']
      : ['Kinh nghiệm & Chứng chỉ', 'Dự án nổi bật', 'Mở Quick-CV 2D']
  }
  if (/(secret|bí mật|nova|act ?2)/.test(q)) {
    return isEn
      ? ['Switch to Night Mode', 'Open Widow 11 OS', 'Open Lo-Fi Player']
      : ['Bật chế độ đêm', 'Mở Widow 11 Pro Max', 'Mở nhạc Lo-Fi']
  }
  return isEn
    ? ['Top Projects', 'Tech Stack', 'Act II Secrets', 'Night Mode']
    : ['Dự án nổi bật', 'Tech Stack', 'Bí mật Act II', 'Bật chế độ đêm']
}

function buildFallbackReply(message: string, lang: 'vi' | 'en'): string {
  const q = message.toLowerCase()
  if (/(cv|resume|hire|tuyển|recruit|about|giới thiệu|kinh nghiệm|chứng chỉ)/.test(q)) {
    return lang === 'en'
      ? "Le Trong Nghia is a Full-stack Developer (React, TypeScript, Three.js, Node.js, PostgreSQL) with 3 DataCamp SQL certifications. Click 'Open Quick-CV 2D' below for a printable A4 summary!"
      : 'Lê Trọng Nghĩa là Full-stack Developer (React, TypeScript, Three.js, Node.js, PostgreSQL) với 3 chứng chỉ SQL từ DataCamp. Bấm "Mở Quick-CV 2D" bên dưới để xem & xuất PDF chuẩn A4!'
  }
  if (/(project|dự án|du an)/.test(q)) {
    return lang === 'en'
      ? 'Featured projects include **SHN Gear** (E-commerce with Stripe), **Hotel Booking Management System** (MERN + Cloudinary), **Personal Portfolio Website**, and this **3D Portfolio Room** with Widow 11 OS and 5 retro TV games.'
      : 'Các dự án nổi bật gồm **SHN Gear** (E-commerce tích hợp Stripe), **Hotel Booking Management System** (Node.js/React/MongoDB), **Personal Portfolio Website** và **3D Portfolio Room**.'
  }
  return lang === 'en'
    ? "I'm Nghia's **Pixel Room Companion**. Ask me about projects, tech stack, certifications, Quick-CV PDF, room secrets (NOVA42 & Act II) — or tell me to switch lighting, open Lo-Fi music, or step out to the Balcony!"
    : 'Mình là **Trợ lý Phòng 3D của Nghĩa**. Hãy hỏi về dự án, kỹ năng, chứng chỉ, Quick-CV, bí mật phòng (NOVA42 & Act II) — hoặc ra lệnh bật chế độ đêm, mở nhạc Lo-Fi hay bước ra ban công!'
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS })
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }

  const clientIp = getClientIp(req)
  if (!checkRateLimit(clientIp)) {
    return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please wait a minute.' }), {
      status: 429,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }

  try {
    const body = await req.json()
    const message = String(body?.message || '').trim().slice(0, 300)
    const lang: 'vi' | 'en' = body?.lang === 'en' ? 'en' : 'vi'
    const forceRefresh = Boolean(body?.forceRefresh)
    const snapshot = body?.context?.storeSnapshot || {}
    const rawHistory: HistoryItem[] = Array.isArray(body?.history) ? body.history : []

    if (!message) {
      return new Response(JSON.stringify({ error: 'Missing prompt message' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }

    const wantsStream = Boolean(body?.stream)
    const effects = detectMultiRoomEffects(message)
    const effect = effects[0] || inferRoomEffect(message)
    const actions = inferActions(message, effect)
    const followUps = inferFollowUps(message, lang)
    const apiKey = Deno.env.get('GEMINI_API_KEY')
    const model = Deno.env.get('GEMINI_MODEL') || 'gemini-3.5-flash-lite'
    const memory = await loadAIMemory(forceRefresh)
    const memoryLoaded = Boolean(memory)

    if (!apiKey) {
      const fallbackText = buildFallbackReply(message, lang)
      if (wantsStream) {
        return buildSingleMessageSseResponse(
          { mode: 'edge-fallback', memoryLoaded, actions, followUps, effect, effects },
          fallbackText
        )
      }
      return new Response(
        JSON.stringify({
          reply: fallbackText,
          mode: 'edge-fallback',
          memoryLoaded,
          actions,
          followUps,
          effect,
          effects,
        }),
        { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }

    const personaName = memory?.persona_name?.trim() || 'Pixel Room Companion'
    const toneStyle = memory?.tone_style?.trim() || 'friendly'
    const toneInstruction = TONE_DIRECTIVES[toneStyle] || TONE_DIRECTIVES.friendly

    const systemPromptParts = [
      `You are "${personaName}", the AI Companion inside "Góc Nhỏ Của Nghĩa" (The Dev's Pixel Room) — the interactive 3D portfolio of Le Trong Nghia (Lê Trọng Nghĩa).`,
      `Reply in ${lang === 'en' ? 'English' : 'Vietnamese'}. Tone & voice (${toneStyle}): ${toneInstruction}`,
      'Keep replies concise (under 150 words unless asked for deeper explanation). You may use **bold** and `inline code`.',
      'Grounded portfolio facts:',
      '- Name: Le Trong Nghia, Full-stack Developer based in Ho Chi Minh City (Freelance since 2023; B.Sc. in IT graduate, Class of 2022–2026, GPA 3.22). Only mention HUFLIT fondly as alma mater / college memory when asked about education or university stories, never describe him as a current student.',
      '- Certifications (DataCamp 2025): Intermediate SQL Server, Joining Data in SQL, Intermediate SQL.',
      '- Stack: Frontend (React 90%, TypeScript 85%, Three.js 75%, Tailwind CSS 90%, Next.js 80%); Backend (Node.js 85%, Python 80%, .NET 80%, PostgreSQL 75%, MongoDB 70%); Tools (Git 90%, Docker 50%, VS Code 95%).',
      '- Projects: (1) SHN Gear E-commerce Platform (React, Node.js, MongoDB, Stripe, 3 members, 4 months), (2) Hotel Booking Management System (Node.js, React, MongoDB, Ant Design, Cloudinary, 2 members HUFLIT, 3 months), (3) Personal Portfolio Website (React, Tailwind, Framer Motion), (4) 3D Portfolio Room (R3F, Three.js, Zustand, Supabase, Widow 11 OS, 5 retro TV games, 3D Balcony).',
      '- Interactive Features: Quick-CV (?cv=1 A4 PDF), 60s Recruiter Express Tour, Lo-Fi Vinyl Music Player with Sync Radio, Guestbook Pinboard, Polaroid Photo Mode, Style Studio & Seasons.',
      '- Room secrets: Act I NOVA42 cipher (clues on Pinboard, Top Cabinet Drawer, Floor Runes [Q] -> Terminal "unlock NOVA42"); Act II Midnight Build (NOVA42 + Night/Rainy + 1 TV Trophy -> Terminal "build" for Golden Dev Rig); Cat Laser Toy toggles red dot chase.',
      `Visitor progress: ${snapshot.discoveredCount ?? 0}/16 spots, ${snapshot.relicsCount ?? 0}/8 relics, ${snapshot.shardsCount ?? 0}/4 sparks.`,
    ]

    if (memory?.owner_bio?.trim()) {
      systemPromptParts.push(`Owner Bio & Strengths:\n${memory.owner_bio.trim().slice(0, 4000)}`)
    }
    if (memory?.memory_notes?.trim()) {
      systemPromptParts.push(`Personal Memory & Style (from Nghia):\n${memory.memory_notes.trim().slice(0, 6000)}`)
    }
    if (memory?.custom_rules?.trim()) {
      systemPromptParts.push(`Conversation Rules:\n${memory.custom_rules.trim().slice(0, 2000)}`)
    }
    systemPromptParts.push('Do not fabricate work history, metrics, secrets, or URLs.')

    const systemPrompt = systemPromptParts.join('\n\n')

    const historyContents = rawHistory
      .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.text === 'string' && h.text.trim())
      .slice(-8)
      .map((h) => ({
        role: h.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: h.text.trim().slice(0, 280) }],
      }))

    const contents = [...historyContents, { role: 'user', parts: [{ text: message }] }]

    const generationConfig: Record<string, unknown> = {
      temperature: 0.55,
      maxOutputTokens: 512,
    }
    if (model.includes('2.5')) {
      generationConfig.thinkingConfig = { thinkingBudget: 0 }
    }

    if (wantsStream) {
      const streamEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`
      const upstream = await fetch(streamEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig,
        }),
      })

      if (!upstream.ok || !upstream.body) {
        console.error('Gemini stream API error:', upstream.status)
        return buildSingleMessageSseResponse(
          { mode: 'edge-fallback', memoryLoaded, actions, followUps, effect, effects },
          buildFallbackReply(message, lang)
        )
      }

      const encoder = new TextEncoder()
      const decoder = new TextDecoder()
      const sseStream = new ReadableStream({
        async start(controller) {
          controller.enqueue(
            encoder.encode(
              formatSseEvent('meta', {
                mode: 'edge',
                model,
                memoryLoaded,
                actions,
                followUps,
                effect,
                effects,
              })
            )
          )
          const reader = upstream.body!.getReader()
          let buffer = ''
          try {
            while (true) {
              const { value, done } = await reader.read()
              if (done) break
              buffer += decoder.decode(value, { stream: true })
              const lines = buffer.split('\n')
              buffer = lines.pop() || ''
              for (const rawLine of lines) {
                const line = rawLine.trim()
                if (!line.startsWith('data:')) continue
                const rawJson = line.slice(5).trim()
                if (!rawJson || rawJson === '[DONE]') continue
                try {
                  const chunk = JSON.parse(rawJson)
                  const partText = chunk?.candidates?.[0]?.content?.parts?.[0]?.text
                  if (typeof partText === 'string' && partText.length > 0) {
                    controller.enqueue(encoder.encode(formatSseEvent('delta', { text: partText })))
                  }
                } catch {
                  // Ignore partial JSON frames
                }
              }
            }
          } catch (streamErr) {
            console.warn('Gemini SSE stream interrupted:', streamErr)
          } finally {
            controller.enqueue(encoder.encode(formatSseEvent('done', { ok: true })))
            controller.close()
          }
        },
      })

      return new Response(sseStream, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache',
        },
      })
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig,
      }),
    })

    if (!res.ok) {
      console.error('Gemini API error:', res.status, (await res.text().catch(() => '')).slice(0, 300))
      return new Response(
        JSON.stringify({
          reply: buildFallbackReply(message, lang),
          mode: 'edge-fallback',
          memoryLoaded,
          actions,
          followUps,
          effect,
          effects,
        }),
        { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }

    const data = await res.json()
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()

    return new Response(
      JSON.stringify({
        reply: reply || buildFallbackReply(message, lang),
        mode: reply ? 'edge' : 'edge-fallback',
        model,
        memoryLoaded,
        actions,
        followUps,
        effect,
        effects,
      }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    console.error('ai-companion error:', err)
    return new Response(
      JSON.stringify({
        reply: buildFallbackReply('', 'vi'),
        mode: 'edge-fallback',
        memoryLoaded: false,
        actions: [{ type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' }],
        followUps: ['Dự án nổi bật', 'Tech Stack', 'Bí mật Act II'],
        effect: null,
      }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    )
  }
})
