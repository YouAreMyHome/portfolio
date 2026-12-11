import { personalInfo, aboutMe, skills, projects, experience, awards, education } from '../data/portfolio'
import { ROOM_LANDMARKS, HIDDEN_COLLECTIBLES, STORY_CHAPTERS } from '../data/explorationData'

export const isEdgeAIConfigured = () => Boolean(import.meta.env?.VITE_AI_COMPANION_ENDPOINT)

const ACTION_VERB_RE =
  /(bật|bat|chuyển|chuyen|đổi|doi|mở|mo|ra|bước|buoc|đi|di|dẫn|dan|chạy|chay|bắt đầu|bat dau|nghe|chụp|chup|switch|turn|set|change|enable|open|go|step|visit|walk|play|start|run|launch|take)/

const FOLLOW_UP_RE =
  /^(chi tiết|chi tiet|thêm|them|kể thêm|ke them|nói thêm|noi them|sâu hơn|sau hon|link|github|demo|more|tell me more|details|elaborate|why|how|what else)/

export const OPEN_ENDED_RE =
  /(tại sao|tai sao|vì sao|vi sao|so sánh|so sanh|đánh giá|danh gia|phân tích|phan tich|tư vấn|tu van|phỏng vấn|phong van|viết|viet|gợi ý|goi y|nhận xét|nhan xet|compare|why|explain|how did|architecture|opinion|review|interview|advice|recommend|write)/

const CONVERSATIONAL_Q_RE =
  /(?:\?|gì|\bgi\b|nào|\bnao\b|không|\bkhong\b|\bko\b|được|\bduoc\b|mấy|bao nhiêu|ở đâu|khi nào|thế nào|như thế nào|kể|\bnói\b|cho biết|cho mình|tìm hiểu|giúp|làm sao|bạn là|nghĩa là|\bwhat\b|\bwho\b|\bwhere\b|\bwhen\b|\bwhich\b|\bcan\b|\bdoes\b|\bdo you\b|\bis\b|\bare\b|\btell\b|\bgive me\b)/

export function sanitizeHistory(history = []) {
  if (!Array.isArray(history)) return []
  return history
    .filter(
      (item) =>
        item &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.text === 'string' &&
        item.text.trim().length > 0
    )
    .slice(-8)
    .map((item) => ({
      role: item.role,
      text: item.text.trim().slice(0, 280),
    }))
}

export function detectRoomIntent(rawMessage) {
  const q = String(rawMessage || '').toLowerCase().trim()
  if (!q) return null

  const hasActionVerb = ACTION_VERB_RE.test(q)

  // 1. Walk Avatar to specific 3D landmark
  if (/(đi tới|di toi|dẫn tới|dan toi|lại gần|lai gan|walk to|go to|head to)/.test(q)) {
    const landmarkMap = [
      { id: 'pc', re: /(pc|máy tính|may tinh|bàn làm việc|ban lam viec|desk|workstation)/ },
      { id: 'tv', re: /(tv|game|arcade|chơi game|choi game|console)/ },
      { id: 'cat', re: /(mèo|meo|cat|kitty)/ },
      { id: 'books', re: /(sách|sach|tủ sách|tu sach|book|bookshelf)/ },
      { id: 'recordplayer', re: /(đĩa than|dia than|nhạc|nhac|record|vinyl|turntable)/ },
      { id: 'bed', re: /(giường|giuong|bed|ngủ|ngu)/ },
      { id: 'guestbook', re: /(lưu bút|luu but|guestbook|ghi chú|ghi chu)/ },
    ]
    for (const lm of landmarkMap) {
      if (lm.re.test(q)) {
        return { category: 'walk', target: lm.id, autoExecute: true }
      }
    }
  }

  // 2. Lighting / Weather presets
  const lightingPresets = [
    { id: 'night', re: /(ban đêm|ban dem|chế độ đêm|che do dem|chế độ tối|che do toi|night mode|\bnight\b|tối|toi)/ },
    { id: 'sunset', re: /(hoàng hôn|hoang hon|buổi chiều|buoi chieu|\bsunset\b)/ },
    { id: 'rainy', re: /(trời mưa|troi mua|\bmưa\b|\brainy\b|\brain\b)/ },
    { id: 'morning', re: /(trời sáng|troi sang|ban ngày|ban ngay|buổi sáng|buoi sang|\bmorning\b|day mode)/ },
  ]
  for (const preset of lightingPresets) {
    if (preset.re.test(q) && (hasActionVerb || q.length <= 28)) {
      return { category: 'lighting', target: preset.id, autoExecute: true }
    }
  }

  // 3. Balcony
  if (/(ban công|ban cong|balcony|kính thiên văn|kinh thien van|telescope)/.test(q)) {
    return { category: 'balcony', autoExecute: hasActionVerb }
  }

  // 4. Lo-Fi Music Player
  if (/(nghe nhạc|nghe nhac|mở nhạc|mo nhac|bật nhạc|bat nhac|lo-?fi|đĩa than|dia than|vinyl|turntable|music player)/.test(q)) {
    return { category: 'music', autoExecute: hasActionVerb }
  }

  // 5. 60s Express Tour
  if (/(tour 3d|tour 60s|60s tour|guided tour|express tour|tham quan|dẫn đi xem|dan di xem)/.test(q)) {
    return { category: 'tour_express', autoExecute: hasActionVerb || /tour 3d|60s/.test(q) }
  }

  // 6. Guestbook / Photo Mode / Widow 11 OS / Journal
  if (/(lưu bút|luu but|guestbook)/.test(q) && hasActionVerb) {
    return { category: 'guestbook', autoExecute: false }
  }
  if (/(chụp ảnh|chup anh|photo mode|polaroid)/.test(q) && hasActionVerb) {
    return { category: 'photo', autoExecute: false }
  }
  if (/(widow|portfolio ?os|\bos\b|terminal|máy tính ảo|may tinh ao)/.test(q) && hasActionVerb) {
    return { category: 'os', autoExecute: false }
  }
  if (/(nhật ký|nhat ky|journal|tiến độ|tien do|progress|\bxp\b)/.test(q)) {
    return { category: 'journal', autoExecute: false }
  }

  return null
}

