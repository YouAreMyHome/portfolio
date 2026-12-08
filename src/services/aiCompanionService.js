import { personalInfo, aboutMe, skills, projects } from '../data/portfolio'
import { ROOM_LANDMARKS, HIDDEN_COLLECTIBLES, STORY_CHAPTERS } from '../data/explorationData'

export const isEdgeAIConfigured = () => Boolean(import.meta.env?.VITE_AI_COMPANION_ENDPOINT)

function buildLocalReply(rawMessage, lang = 'vi', storeSnapshot = {}) {
  const q = String(rawMessage || '').toLowerCase().trim()
  const isEn = lang === 'en'

  // 1. Projects
  if (/(project|dự án|du an|portfolio|github|shn|hotel|build|làm gì)/.test(q)) {
    const featured = projects.slice(0, 4)
    const lines = featured.map(
      (p) => `• ${p.title} (${(p.tags || []).slice(0, 4).join(', ')})`
    )
    return {
      reply: isEn
        ? `Here are Nghia's top projects:\n${lines.join('\n')}\nClick below to inspect live cards in the workstation.`
        : `Các dự án tiêu biểu của Nghĩa gồm:\n${lines.join('\n')}\nBạn có thể mở bảng Dự án bên dưới để xem chi tiết.`,
      mode: 'local',
      actions: [{ type: 'panel', target: 'projects', labelKey: 'game.ai.action_open_projects' }],
    }
  }

  // 2. Skills & Tech Stack
  if (/(skill|kỹ năng|ky nang|tech|stack|react|three|node|typescript|python|postgresql)/.test(q)) {
    const fe = skills.frontend.map((s) => `${s.name} (${s.level}%)`).join(', ')
    const be = skills.backend.map((s) => `${s.name} (${s.level}%)`).join(', ')
    const tools = skills.tools.map((s) => s.name).join(', ')
    return {
      reply: isEn
        ? `Tech Stack Overview:\n• Frontend: ${fe}\n• Backend: ${be}\n• Tools: ${tools}`
        : `Tổng quan kỹ năng kỹ thuật của Nghĩa:\n• Frontend: ${fe}\n• Backend: ${be}\n• Công cụ: ${tools}`,
      mode: 'local',
      actions: [{ type: 'panel', target: 'skills', labelKey: 'game.ai.action_open_skills' }],
    }
  }

  // 3. About / Bio / HUFLIT / CV
  if (/(about|giới thiệu|gioi thieu|huflit|nghĩa|nghia|ai vậy|who|cv|resume|học)/.test(q)) {
    return {
      reply: isEn
        ? `${personalInfo.name} — ${personalInfo.titleEn} (${personalInfo.locationEn}).\n${aboutMe.introEn}\nTagline: ${personalInfo.taglineEn}`
        : `${personalInfo.name} — ${personalInfo.title} (${personalInfo.location}).\n${aboutMe.intro}\nChuyên môn: ${personalInfo.tagline}`,
      mode: 'local',
      actions: [
        { type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' },
        { type: 'panel', target: 'about', labelKey: 'game.ai.action_open_about' },
      ],
    }
  }

  // 4. Contact / Hire / Email
  if (/(contact|liên hệ|lien he|email|phone|sđt|sdt|linkedin|hire|tuyển)/.test(q)) {
    return {
      reply: isEn
        ? `Reach Nghia directly at:\n• Email: ${personalInfo.email}\n• GitHub: ${personalInfo.github}\n• LinkedIn: ${personalInfo.linkedin}`
        : `Thông tin liên hệ trực tiếp của Nghĩa:\n• Email: ${personalInfo.email}\n• GitHub: ${personalInfo.github}\n• LinkedIn: ${personalInfo.linkedin}`,
      mode: 'local',
      actions: [
        { type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' },
        { type: 'panel', target: 'contact', labelKey: 'game.ai.action_open_contact' },
      ],
    }
  }

  // 5. Secrets / Act I NOVA42 / Act II / Mini-Games / Cat Laser
  if (/(secret|bí mật|bi mat|nova|cipher|act2|quest|mèo|cat|laser|speedrun|game|tv|trophy)/.test(q)) {
    const discovered = storeSnapshot.discoveredCount ?? 0
    const relics = storeSnapshot.relicsCount ?? 0
    const shards = storeSnapshot.shardsCount ?? 0
    return {
      reply: isEn
        ? `Room Secrets & Gameplay Guide (Your progress: ${discovered}/${ROOM_LANDMARKS.length} spots, ${relics}/${HIDDEN_COLLECTIBLES.length} relics, ${shards}/${STORY_CHAPTERS.length} sparks):\n• Act I Cipher: Find 3 clues (PlanBoard, Top Drawer, Floor Runes [Q]) and run "unlock NOVA42" in PortfolioOS Terminal.\n• Act II ("Midnight Build"): Unlock NOVA42 + switch sky to Night/Rainy + win 1 TV Trophy (Snake/Pong/Dino/Tetris/Breakout), then run "build" in Terminal.\n• Cat Laser Toy: Toggle the crosshair button in the right dock to make the cat chase your cursor!`
        : `Hướng dẫn Bí mật & Lối chơi (Tiến độ của bạn: ${discovered}/${ROOM_LANDMARKS.length} địa điểm, ${relics}/${HIDDEN_COLLECTIBLES.length} kỷ vật, ${shards}/${STORY_CHAPTERS.length} mảnh):\n• Giải mã Act I: Tìm 3 ký hiệu (Bảng ghim, Ngăn kéo trên, Sàn [Q]) rồi gõ "unlock NOVA42" trong Terminal.\n• Act II ("Midnight Build"): Mở NOVA42 + chuyển trời Night/Rainy + thắng 1 Cúp TV (có 5 game gồm cả Neon Breakout), sau đó gõ "build" trong Terminal.\n• Tia Laser cho mèo: Bấm icon tâm ngắm ở thanh bên phải để rọi tia laser cho mèo rượt bắt!`,
      mode: 'local',
      actions: [{ type: 'laser', labelKey: 'game.hud.cat_laser' }],
    }
  }

  // 6. Customization / Seasons
  if (/(season|mùa|mua|theme|tường|tuong|studio|màu|color|led)/.test(q)) {
    return {
      reply: isEn
        ? 'You can customize Wall Paint, Desk LED, Companion Cat Coat, Rug Palette, Outfit, and Real-time Seasons (Spring, Summer, Autumn, Winter, Festival) inside Style Studio.'
        : 'Bạn có thể đổi màu Tường phòng, đèn LED bàn/PC, giống Mèo đồng hành, thảm, trang phục và hiệu ứng 4 Mùa trong Studio Phong Cách.',
      mode: 'local',
      actions: [{ type: 'customizer', labelKey: 'game.ai.action_open_customizer' }],
    }
  }

  // Fallback general summary
  return {
    reply: isEn
      ? `Hi! I'm Nghia's Pixel Room Assistant. Ask me about Projects, Tech Skills, HUFLIT Education, Contact Info, Room Secrets (NOVA42 / Act II), or Style Studio & Seasons!`
      : `Chào bạn! Mình là Trợ lý Căn phòng 3D của Nghĩa. Bạn có thể hỏi về Dự án, Kỹ năng, Học vấn HUFLIT, Liên hệ, Bí mật phòng (NOVA42 / Act II), hoặc Studio & 4 Mùa!`,
    mode: 'local',
    actions: [{ type: 'panel', target: 'projects', labelKey: 'game.ai.action_open_projects' }],
  }
}

export async function askPortfolioCompanion({ message, lang = 'vi', storeSnapshot = {} }) {
  const endpoint = import.meta.env?.VITE_AI_COMPANION_ENDPOINT
  const anonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY
  if (endpoint) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 6000)
    try {
      const headers = { 'Content-Type': 'application/json' }
      if (anonKey) {
        headers.apikey = anonKey
        headers.Authorization = `Bearer ${anonKey}`
      }
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          message,
          lang,
          context: {
            name: personalInfo.name,
            tagline: personalInfo.tagline,
            projectsCount: projects.length,
            storeSnapshot,
          },
        }),
      })
      clearTimeout(timer)
      if (res.ok) {
        const data = await res.json()
        if (data?.reply) {
          return {
            reply: String(data.reply),
            mode: 'edge',
            actions: Array.isArray(data.actions) ? data.actions : [],
          }
        }
      }
    } catch {
      clearTimeout(timer)
    }
  }

  return buildLocalReply(message, lang, storeSnapshot)
}
