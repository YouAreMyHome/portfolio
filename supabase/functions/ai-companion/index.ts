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
  type: 'quickcv' | 'panel' | 'customizer' | 'laser'
  target?: string
  labelKey: string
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

function inferActions(message: string): ActionPill[] {
  const q = message.toLowerCase()
  if (/(cv|resume|tuyển|tuyen|hire|recruit|about|giới thiệu|gioi thieu|huflit)/.test(q)) {
    return [
      { type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' },
      { type: 'panel', target: 'contact', labelKey: 'game.ai.action_open_contact' },
    ]
  }
  if (/(project|dự án|du an|shn|hotel|portfolio|workstation|code)/.test(q)) {
    return [{ type: 'panel', target: 'projects', labelKey: 'game.ai.action_open_projects' }]
  }
  if (/(skill|kỹ năng|ky nang|stack|react|node|three|sql|python)/.test(q)) {
    return [{ type: 'panel', target: 'skills', labelKey: 'game.ai.action_open_skills' }]
  }
  if (/(secret|bí mật|bi mat|nova|act ?2|cipher|mèo|cat|laser|game|tv)/.test(q)) {
    return [{ type: 'laser', labelKey: 'game.hud.cat_laser' }]
  }
  if (/(studio|season|mùa|mua|theme|tường|tuong|led|flannel)/.test(q)) {
    return [{ type: 'customizer', labelKey: 'game.ai.action_open_customizer' }]
  }
  return [{ type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' }]
}

function buildFallbackReply(message: string, lang: 'vi' | 'en'): string {
  const q = message.toLowerCase()
  if (/(cv|resume|hire|tuyển|recruit|about|giới thiệu)/.test(q)) {
    return lang === 'en'
      ? "Le Trong Nghia is an IT student at HUFLIT (GPA 3.22) specializing in Full-stack Web Development (React, TypeScript, Three.js, Node.js, PostgreSQL). Click 'Open Quick-CV 2D' below for a printable A4 summary!"
      : 'Lê Trọng Nghĩa là sinh viên CNTT tại HUFLIT (GPA 3.22), chuyên phát triển Web Full-stack (React, TypeScript, Three.js, Node.js, PostgreSQL). Bạn có thể bấm "Mở Quick-CV 2D" bên dưới để xem & xuất PDF chuẩn A4!'
  }
  if (/(project|dự án|du an)/.test(q)) {
    return lang === 'en'
      ? 'Featured projects include SHN Gear (E-commerce with Stripe), Hotel Booking System (MERN + Cloudinary), and this Interactive 3D Pixel Portfolio Room with Quick-CV and mini-games.'
      : 'Các dự án nổi bật gồm SHN Gear (E-commerce tích hợp Stripe), Hotel Booking System (Node.js/React/MongoDB) và Phòng Portfolio 3D Tương tác này.'
  }
  return lang === 'en'
    ? "I'm Nghia's Pixel Room Companion. Ask me about projects, tech skills, Quick-CV PDF, contact links, or room secrets (NOVA42 & Act II)!"
    : 'Mình là Trợ lý Căn phòng 3D của Nghĩa. Hãy hỏi về dự án, kỹ năng, Quick-CV, liên hệ hoặc bí mật phòng (NOVA42 & Act II)!'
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
    const snapshot = body?.context?.storeSnapshot || {}

    if (!message) {
      return new Response(JSON.stringify({ error: 'Missing prompt message' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }

    const actions = inferActions(message)
    const apiKey = Deno.env.get('GEMINI_API_KEY')
    const model = Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash'

    if (!apiKey) {
      return new Response(
        JSON.stringify({
          reply: buildFallbackReply(message, lang),
          mode: 'edge-fallback',
          actions,
        }),
        { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      )
    }

    const systemPrompt = [
      'You are the concise, helpful AI Companion inside "The Dev\'s Pixel Room" — the 3D portfolio of Le Trong Nghia (Lê Trọng Nghĩa).',
      `Reply in ${lang === 'en' ? 'English' : 'Vietnamese'}, friendly and concise (under 110 words).`,
      'Grounded portfolio facts:',
      '- Name: Le Trong Nghia, IT student at HUFLIT (Ho Chi Minh City, 2022-2026, GPA 3.22).',
      '- Stack: Frontend (React 90%, TypeScript 85%, Three.js 75%, Tailwind CSS 90%, Next.js 80%); Backend (Node.js 85%, Python 80%, .NET 80%, PostgreSQL 75%, MongoDB 70%); Tools (Git 90%, Docker 50%, VS Code 95%).',
      '- Projects: (1) SHN Gear E-commerce Platform (React, Node.js, MongoDB, Stripe), (2) Hotel Booking Management System (Node.js, React, MongoDB, Cloudinary), (3) Personal Portfolio Website (React, Tailwind, Framer Motion), (4) 3D Portfolio Room (R3F, Three.js, Zustand, Supabase, 5 retro TV games).',
      '- Quick-CV: Recruiters can click "CV" top-right or open ?cv=1 to print an A4 PDF.',
      '- Room secrets: Act I NOVA42 cipher (clues on Pinboard, Top Cabinet Drawer, Floor Runes [Q] -> Terminal "unlock NOVA42"); Act II Midnight Build (NOVA42 + Night/Rainy + 1 TV Trophy -> Terminal "build" for Golden Dev Rig); Cat Laser Toy toggles red dot chase.',
      `Visitor progress: ${snapshot.discoveredCount ?? 0}/16 spots, ${snapshot.relicsCount ?? 0}/8 relics, ${snapshot.shardsCount ?? 0}/4 sparks.`,
      'Do not fabricate work history or links.',
    ].join('\n')

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: message }] }],
        generationConfig: {
          temperature: 0.55,
          maxOutputTokens: 280,
        },
      }),
    })

    if (!res.ok) {
      return new Response(
        JSON.stringify({
          reply: buildFallbackReply(message, lang),
          mode: 'edge-fallback',
          actions,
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
        actions,
      }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    )
  } catch {
    return new Response(
      JSON.stringify({
        reply: buildFallbackReply('', 'vi'),
        mode: 'edge-fallback',
        actions: [{ type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' }],
      }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    )
  }
})