export function detectMultiRoomIntents(rawMessage) {
  const q = String(rawMessage || '').toLowerCase().trim()
  if (!q || !ACTION_VERB_RE.test(q)) return []

  const effects = []
  const seen = new Set()
  const addEffect = (eff) => {
    const key = `${eff.type}:${eff.target || ''}`
    if (!seen.has(key)) {
      seen.add(key)
      effects.push(eff)
    }
  }

  if (/(ban đêm|ban dem|chế độ đêm|che do dem|buổi tối|buoi toi|night mode|\bnight\b)/.test(q)) {
    addEffect({ type: 'lighting', target: 'night' })
  } else if (/(hoàng hôn|hoang hon|\bsunset\b)/.test(q)) {
    addEffect({ type: 'lighting', target: 'sunset' })
  } else if (/(trời mưa|troi mua|\brainy\b)/.test(q)) {
    addEffect({ type: 'lighting', target: 'rainy' })
  } else if (/(trời sáng|troi sang|ban ngày|ban ngay|\bmorning\b|day mode)/.test(q)) {
    addEffect({ type: 'lighting', target: 'morning' })
  }

  if (/(ban công|ban cong|balcony)/.test(q)) {
    addEffect({ type: 'balcony' })
  }
  if (/(nghe nhạc|nghe nhac|mở nhạc|mo nhac|bật nhạc|bat nhac|lo-?fi|đĩa than|dia than|vinyl|turntable|music)/.test(q)) {
    addEffect({ type: 'music' })
  }
  if (/(tour 3d|tour 60s|60s tour|guided tour|express tour)/.test(q)) {
    addEffect({ type: 'tour_express' })
  }

  const single = detectRoomIntent(rawMessage)
  if (single?.category === 'walk' && single.target) {
    addEffect({ type: 'walk', target: single.target })
  } else if (effects.length === 0 && single?.autoExecute) {
    if (single.category === 'lighting' && single.target) {
      addEffect({ type: 'lighting', target: single.target })
    } else if (['balcony', 'music', 'tour_express'].includes(single.category)) {
      addEffect({ type: single.category })
    }
  }

  return effects
}

export const AI_FEEDBACK_STORAGE_KEY = 'nghia_ai_feedback_v1'

export function recordAIFeedback({ messageId, prompt = '', replyPreview = '', rating, mode = 'local' }) {
  if (!messageId || (rating !== 'up' && rating !== 'down')) return null
  try {
    if (typeof localStorage === 'undefined') return null
    const raw = localStorage.getItem(AI_FEEDBACK_STORAGE_KEY)
    const list = raw ? JSON.parse(raw) : []
    const safeList = Array.isArray(list) ? list : []
    const entry = {
      messageId: String(messageId),
      prompt: String(prompt).slice(0, 140),
      replyPreview: String(replyPreview).slice(0, 140),
      rating,
      mode: String(mode || 'local'),
      createdAt: Date.now(),
    }
    const next = [entry, ...safeList.filter((item) => item?.messageId !== entry.messageId)].slice(0, 50)
    localStorage.setItem(AI_FEEDBACK_STORAGE_KEY, JSON.stringify(next))
    return entry
  } catch {
    return null
  }
}

export function getAIFeedbackSummary() {
  try {
    if (typeof localStorage === 'undefined') {
      return { total: 0, upCount: 0, downCount: 0, helpfulRate: 0, recent: [] }
    }
    const raw = localStorage.getItem(AI_FEEDBACK_STORAGE_KEY)
    const list = raw ? JSON.parse(raw) : []
    const safeList = Array.isArray(list) ? list : []
    const upCount = safeList.filter((item) => item?.rating === 'up').length
    const downCount = safeList.filter((item) => item?.rating === 'down').length
    const total = upCount + downCount
    const helpfulRate = total > 0 ? Math.round((upCount / total) * 100) : 0
    return {
      total,
      upCount,
      downCount,
      helpfulRate,
      recent: safeList.slice(0, 8),
    }
  } catch {
    return { total: 0, upCount: 0, downCount: 0, helpfulRate: 0, recent: [] }
  }
}

function findMatchingProject(q) {
  if (/(shn|gear|gaming|e-?commerce|stripe)/.test(q)) return projects[0]
  if (/(hotel|khách sạn|khach san|đặt phòng|dat phong|booking|cloudinary)/.test(q)) return projects[1]
  if (/(khai|personal portfolio|website|framer motion)/.test(q) && !/3d|pixel room/.test(q)) return projects[2]
  if (/(3d portfolio|pixel room|isometric|r3f|three\.js room)/.test(q)) return projects[3]
  return null
}

function buildProjectDetailReply(project, isEn) {
  const desc = isEn && project.fullDescriptionEn ? project.fullDescriptionEn : project.fullDescription
  const team = isEn && project.teamEn ? project.teamEn : project.team
  const duration = isEn && project.durationEn ? project.durationEn : project.duration
  const feats = (isEn && project.featuresEn ? project.featuresEn : project.features) || []
  const topFeats = feats.slice(0, 5).map((f) => `• ${f}`).join('\n')
  const tags = (project.tags || []).join(', ')

  const reply = isEn
    ? `**${project.title}** (${project.role} • ${team} • ${duration})\n${desc}\n\n**Stack:** \`${tags}\`\n**Highlights:**\n${topFeats}\n• GitHub: ${project.github}${project.demo && project.demo !== project.github ? `\n• Demo: ${project.demo}` : ''}`
    : `**${project.title}** (${project.role} • ${team} • ${duration})\n${desc}\n\n**Công nghệ:** \`${tags}\`\n**Điểm nổi bật:**\n${topFeats}\n• GitHub: ${project.github}${project.demo && project.demo !== project.github ? `\n• Demo: ${project.demo}` : ''}`

  const others = projects.filter((p) => p.id !== project.id).slice(0, 2)
  const followUps = isEn
    ? [
        ...others.map((p) => `Details on ${p.title.split(' - ')[0]}`),
        'Open Quick-CV 2D',
      ]
    : [
        ...others.map((p) => `Chi tiết ${p.title.split(' - ')[0]}`),
        'Mở Quick-CV 2D',
      ]

  return {
    reply,
    mode: 'local',
    matched: true,
    actions: [
      { type: 'panel', target: 'projects', labelKey: 'game.ai.action_open_projects' },
      { type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' },
    ],
    followUps,
    effect: null,
  }
}

function inferTopicFromHistory(history) {
  for (let i = history.length - 1; i >= 0; i--) {
    const entry = history[i]
    if (entry.role !== 'assistant') continue
    const t = entry.text.toLowerCase()
    if (/shn gear/.test(t) && !/hotel booking/.test(t)) return 'project:1'
    if (/hotel booking/.test(t) && !/shn gear/.test(t)) return 'project:2'
    if (/3d portfolio room/.test(t) && !/shn gear/.test(t)) return 'project:4'
    if (/shn gear|dự án|projects/.test(t)) return 'projects'
    if (/tech stack|frontend|backend|kỹ năng/.test(t)) return 'skills'
    if (/huflit|datacamp|gpa|kinh nghiệm|experience/.test(t)) return 'experience'
    if (/nova42|act ii|bí mật|secrets/.test(t)) return 'secrets'
    if (/email|linkedin|github|liên hệ|reach nghia/.test(t)) return 'contact'
  }
  return null
}

function buildRoomCommandReply(intent, isEn, storeSnapshot) {
  if (intent.category === 'lighting') {
    const labelMap = {
      morning: isEn ? 'Morning Daylight' : 'Trời Sáng Ấm Áp',
      sunset: isEn ? 'Golden Sunset' : 'Hoàng Hôn Ấm',
      rainy: isEn ? 'Cozy Rainy Mood' : 'Trời Mưa Thư Giãn',
      night: isEn ? 'Midnight Studio' : 'Chế Độ Ban Đêm',
    }
    const label = labelMap[intent.target] || intent.target
    return {
      reply: isEn
        ? `Done! I switched the 3D room atmosphere to **${label}**. You can also adjust lamps and wall palettes in Style Studio.`
        : `Đã chuyển không gian phòng 3D sang **${label}**! Bạn cũng có thể chỉnh đèn bàn, đèn dây hoặc màu tường trong Studio Phong Cách.`,
      mode: 'local',
      matched: true,
      actions: [
        { type: 'lighting', target: intent.target, labelKey: `game.ai.action_lighting_${intent.target}` },
        { type: 'customizer', labelKey: 'game.ai.action_open_customizer' },
      ],
      followUps: isEn
        ? ['Open Lo-Fi Player', 'Step to 3D Balcony', 'Act II Secrets']
        : ['Mở nhạc Lo-Fi', 'Bước ra ban công 3D', 'Bí mật Act II'],
      effect: intent.autoExecute ? { type: 'lighting', target: intent.target } : null,
    }
  }

  if (intent.category === 'walk') {
    const nameMap = {
      pc: isEn ? 'PC Workstation' : 'Bàn PC',
      tv: isEn ? 'Retro TV Console' : 'Kệ TV Arcade',
      cat: isEn ? 'Pixel Cat' : 'Chú Mèo Pixel',
      books: isEn ? 'Programming Bookshelf' : 'Tủ Sách Lập Trình',
      recordplayer: isEn ? 'Lo-Fi Turntable' : 'Máy Đĩa Than Lo-Fi',
      bed: isEn ? 'Cozy Bed' : 'Giường Ngủ',
      guestbook: isEn ? 'Guestbook Pinboard' : 'Bảng Lưu Niệm',
    }
    const targetName = nameMap[intent.target] || intent.target
    return {
      reply: isEn
        ? `Guiding the avatar over to **${targetName}** now! Press \`E\` (or tap **Interact**) once you arrive.`
        : `Đang dẫn nhân vật bước tới **${targetName}**! Khi tới nơi hãy nhấn \`E\` (hoặc nút **Tương tác**) để mở tính năng.`,
      mode: 'local',
      matched: true,
      actions: [{ type: 'walk', target: intent.target, labelKey: `game.ai.action_walk_${intent.target}` }],
      followUps: isEn
        ? ['Start 60s 3D Tour', 'Top Projects', 'Act II Secrets']
        : ['Chạy Tour 3D 60s', 'Dự án nổi bật', 'Bí mật Act II'],
      effect: { type: 'walk', target: intent.target },
    }
  }

  if (intent.category === 'balcony') {
    return {
      reply: isEn
        ? 'Stepping out to the **3D Night Balcony**! Enjoy the city skyline, brass telescope, and floating guestbook lanterns.'
        : 'Đang đưa bạn bước ra **Ban Công Đêm 3D**! Bạn có thể ngắm thành phố, dùng kính thiên văn đồng và xem đèn lồng lưu niệm.',
      mode: 'local',
      matched: true,
      actions: [
        { type: 'balcony', labelKey: 'game.ai.action_balcony' },
        { type: 'guestbook', labelKey: 'game.ai.action_guestbook' },
      ],
      followUps: isEn
        ? ['Open Lo-Fi Player', 'Switch to Night Mode', 'Contact Nghia']
        : ['Mở nhạc Lo-Fi', 'Bật chế độ đêm', 'Liên hệ Nghĩa'],
      effect: intent.autoExecute ? { type: 'balcony' } : null,
    }
  }

  if (intent.category === 'music') {
    return {
      reply: isEn
        ? 'Turning on the **Lo-Fi Vinyl Station**! You can switch tracks, scrub the vinyl, or sync radio playback with other visitors.'
        : 'Đang mở **Máy Đĩa Than Lo-Fi** cho bạn! Bạn có thể chọn bài, tua đĩa than hoặc bật Sync Radio nghe chung với khách khác.',
      mode: 'local',
      matched: true,
      actions: [{ type: 'music', labelKey: 'game.ai.action_music' }],
      followUps: isEn
        ? ['Switch to Rainy mood', 'Top Projects', 'Start 60s 3D Tour']
        : ['Bật trời mưa', 'Dự án nổi bật', 'Tour 3D 60s'],
      effect: intent.autoExecute ? { type: 'music' } : null,
    }
  }

  if (intent.category === 'tour_express') {
    return {
      reply: isEn
        ? 'Starting the **60-Second Recruiter Express Tour** — 4 key stops (PC Workstation, About Chair, TV Arcade, Contact) ending on the printable Quick-CV!'
        : 'Bắt đầu **Tour 3D 60 Giây cho Nhà Tuyển Dụng** — đi qua 4 điểm trọng tâm (Bàn PC, Giới thiệu, TV Game, Liên hệ) và kết thúc bằng Quick-CV A4!',
      mode: 'local',
      matched: true,
      actions: [
        { type: 'tour_express', labelKey: 'game.ai.action_express_tour' },
        { type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' },
      ],
      followUps: isEn
        ? ['Tech Stack', 'Experience & Certifications', 'Contact Nghia']
        : ['Tech Stack', 'Kinh nghiệm & Chứng chỉ', 'Liên hệ Nghĩa'],
      effect: intent.autoExecute ? { type: 'tour_express' } : null,
    }
  }

  if (intent.category === 'guestbook') {
    return {
      reply: isEn
        ? 'You can read visitor notes or pin your own colorful sticky note onto the **Pixel Room Guestbook**!'
        : 'Bạn có thể đọc lời nhắn của khách ghé thăm hoặc dán tờ giấy nhớ màu của riêng mình lên **Bảng Lưu Bút**!',
      mode: 'local',
      matched: true,
      actions: [{ type: 'guestbook', labelKey: 'game.ai.action_guestbook' }],
      followUps: isEn
        ? ['Open Photo Mode', 'Contact Nghia', 'Act II Secrets']
        : ['Chụp ảnh Polaroid', 'Liên hệ Nghĩa', 'Bí mật Act II'],
      effect: null,
    }
  }

  if (intent.category === 'photo') {
    return {
      reply: isEn
        ? 'Open **Polaroid Photo Mode** to apply film filters, pick avatar poses, and download or pin a snapshot to the wall!'
        : 'Mở **Chế Độ Chụp Ảnh Polaroid** để chọn bộ lọc màu phim, tạo dáng nhân vật và tải ảnh hoặc ghim lên tường!',
      mode: 'local',
      matched: true,
      actions: [{ type: 'photo', labelKey: 'game.ai.action_photo' }],
      followUps: isEn
        ? ['Open Style Studio', 'Step to 3D Balcony', 'Top Projects']
        : ['Mở Studio Phòng', 'Bước ra ban công 3D', 'Dự án nổi bật'],
      effect: null,
    }
  }

  if (intent.category === 'os') {
    return {
      reply: isEn
        ? '**Widow 11 Pro Max** is the interactive OS running on the room PC — featuring Projects, Skills, CodeLab (A* & Sorting), Lo-Fi Beat Maker, and Terminal (`unlock NOVA42`).'
        : '**Widow 11 Pro Max** là hệ điều hành giả lập trên máy tính 3D — gồm Projects, Skills, CodeLab (A* & Sorting), Beat Maker và Terminal (`unlock NOVA42`).',
      mode: 'local',
      matched: true,
      actions: [{ type: 'os', labelKey: 'game.ai.action_os' }],
      followUps: isEn
        ? ['Act II Secrets', 'Top Projects', 'Tech Stack']
        : ['Bí mật Act II', 'Dự án nổi bật', 'Tech Stack'],
      effect: null,
    }
  }

  // journal
  const discovered = storeSnapshot.discoveredCount ?? 0
  const relics = storeSnapshot.relicsCount ?? 0
  const shards = storeSnapshot.shardsCount ?? 0
  return {
    reply: isEn
      ? `**Your Exploration Progress:**\n• Landmarks: **${discovered}/${ROOM_LANDMARKS.length}**\n• Hidden Relics: **${relics}/${HIDDEN_COLLECTIBLES.length}**\n• Story Sparks: **${shards}/${STORY_CHAPTERS.length}**\nOpen the Explorer Journal to track quests, achievements, and fast-walk to any spot!`
      : `**Tiến độ Khám phá của bạn:**\n• Địa điểm: **${discovered}/${ROOM_LANDMARKS.length}**\n• Kỷ vật ẩn: **${relics}/${HIDDEN_COLLECTIBLES.length}**\n• Mảnh ký ức: **${shards}/${STORY_CHAPTERS.length}**\nMở Nhật Ký Khám Phá để xem nhiệm vụ, thành tựu và đi nhanh tới từng góc phòng!`,
    mode: 'local',
    matched: true,
    actions: [{ type: 'journal', labelKey: 'game.ai.action_journal' }],
    followUps: isEn
      ? ['Act II Secrets', 'Walk to PC Desk', 'Start 60s 3D Tour']
      : ['Bí mật Act II', 'Đi tới bàn PC', 'Tour 3D 60s'],
    effect: null,
  }
}

export function buildLocalReply(rawMessage, lang = 'vi', storeSnapshot = {}, history = []) {
  const q = String(rawMessage || '').toLowerCase().trim()
  const isEn = lang === 'en'

  // 0. Multi-turn follow-up resolution ("chi tiết hơn", "tell me more", etc.)
  if (FOLLOW_UP_RE.test(q) && history.length > 0) {
    const prevTopic = inferTopicFromHistory(history)
    if (prevTopic?.startsWith('project:')) {
      const id = Number(prevTopic.split(':')[1])
      const proj = projects.find((p) => p.id === id)
      if (proj) return buildProjectDetailReply(proj, isEn)
    }
    if (prevTopic === 'projects') {
      return buildProjectDetailReply(projects[0], isEn)
    }
    if (prevTopic === 'skills') {
      return buildLocalReply(isEn ? 'experience and certifications' : 'kinh nghiệm chứng chỉ', lang, storeSnapshot, [])
    }
    if (prevTopic === 'experience') {
      return buildLocalReply(isEn ? 'contact' : 'liên hệ', lang, storeSnapshot, [])
    }
    if (prevTopic === 'secrets') {
      return buildLocalReply(isEn ? 'open widow 11 os' : 'mở widow 11 os', lang, storeSnapshot, [])
    }
    if (prevTopic === 'contact') {
      return buildLocalReply(isEn ? 'about' : 'giới thiệu', lang, storeSnapshot, [])
    }
  }

  // 1. Direct 3D Room Commands
  const roomIntent = detectRoomIntent(q)
  if (roomIntent) {
    return buildRoomCommandReply(roomIntent, isEn, storeSnapshot)
  }

  // 2. Individual Project Deep-Dive
  const matchedProject = findMatchingProject(q)
  if (matchedProject) {
    return buildProjectDetailReply(matchedProject, isEn)
  }

  // 3. Projects Overview
  if (/(project|dự án|du an|portfolio|github|build|làm gì|lam gi)/.test(q)) {
    const lines = projects.map(
      (p) => `• **${p.title}** — \`${(p.tags || []).slice(0, 4).join(', ')}\``
    )
    return {
      reply: isEn
        ? `Here are Nghia's top projects:\n${lines.join('\n')}\nAsk me about any project name (e.g. **SHN Gear** or **Hotel Booking**) for architecture & links!`
        : `Các dự án tiêu biểu của Nghĩa gồm:\n${lines.join('\n')}\nBạn có thể hỏi sâu về từng dự án (ví dụ **SHN Gear** hoặc **Hotel Booking**) để xem kiến trúc & link GitHub!`,
      mode: 'local',
      matched: true,
      actions: [
        { type: 'panel', target: 'projects', labelKey: 'game.ai.action_open_projects' },
        { type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' },
      ],
      followUps: isEn
        ? ['Details on SHN Gear', 'Details on Hotel Booking', 'Tech Stack']
        : ['Chi tiết SHN Gear', 'Chi tiết Hotel Booking', 'Tech Stack'],
      effect: null,
    }
  }

  // 4. Skills & Tech Stack
  if (/(skill|kỹ năng|ky nang|tech|stack|react|three|node|typescript|python|postgresql|docker|\.net)/.test(q)) {
    const fe = skills.frontend.map((s) => `${s.name} (${s.level}%)`).join(', ')
    const be = skills.backend.map((s) => `${s.name} (${s.level}%)`).join(', ')
    const tools = skills.tools.map((s) => `${s.name} (${s.level}%)`).join(', ')
    return {
      reply: isEn
        ? `**Tech Stack Overview:**\n• **Frontend:** ${fe}\n• **Backend:** ${be}\n• **Tools:** ${tools}`
        : `**Tổng quan Kỹ năng Kỹ thuật:**\n• **Frontend:** ${fe}\n• **Backend:** ${be}\n• **Công cụ:** ${tools}`,
      mode: 'local',
      matched: true,
      actions: [
        { type: 'panel', target: 'skills', labelKey: 'game.ai.action_open_skills' },
        { type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' },
      ],
      followUps: isEn
        ? ['Experience & Certifications', 'Top Projects', 'Contact Nghia']
        : ['Kinh nghiệm & Chứng chỉ', 'Dự án nổi bật', 'Liên hệ Nghĩa'],
      effect: null,
    }
  }

  // 5. Experience, Education & DataCamp Certifications
  if (/(kinh nghiệm|kinh nghiem|experience|freelance|chứng chỉ|chung chi|certificate|certifications|datacamp|sql|gpa|education|học vấn|hoc van)/.test(q)) {
    const edu = education[0]
    const expLines = experience.map(
      (e) => `• **${isEn ? e.positionEn : e.position}** @ ${e.company} (${isEn ? e.durationEn : e.duration})`
    )
    const awardLines = awards.map((a) => `• ${a.title} — ${a.organization} (${a.year})`)
    return {
      reply: isEn
        ? `**Experience & Education:**\n${expLines.join('\n')}\n• **${edu.schoolEn}** — ${edu.degreeEn} (GPA **${edu.gpa}**)\n\n**Certifications:**\n${awardLines.join('\n')}`
        : `**Kinh nghiệm & Học vấn:**\n${expLines.join('\n')}\n• **${edu.school}** — ${edu.degree} (GPA **${edu.gpa}**)\n\n**Chứng chỉ:**\n${awardLines.join('\n')}`,
      mode: 'local',
      matched: true,
      actions: [
        { type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' },
        { type: 'panel', target: 'about', labelKey: 'game.ai.action_open_about' },
      ],
      followUps: isEn
        ? ['Top Projects', 'Contact Nghia', 'Start 60s 3D Tour']
        : ['Dự án nổi bật', 'Liên hệ Nghĩa', 'Tour 3D 60s'],
      effect: null,
    }
  }

  // 6. Contact / Hire / Email (checked before About so "Contact Nghia" / "Liên hệ Nghĩa" hits Contact)
  if (/(contact|liên hệ|lien he|email|phone|sđt|sdt|linkedin|hire|tuyển|tuyen|recruit)/.test(q)) {
    return {
      reply: isEn
        ? `Reach **${personalInfo.name}** directly at:\n• Email: ${personalInfo.email}\n• Phone: ${personalInfo.phone}\n• GitHub: ${personalInfo.github}\n• LinkedIn: ${personalInfo.linkedin}`
        : `Thông tin liên hệ trực tiếp của **${personalInfo.name}**:\n• Email: ${personalInfo.email}\n• SĐT: ${personalInfo.phone}\n• GitHub: ${personalInfo.github}\n• LinkedIn: ${personalInfo.linkedin}`,
      mode: 'local',
      matched: true,
      actions: [
        { type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' },
        { type: 'panel', target: 'contact', labelKey: 'game.ai.action_open_contact' },
      ],
      followUps: isEn
        ? ['Start 60s 3D Tour', 'Top Projects', 'Tech Stack']
        : ['Tour 3D 60s', 'Dự án nổi bật', 'Tech Stack'],
      effect: null,
    }
  }

  // 7. About / Bio / HUFLIT / CV
  if (/(about|giới thiệu|gioi thieu|huflit|nghĩa|nghia|ai vậy|who|cv|resume|học)/.test(q)) {
    return {
      reply: isEn
        ? `**${personalInfo.name}** — ${personalInfo.titleEn} (${personalInfo.locationEn}).\n${aboutMe.introEn}\n• Focus: \`${personalInfo.taglineEn}\`\n• Tip: Click **Quick-CV 2D** below for a recruiter-ready printable A4 resume!`
        : `**${personalInfo.name}** — ${personalInfo.title} (${personalInfo.location}).\n${aboutMe.intro}\n• Chuyên môn: \`${personalInfo.tagline}\`\n• Mẹo: Mở **Quick-CV 2D** bên dưới để xem & xuất CV chuẩn A4!`,
      mode: 'local',
      matched: true,
      actions: [
        { type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' },
        { type: 'panel', target: 'about', labelKey: 'game.ai.action_open_about' },
      ],
      followUps: isEn
        ? ['Experience & Certifications', 'Top Projects', 'Start 60s 3D Tour']
        : ['Kinh nghiệm & Chứng chỉ', 'Dự án nổi bật', 'Tour 3D 60s'],
      effect: null,
    }
  }

  // 8. Secrets / Act I NOVA42 / Act II / Mini-Games / Cat Laser
  if (/(secret|bí mật|bi mat|nova|cipher|act ?2|act ?i|quest|mèo|meo|cat|laser|speedrun|game|tv|trophy)/.test(q)) {
    const discovered = storeSnapshot.discoveredCount ?? 0
    const relics = storeSnapshot.relicsCount ?? 0
    const shards = storeSnapshot.shardsCount ?? 0
    return {
      reply: isEn
        ? `**Room Secrets & Gameplay** (${discovered}/${ROOM_LANDMARKS.length} spots • ${relics}/${HIDDEN_COLLECTIBLES.length} relics • ${shards}/${STORY_CHAPTERS.length} sparks):\n• **Act I Cipher:** Find 3 clues (PlanBoard, Top Drawer, Floor Runes \`Q\`) and run \`unlock NOVA42\` in Widow 11 Terminal.\n• **Act II (Midnight Build):** Unlock NOVA42 + switch sky to Night/Rainy + win 1 TV Trophy, then run \`build\` in Terminal.\n• **Cat Laser Toy:** Toggle the laser below so the cat chases your cursor!`
        : `**Bí mật & Lối chơi** (${discovered}/${ROOM_LANDMARKS.length} địa điểm • ${relics}/${HIDDEN_COLLECTIBLES.length} kỷ vật • ${shards}/${STORY_CHAPTERS.length} mảnh):\n• **Act I Cipher:** Tìm 3 ký hiệu (Bảng ghim, Ngăn kéo trên, Sàn \`Q\`) rồi gõ \`unlock NOVA42\` trong Terminal.\n• **Act II (Midnight Build):** Mở NOVA42 + bật trời Night/Rainy + thắng 1 Cúp TV, sau đó gõ \`build\` trong Terminal.\n• **Tia Laser cho mèo:** Bật tia laser bên dưới để mèo rượt theo con trỏ!`,
      mode: 'local',
      matched: true,
      actions: [
        { type: 'laser', labelKey: 'game.hud.cat_laser' },
        { type: 'os', labelKey: 'game.ai.action_os' },
      ],
      followUps: isEn
        ? ['Switch to Night Mode', 'Open Journal', 'Open Lo-Fi Player']
        : ['Bật chế độ đêm', 'Xem tiến độ phòng', 'Mở nhạc Lo-Fi'],
      effect: null,
    }
  }

  // 9. Customization / Seasons
  if (/(season|mùa|mua|theme|tường|tuong|studio|màu|color|led|thảm|tham|outfit)/.test(q)) {
    return {
      reply: isEn
        ? 'Inside **Style Studio**, you can customize Wall Paint, Desk RGB LED, Cat Coat, Rug Palette, Avatar Outfit, Smart Home Lamps, and Seasons (Spring, Summer, Autumn, Winter, Festival).'
        : 'Trong **Studio Phong Cách**, bạn có thể đổi màu Tường, đèn LED bàn PC, giống Mèo, Thảm, Trang phục, Đèn thông minh và hiệu ứng 4 Mùa (Xuân, Hạ, Thu, Đông, Lễ hội).',
      mode: 'local',
      matched: true,
      actions: [{ type: 'customizer', labelKey: 'game.ai.action_open_customizer' }],
      followUps: isEn
        ? ['Switch to Sunset', 'Switch to Rainy mood', 'Step to 3D Balcony']
        : ['Chuyển Hoàng hôn', 'Bật trời mưa', 'Bước ra ban công 3D'],
      effect: null,
    }
  }

  // 10. Fallback general summary
  return {
    reply: isEn
      ? `Hi! I'm Nghia's **Pixel Room Assistant**. Ask me about **Projects**, **Tech Stack**, **Experience & Certifications**, **Contact**, **Secrets (NOVA42 / Act II)** — or ask me to **control the 3D room** (e.g. *"Switch to Night Mode"*, *"Walk to PC"*, *"Open Lo-Fi music"*).`
      : `Chào bạn! Mình là **Trợ lý Phòng 3D của Nghĩa**. Bạn có thể hỏi về **Dự án**, **Tech Stack**, **Kinh nghiệm & Chứng chỉ**, **Liên hệ**, **Bí mật (NOVA42 / Act II)** — hoặc ra lệnh **điều khiển phòng 3D** (vd: *"Bật chế độ đêm"*, *"Đi tới bàn PC"*, *"Mở nhạc Lo-Fi"*).`,
    mode: 'local',
    matched: false,
    actions: [
      { type: 'quickcv', labelKey: 'game.ai.action_open_quickcv' },
      { type: 'panel', target: 'projects', labelKey: 'game.ai.action_open_projects' },
      { type: 'tour_express', labelKey: 'game.ai.action_express_tour' },
    ],
    followUps: isEn
      ? ['Top Projects', 'Tech Stack', 'Act II Secrets', 'Night Mode']
      : ['Dự án nổi bật', 'Tech Stack', 'Bí mật Act II', 'Bật chế độ đêm'],
    effect: null,
  }
}

export function shouldHandleLocally(rawMessage, history = [], { isQuickChip = false } = {}) {
  const q = String(rawMessage || '').toLowerCase().trim()
  if (!q) return true

  // 1. All deterministic 3D room commands execute locally at 0 tokens
  if (detectRoomIntent(q)) return true

  const localPreview = buildLocalReply(rawMessage, 'vi', {}, history)
  if (!localPreview.matched) return false

  // 2. Quick / follow-up chips always run locally at 0 tokens
  if (isQuickChip) return true

  // 3. Conversational follow-ups, questions, and open-ended prompts escalate to Edge LLM
  if (FOLLOW_UP_RE.test(q) || OPEN_ENDED_RE.test(q) || CONVERSATIONAL_Q_RE.test(q)) {
    return false
  }

  // 4. Only ultra-short keyword shortcuts (e.g. "tech stack", "cv", "dự án") stay 0-token local
  return q.length <= 20
}

export async function askPortfolioCompanion({
  message,
  lang = 'vi',
  storeSnapshot = {},
  history = [],
  isQuickChip = false,
  forceRefresh = false,
  skipLocalFastPath = false,
  onDelta,
  endpointOverride,
  fetchImpl,
}) {
  const cleanHistory = sanitizeHistory(history)
  const compoundEffects = detectMultiRoomIntents(message)
  const endpoint =
    endpointOverride !== undefined
      ? endpointOverride
      : import.meta.env?.VITE_AI_COMPANION_ENDPOINT
  const anonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY
  const fetcher = fetchImpl || globalThis.fetch

  // Hybrid Fast-Path: handle deterministic room commands, chips, and concise FAQs locally (0 token)
  const bypassLocal = Boolean(skipLocalFastPath && endpoint && fetcher)
  if (!endpoint || !fetcher || (!bypassLocal && shouldHandleLocally(message, cleanHistory, { isQuickChip }))) {
    const localRes = buildLocalReply(message, lang, storeSnapshot, cleanHistory)
    const effects = compoundEffects.length > 0 ? compoundEffects : localRes.effect ? [localRes.effect] : []
    return {
      ...localRes,
      effect: effects[0] || localRes.effect || null,
      effects,
      routedBy: endpoint ? 'hybrid-local' : 'local-only',
    }
  }

  // Edge Escalation: open-ended / analytical / unmatched queries go to Gemini Edge Function
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 20000)
  try {
    const headers = { 'Content-Type': 'application/json' }
    if (anonKey) {
      headers.apikey = anonKey
      headers.Authorization = `Bearer ${anonKey}`
    }
    const wantsStream = typeof onDelta === 'function'
    const payload = {
      message,
      lang,
      history: cleanHistory,
      context: {
        name: personalInfo.name,
        tagline: personalInfo.tagline,
        projectsCount: projects.length,
        storeSnapshot,
      },
    }
    if (forceRefresh) {
      payload.forceRefresh = true
    }
    if (wantsStream) {
      payload.stream = true
    }

    const res = await fetcher(endpoint, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify(payload),
    })
    clearTimeout(timer)
    if (res.ok) {
      const contentType = res.headers?.get?.('content-type') || ''
      if (wantsStream && contentType.includes('text/event-stream') && res.body?.getReader) {
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let sseBuffer = ''
        let currentEvent = 'message'
        let fullReply = ''
        let meta = {}

        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          sseBuffer += decoder.decode(value, { stream: true })
          const lines = sseBuffer.split(/\r?\n/)
          sseBuffer = lines.pop() || ''

          for (const rawLine of lines) {
            const line = rawLine.trimEnd()
            if (!line) {
              currentEvent = 'message'
              continue
            }
            if (line.startsWith('event:')) {
              currentEvent = line.slice(6).trim()
              continue
            }
            if (line.startsWith('data:')) {
              const rawJson = line.slice(5).trim()
              if (!rawJson) continue
              try {
                const parsed = JSON.parse(rawJson)
                if (currentEvent === 'meta') {
                  meta = parsed || {}
                } else if (currentEvent === 'delta' && typeof parsed?.text === 'string') {
                  fullReply += parsed.text
                  onDelta(fullReply, meta)
                }
              } catch {
                // Ignore partial SSE payload
              }
            }
          }
        }

        if (fullReply.trim()) {
          const effects =
            Array.isArray(meta.effects) && meta.effects.length > 0
              ? meta.effects
              : compoundEffects.length > 0
                ? compoundEffects
                : meta.effect
                  ? [meta.effect]
                  : []
          return {
            reply: fullReply.trim(),
            mode: meta.mode || 'edge',
            model: meta.model,
            memoryLoaded: Boolean(meta.memoryLoaded),
            actions: Array.isArray(meta.actions) ? meta.actions : [],
            followUps: Array.isArray(meta.followUps) ? meta.followUps : [],
            effect: meta.effect || effects[0] || null,
            effects,
            routedBy: 'edge',
          }
        }
      }

      const data = await res.json()
      if (data?.reply) {
        const replyText = String(data.reply)
        if (wantsStream) {
          onDelta(replyText, data)
        }
        const effects =
          Array.isArray(data.effects) && data.effects.length > 0
            ? data.effects
            : compoundEffects.length > 0
              ? compoundEffects
              : data.effect
                ? [data.effect]
                : []
        return {
          reply: replyText,
          mode: data.mode || 'edge',
          model: data.model,
          memoryLoaded: Boolean(data.memoryLoaded),
          actions: Array.isArray(data.actions) ? data.actions : [],
          followUps: Array.isArray(data.followUps) ? data.followUps : [],
          effect: data.effect || effects[0] || null,
          effects,
          routedBy: 'edge',
        }
      }
    } else if (!fetchImpl && typeof console !== 'undefined') {
      console.warn('[AICompanion] Edge request fallback:', res.status)
    }
  } catch (err) {
    clearTimeout(timer)
    if (!fetchImpl && typeof console !== 'undefined') {
      console.warn('[AICompanion] Edge request error:', err?.name || err)
    }
  }

  const fallback = buildLocalReply(message, lang, storeSnapshot, cleanHistory)
  const fallbackEffects = compoundEffects.length > 0 ? compoundEffects : fallback.effect ? [fallback.effect] : []
  return {
    ...fallback,
    effect: fallbackEffects[0] || fallback.effect || null,
    effects: fallbackEffects,
    routedBy: 'edge-fallback',
  }
}
