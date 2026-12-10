import { supabase, isSupabaseConfigured } from './supabaseClient'
import { eventBus, APP_EVENTS } from '../utils/eventBus'
import {
  personalInfo as defaultPersonalInfo,
  aboutMe as defaultAboutMe,
  skills as defaultSkills,
  projects as defaultProjects,
} from '../data/portfolio'
import { playlist as defaultPlaylist } from '../data/playlist'

// LocalStorage cache keys for offline edits / local fallback
const STORAGE_KEYS = {
  PROJECTS: 'portfolio_local_projects',
  SKILLS: 'portfolio_local_skills',
  PLAYLIST: 'portfolio_local_playlist',
  PROFILE: 'portfolio_local_profile',
  GUESTBOOK: 'portfolio_local_guestbook',
  GAME_SCORES: 'portfolio_local_scores',
  VISITOR_ID: 'pixel_room_visitor_id',
  VISITOR_NAME: 'pixel_room_visitor_name',
  ROOM_STATS: 'portfolio_local_room_stats',
  SPEEDRUNS: 'portfolio_local_speedruns',
  COMMUNITY_PHOTOS: 'portfolio_local_community_photos',
  AI_MEMORY: 'portfolio_local_ai_memory',
}

export function getOrCreateVisitorId() {
  try {
    let id = localStorage.getItem(STORAGE_KEYS.VISITOR_ID)
    if (!id) {
      const rand = Math.random().toString(36).slice(2, 8).toUpperCase()
      id = `EXP-${rand}`
      localStorage.setItem(STORAGE_KEYS.VISITOR_ID, id)
    }
    return id
  } catch {
    return `EXP-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
  }
}

export function setVisitorId(nextId) {
  const clean = String(nextId || '').trim().toUpperCase().slice(0, 32)
  if (!clean) return getOrCreateVisitorId()
  try {
    localStorage.setItem(STORAGE_KEYS.VISITOR_ID, clean)
  } catch {}
  return clean
}

export function getVisitorName() {
  try {
    return localStorage.getItem(STORAGE_KEYS.VISITOR_NAME) || 'Explorer'
  } catch {
    return 'Explorer'
  }
}

export function setVisitorName(name) {
  const clean = String(name || '').trim().slice(0, 24) || 'Explorer'
  try {
    localStorage.setItem(STORAGE_KEYS.VISITOR_NAME, clean)
  } catch {}
  return clean
}

export const isCloudConnected = () => isSupabaseConfigured() && Boolean(supabase)

export const MIN_SPEEDRUN_MS = 8000
export const MAX_SPEEDRUN_MS = 3600000

const getStored = (key, fallback) => {
  try {
    const data = localStorage.getItem(key)
    return data ? JSON.parse(data) : fallback
  } catch (e) {
    console.warn('LocalStorage read error:', e)
    return fallback
  }
}

const setStored = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (e) {
    console.warn('LocalStorage write error:', e)
  }
}

const VALID_AI_TONES = ['friendly', 'professional', 'playful', 'mentor']

export const DEFAULT_AI_MEMORY = {
  personaName: 'Pixel Room Companion',
  toneStyle: 'friendly',
  ownerBio:
    'Lê Trọng Nghĩa là Full-stack Developer tại TP.HCM (đã tốt nghiệp Cử nhân CNTT năm 2026, GPA 3.22), làm Freelance Full-stack từ 2023. Thế mạnh nổi bật là React, TypeScript, Next.js, Node.js, PostgreSQL, Three.js / React Three Fiber và 3 chứng chỉ SQL từ DataCamp.',
  memoryNotes:
    '- Yêu thích xây dựng sản phẩm web có tính tương tác cao, trải nghiệm mượt và thẩm mỹ Warm Architectural Studio ấm áp thay vì giao diện phẳng nhàm chán.\n- Đam mê vừa làm kỹ thuật Full-stack vừa chăm chút UI/UX chi tiết (pixel room 3D isometric, ban công đêm, máy đĩa than Lo-Fi, 5 game retro trên TV, Widow 11 Pro Max OS).\n- Luôn hướng tới code sạch, tối ưu hiệu năng WebGL 60 FPS và sẵn sàng học công nghệ mới qua các dự án thực tế như SHN Gear và Hotel Booking Management System.',
  customRules:
    '- Xưng "mình", gọi khách truy cập là "bạn"; nói tự nhiên, thân thiện, súc tích và giữ đúng thông tin thực tế về Nghĩa.\n- Nghĩa đã ra trường và hiện là Full-stack Developer; chỉ nhắc tới HUFLIT như một kỷ niệm thời đại học hoặc khi khách hỏi về học vấn, không giới thiệu Nghĩa là sinh viên đang theo học.\n- Khi nhà tuyển dụng hỏi, nhấn mạnh tư duy giải quyết vấn đề, kỹ năng Full-stack và mời họ xem Quick-CV 2D hoặc chạy Tour 60s.',
  updatedAt: null,
}

export function sanitizeAIMemory(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const personaRaw = src.personaName ?? src.persona_name ?? DEFAULT_AI_MEMORY.personaName
  const toneRaw = src.toneStyle ?? src.tone_style ?? DEFAULT_AI_MEMORY.toneStyle
  const bioRaw = src.ownerBio ?? src.owner_bio ?? DEFAULT_AI_MEMORY.ownerBio
  const notesRaw = src.memoryNotes ?? src.memory_notes ?? DEFAULT_AI_MEMORY.memoryNotes
  const rulesRaw = src.customRules ?? src.custom_rules ?? DEFAULT_AI_MEMORY.customRules
  const updatedRaw = src.updatedAt ?? src.updated_at ?? null

  const personaName = String(personaRaw).trim().slice(0, 80) || DEFAULT_AI_MEMORY.personaName
  const toneStyle = VALID_AI_TONES.includes(toneRaw) ? toneRaw : DEFAULT_AI_MEMORY.toneStyle

  return {
    personaName,
    toneStyle,
    ownerBio: String(bioRaw ?? '').trim().slice(0, 4000),
    memoryNotes: String(notesRaw ?? '').trim().slice(0, 6000),
    customRules: String(rulesRaw ?? '').trim().slice(0, 2000),
    updatedAt: updatedRaw || null,
  }
}

// ==========================================
// 1. PROJECTS
// ==========================================
export const dataService = {
  async getProjects() {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('projects')
          .select('*')
          .order('sort_order', { ascending: true })

        if (!error && data && data.length > 0) {
          // Normalize Supabase format to app project schema
          return data.map((p) => ({
            id: p.id,
            title: p.title,
            description: p.description,
            descriptionEn: p.description_en || p.description,
            fullDescription: p.full_description || p.description,
            fullDescriptionEn: p.full_description_en || p.description_en,
            image: p.image,
            tags: p.tags || [],
            features: p.features || [],
            featuresEn: p.features_en || [],
            role: p.role || 'Full-stack Developer',
            team: p.team || '1 thành viên',
            teamEn: p.team_en || '1 member',
            duration: p.duration || '',
            durationEn: p.duration_en || '',
            github: p.github,
            demo: p.demo,
            featured: p.featured ?? true,
            sort_order: p.sort_order ?? 0,
          }))
        }
      } catch (err) {
        console.warn('Supabase getProjects error, falling back:', err)
      }
    }

    return getStored(STORAGE_KEYS.PROJECTS, defaultProjects)
  },

  async saveProject(project) {
    if (isSupabaseConfigured() && supabase) {
      const payload = {
        title: project.title,
        description: project.description,
        description_en: project.descriptionEn,
        full_description: project.fullDescription,
        full_description_en: project.fullDescriptionEn,
        image: project.image,
        tags: project.tags,
        features: project.features,
        features_en: project.featuresEn,
        role: project.role,
        team: project.team,
        team_en: project.teamEn,
        duration: project.duration,
        duration_en: project.durationEn,
        github: project.github,
        demo: project.demo,
        featured: project.featured,
        sort_order: project.sort_order ?? 0,
      }

      if (project.id && typeof project.id === 'number' && project.id > 100) {
        const { data, error } = await supabase
          .from('projects')
          .update(payload)
          .eq('id', project.id)
          .select()
        if (!error) return data[0]
      } else {
        const { data, error } = await supabase
          .from('projects')
          .insert([payload])
          .select()
        if (!error) return data[0]
      }
    }

    // Local fallback update
    const current = getStored(STORAGE_KEYS.PROJECTS, defaultProjects)
    let updated
    if (project.id) {
      updated = current.map((p) => (p.id === project.id ? { ...p, ...project } : p))
    } else {
      const newId = Date.now()
      updated = [...current, { ...project, id: newId }]
    }
    setStored(STORAGE_KEYS.PROJECTS, updated)
    return project
  },

  async deleteProject(id) {
    if (isSupabaseConfigured() && supabase) {
      try {
        await supabase.from('projects').delete().eq('id', id)
      } catch (e) {
        console.warn('Supabase delete error:', e)
      }
    }
    const current = getStored(STORAGE_KEYS.PROJECTS, defaultProjects)
    const updated = current.filter((p) => p.id !== id)
    setStored(STORAGE_KEYS.PROJECTS, updated)
    return true
  },

  // ==========================================
  // 2. SKILLS
  // ==========================================
  async getSkills() {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('skills')
          .select('*')
          .order('sort_order', { ascending: true })

        if (!error && data && data.length > 0) {
          const grouped = { frontend: [], backend: [], tools: [] }
          data.forEach((s) => {
            if (grouped[s.category]) {
              grouped[s.category].push({
                id: s.id,
                name: s.name,
                level: s.level,
                icon: s.icon,
              })
            }
          })
          return grouped
        }
      } catch (err) {
        console.warn('Supabase getSkills error, falling back:', err)
      }
    }

    return getStored(STORAGE_KEYS.SKILLS, defaultSkills)
  },

  async saveSkillCategory(category, skillItems) {
    if (isSupabaseConfigured() && supabase) {
      try {
        // Simple replace for category
        await supabase.from('skills').delete().eq('category', category)
        const rows = skillItems.map((item, idx) => ({
          category,
          name: item.name,
          level: item.level,
          icon: item.icon || null,
          sort_order: idx,
        }))
        await supabase.from('skills').insert(rows)
      } catch (e) {
        console.warn('Supabase skill update error:', e)
      }
    }
    const current = getStored(STORAGE_KEYS.SKILLS, defaultSkills)
    const updated = { ...current, [category]: skillItems }
    setStored(STORAGE_KEYS.SKILLS, updated)
    return updated
  },

  // ==========================================
  // 3. PLAYLIST
  // ==========================================
  async getPlaylist() {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('playlist')
          .select('*')
          .order('sort_order', { ascending: true })

        if (!error && data && data.length > 0) {
          return data.map((t) => ({
            id: t.id,
            title: t.title,
            artist: t.artist,
            src: t.src,
            duration: t.duration || '3:30',
            coverUrl: t.cover_url,
          }))
        }
      } catch (err) {
        console.warn('Supabase getPlaylist error, falling back:', err)
      }
    }

    return getStored(STORAGE_KEYS.PLAYLIST, defaultPlaylist)
  },

  async savePlaylist(songs) {
    if (isSupabaseConfigured() && supabase) {
      try {
        await supabase.from('playlist').delete().neq('id', -1)
        const rows = songs.map((s, idx) => ({
          title: s.title,
          artist: s.artist,
          src: s.src,
          duration: s.duration,
          cover_url: s.coverUrl || null,
          sort_order: idx,
        }))
        await supabase.from('playlist').insert(rows)
      } catch (e) {
        console.warn('Supabase playlist save error:', e)
      }
    }
    setStored(STORAGE_KEYS.PLAYLIST, songs)
    return songs
  },

  // ==========================================
  // 4. PROFILE & BIO
  // ==========================================
  async getProfile() {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.from('profiles').select('*').limit(1)
        if (!error && data && data.length > 0) {
          const p = data[0]
          return {
            personalInfo: {
              name: p.name,
              title: p.title_vi,
              titleEn: p.title_en,
              tagline: p.tagline_vi,
              taglineEn: p.tagline_en,
              email: p.email,
              phone: p.phone,
              github: p.github,
              linkedin: p.linkedin,
              website: p.website,
              location: p.location_vi,
              locationEn: p.location_en,
            },
            aboutMe: {
              intro: p.intro_vi,
              introEn: p.intro_en,
              description: p.description_vi,
              descriptionEn: p.description_en,
              highlights: defaultAboutMe.highlights,
              highlightsEn: defaultAboutMe.highlightsEn,
            },
          }
        }
      } catch (e) {
        console.warn('Supabase getProfile error:', e)
      }
    }

    const stored = getStored(STORAGE_KEYS.PROFILE, null)
    if (stored) return stored

    return {
      personalInfo: defaultPersonalInfo,
      aboutMe: defaultAboutMe,
    }
  },

  async saveProfile(profileData) {
    if (isSupabaseConfigured() && supabase) {
      try {
        const payload = {
          name: profileData.personalInfo.name,
          title_vi: profileData.personalInfo.title,
          title_en: profileData.personalInfo.titleEn,
          tagline_vi: profileData.personalInfo.tagline,
          tagline_en: profileData.personalInfo.taglineEn,
          email: profileData.personalInfo.email,
          phone: profileData.personalInfo.phone,
          github: profileData.personalInfo.github,
          linkedin: profileData.personalInfo.linkedin,
          website: profileData.personalInfo.website,
          location_vi: profileData.personalInfo.location,
          location_en: profileData.personalInfo.locationEn,
          intro_vi: profileData.aboutMe.intro,
          intro_en: profileData.aboutMe.introEn,
          description_vi: profileData.aboutMe.description,
          description_en: profileData.aboutMe.descriptionEn,
          updated_at: new Date().toISOString(),
        }

        const { data: existing } = await supabase.from('profiles').select('id').limit(1)
        if (existing && existing.length > 0) {
          await supabase.from('profiles').update(payload).eq('id', existing[0].id)
        } else {
          await supabase.from('profiles').insert([payload])
        }
      } catch (e) {
        console.warn('Supabase profile save error:', e)
      }
    }
    setStored(STORAGE_KEYS.PROFILE, profileData)
    return profileData
  },

  // ==========================================
  // 5. GUESTBOOK / STICKY NOTES
  // ==========================================
  async getGuestbookNotes() {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('guestbook')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50)

        if (!error && data) return data
      } catch (e) {
        console.warn('Supabase guestbook error:', e)
      }
    }

    // Default sample sticky notes
    const defaultNotes = [
      {
        id: 1,
        author_name: 'Minh Hoàng',
        message: 'Căn phòng 3D quá đẹp và sáng tạo! Chúc Nghĩa ngày càng thành công nhé 🚀',
        color: '#fef08a',
        created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
        is_approved: true,
      },
      {
        id: 2,
        author_name: 'Sarah',
        message: 'Love the cozy lofi vibes and the retro games on TV! Great job! ✨',
        color: '#bae6fd',
        created_at: new Date(Date.now() - 3600000 * 12).toISOString(),
        is_approved: true,
      },
      {
        id: 3,
        author_name: 'Khánh Duy',
        message: 'Game Snake nghiện thật sự, đã phá kỷ lục 120 điểm rồi nha 😎',
        color: '#fbcfe8',
        created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
        is_approved: true,
      },
    ]

    return getStored(STORAGE_KEYS.GUESTBOOK, defaultNotes)
  },

  async addGuestbookNote(note) {
    const newNote = {
      author_name: note.authorName || 'Ẩn danh',
      message: note.message,
      color: note.color || '#fef08a',
      is_approved: true,
      created_at: new Date().toISOString(),
    }

    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.from('guestbook').insert([newNote]).select()
        if (!error && data) return data[0]
      } catch (e) {
        console.warn('Supabase add guestbook error:', e)
      }
    }

    const current = getStored(STORAGE_KEYS.GUESTBOOK, [])
    const updated = [{ ...newNote, id: Date.now() }, ...current]
    setStored(STORAGE_KEYS.GUESTBOOK, updated)
    return updated[0]
  },

  async deleteGuestbookNote(id) {
    if (isSupabaseConfigured() && supabase) {
      try {
        await supabase.from('guestbook').delete().eq('id', id)
      } catch (e) {
        console.warn('Supabase delete guestbook error:', e)
      }
    }
    const current = getStored(STORAGE_KEYS.GUESTBOOK, [])
    const updated = current.filter((n) => n.id !== id)
    setStored(STORAGE_KEYS.GUESTBOOK, updated)
    return true
  },

  // ==========================================
  // 6. GAME LEADERBOARD
  // ==========================================
  async getGameLeaderboard(gameName) {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('game_scores')
          .select('*')
          .eq('game_name', gameName)
          .order('score', { ascending: false })
          .limit(10)

        if (!error && data) return data
      } catch (e) {
        console.warn('Supabase game scores error:', e)
      }
    }

    const allScores = getStored(STORAGE_KEYS.GAME_SCORES, {
      snake: [
        { player_name: 'PixelKing', score: 140, created_at: new Date().toISOString() },
        { player_name: 'Nghia Le', score: 95, created_at: new Date().toISOString() },
        { player_name: 'Guest99', score: 60, created_at: new Date().toISOString() },
      ],
      tetris: [
        { player_name: 'RetroFan', score: 12400, created_at: new Date().toISOString() },
        { player_name: 'Nghia Le', score: 8500, created_at: new Date().toISOString() },
      ],
      pong: [
        { player_name: 'Champion', score: 15, created_at: new Date().toISOString() },
        { player_name: 'HUFLIT_Dev', score: 11, created_at: new Date().toISOString() },
      ],
      dino: [
        { player_name: 'T-Rex Master', score: 980, created_at: new Date().toISOString() },
        { player_name: 'Runner', score: 620, created_at: new Date().toISOString() },
      ],
      breakout: [
        { player_name: 'NeonBreaker', score: 640, created_at: new Date().toISOString() },
        { player_name: 'Nghia Le', score: 420, created_at: new Date().toISOString() },
      ],
    })

    return allScores[gameName] || []
  },

  async submitGameScore(gameName, playerName, score) {
    const entry = {
      game_name: gameName,
      player_name: playerName || 'Player',
      score: Number(score),
      created_at: new Date().toISOString(),
    }

    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.from('game_scores').insert([entry]).select()
        if (!error && data) return data[0]
      } catch (e) {
        console.warn('Supabase submit score error:', e)
      }
    }

    const allScores = getStored(STORAGE_KEYS.GAME_SCORES, {})
    const currentList = allScores[gameName] || []
    const updatedList = [...currentList, entry].sort((a, b) => b.score - a.score).slice(0, 10)
    allScores[gameName] = updatedList
    setStored(STORAGE_KEYS.GAME_SCORES, allScores)
    return entry
  },

  // ==========================================
  // 7. CLOUD EXPLORER PROFILE SYNC (v3.0)
  // ==========================================
  async loadCloudProfile(visitorId) {
    const id = visitorId || getOrCreateVisitorId()
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('explorer_profiles')
          .select('*')
          .eq('visitor_id', id)
          .limit(1)

        if (!error && data && data.length > 0) {
          const row = data[0]
          return {
            visitorId: row.visitor_id,
            displayName: row.display_name || 'Explorer',
            xp: row.xp || 0,
            discoveredIds: Array.isArray(row.discovered_ids) ? row.discovered_ids : [],
            collectedIds: Array.isArray(row.collected_ids) ? row.collected_ids : [],
            collectedShards: Array.isArray(row.collected_shards) ? row.collected_shards : [],
            unlockedTrophies: Array.isArray(row.unlocked_trophies) ? row.unlocked_trophies : [],
            completedQuestIds: Array.isArray(row.completed_quest_ids) ? row.completed_quest_ids : [],
            unlockedAchievements: Array.isArray(row.unlocked_achievements) ? row.unlocked_achievements : [],
            holoBlueprintUnlocked: Boolean(row.holo_blueprint_unlocked),
            roomAwakened: Boolean(row.room_awakened),
            avatarFlannel: row.avatar_flannel || 'navy',
            avatarAccessory: row.avatar_accessory || 'none',
            rugTheme: row.rug_theme || 'terracotta',
            wallTheme: row.room_theme?.wallTheme || 'cream',
            deskLedTheme: row.room_theme?.deskLedTheme || 'indigo',
            catTheme: row.room_theme?.catTheme || 'tuxedo',
            bestSpeedrunMs: typeof row.best_speedrun_ms === 'number' ? row.best_speedrun_ms : null,
            updatedAt: row.updated_at,
          }
        }
      } catch (e) {
        console.warn('Supabase loadCloudProfile error:', e)
      }
    }
    return null
  },

  async syncCloudProfile(visitorId, profile) {
    const id = visitorId || getOrCreateVisitorId()
    if (!profile) return { ok: false, mode: 'local' }

    if (isSupabaseConfigured() && supabase) {
      try {
        const payload = {
          visitor_id: id,
          display_name: profile.displayName || getVisitorName(),
          xp: Number(profile.xp) || 0,
          discovered_ids: profile.discoveredIds || [],
          collected_ids: profile.collectedIds || [],
          collected_shards: profile.collectedShards || [],
          unlocked_trophies: profile.unlockedTrophies || [],
          completed_quest_ids: profile.completedQuestIds || [],
          unlocked_achievements: profile.unlockedAchievements || [],
          holo_blueprint_unlocked: Boolean(profile.holoBlueprintUnlocked),
          room_awakened: Boolean(profile.roomAwakened),
          avatar_flannel: profile.avatarFlannel || 'navy',
          avatar_accessory: profile.avatarAccessory || 'none',
          rug_theme: profile.rugTheme || 'terracotta',
          room_theme: {
            wallTheme: profile.wallTheme || 'cream',
            deskLedTheme: profile.deskLedTheme || 'indigo',
            catTheme: profile.catTheme || 'tuxedo',
          },
          best_speedrun_ms: typeof profile.bestSpeedrunMs === 'number' ? profile.bestSpeedrunMs : null,
          updated_at: new Date().toISOString(),
        }
        const { error } = await supabase
          .from('explorer_profiles')
          .upsert(payload, { onConflict: 'visitor_id' })
        if (!error) {
          return { ok: true, mode: 'live' }
        }
        // Retry without room_theme if DB has not run v3.3 migration yet
        if (String(error.message || '').includes('room_theme')) {
          const { room_theme: _omitted, ...legacyPayload } = payload
          const retry = await supabase
            .from('explorer_profiles')
            .upsert(legacyPayload, { onConflict: 'visitor_id' })
          if (!retry.error) {
            return { ok: true, mode: 'live' }
          }
        }
      } catch (e) {
        console.warn('Supabase syncCloudProfile error:', e)
      }
    }

    return { ok: true, mode: 'local' }
  },

  // ==========================================
  // 8. GLOBAL ROOM TELEMETRY STATS (v3.0)
  // ==========================================
  async getRoomStats() {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('room_world_state')
          .select('*')
          .eq('id', 1)
          .limit(1)

        if (!error && data && data.length > 0) {
          const row = data[0]
          const normalized = {
            totalVisits: Number(row.total_visits) || 0,
            totalCatPets: Number(row.total_cat_pets) || 0,
            totalCipherSolves: Number(row.total_cipher_solves) || 0,
          }
          setStored(STORAGE_KEYS.ROOM_STATS, normalized)
          return normalized
        }
      } catch (e) {
        console.warn('Supabase getRoomStats error:', e)
      }
    }

    return getStored(STORAGE_KEYS.ROOM_STATS, {
      totalVisits: 1,
      totalCatPets: 0,
      totalCipherSolves: 0,
    })
  },

  async incrementRoomStat(statName) {
    const localStats = getStored(STORAGE_KEYS.ROOM_STATS, {
      totalVisits: 1,
      totalCatPets: 0,
      totalCipherSolves: 0,
    })
    if (statName === 'total_visits') localStats.totalVisits += 1
    else if (statName === 'total_cat_pets') localStats.totalCatPets += 1
    else if (statName === 'total_cipher_solves') localStats.totalCipherSolves += 1
    setStored(STORAGE_KEYS.ROOM_STATS, localStats)

    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.rpc('increment_room_stat', { stat_name: statName })
        if (!error && data) {
          const updated = {
            totalVisits: Number(data.total_visits) || localStats.totalVisits,
            totalCatPets: Number(data.total_cat_pets) || localStats.totalCatPets,
            totalCipherSolves: Number(data.total_cipher_solves) || localStats.totalCipherSolves,
          }
          setStored(STORAGE_KEYS.ROOM_STATS, updated)
          return updated
        }
      } catch (e) {
        console.warn('Supabase incrementRoomStat error:', e)
      }
    }

    return localStats
  },

  // ==========================================
  // 9. SPEEDRUN CHALLENGE LEADERBOARD (v3.0)
  // ==========================================
  async getSpeedrunLeaderboard() {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('speedrun_runs')
          .select('*')
          .order('duration_ms', { ascending: true })
          .limit(15)

        if (!error && data) return data
      } catch (e) {
        console.warn('Supabase getSpeedrunLeaderboard error:', e)
      }
    }

    return getStored(STORAGE_KEYS.SPEEDRUNS, [
      {
        id: 'sr_1',
        player_name: 'Nghia Le',
        duration_ms: 42850,
        relics_count: 8,
        shards_count: 4,
        created_at: new Date().toISOString(),
      },
      {
        id: 'sr_2',
        player_name: 'PixelRunner',
        duration_ms: 56420,
        relics_count: 8,
        shards_count: 2,
        created_at: new Date().toISOString(),
      },
    ])
  },

  async submitSpeedrun({ visitorId, playerName, durationMs, relicsCount = 8, shardsCount = 0 }) {
    const ms = Number(durationMs)
    if (!Number.isFinite(ms) || ms < MIN_SPEEDRUN_MS || ms > MAX_SPEEDRUN_MS) {
      return null
    }

    const cleanName = (playerName || getVisitorName()).trim().slice(0, 24) || 'Explorer'
    const entry = {
      visitor_id: visitorId || getOrCreateVisitorId(),
      player_name: cleanName,
      duration_ms: Math.round(ms),
      relics_count: Number(relicsCount) === 8 ? 8 : 8,
      shards_count: Math.max(0, Math.min(20, Math.round(Number(shardsCount) || 0))),
      created_at: new Date().toISOString(),
    }

    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase.from('speedrun_runs').insert([entry]).select()
        if (!error && data && data[0]) return data[0]
      } catch (e) {
        console.warn('Supabase submitSpeedrun error:', e)
      }
    }

    const current = getStored(STORAGE_KEYS.SPEEDRUNS, [])
    const updated = [{ ...entry, id: `sr_${Date.now()}` }, ...current]
      .sort((a, b) => a.duration_ms - b.duration_ms)
      .slice(0, 15)
    setStored(STORAGE_KEYS.SPEEDRUNS, updated)
    return updated[0]
  },

  // ==========================================
  // 10. REALTIME GUESTBOOK SUBSCRIPTION (v3.0)
  // ==========================================
  subscribeGuestbook(onInsert) {
    if (!isSupabaseConfigured() || !supabase || typeof onInsert !== 'function') {
      return () => {}
    }

    const channel = supabase
      .channel('guestbook-live-wall')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'guestbook' },
        (payload) => {
          if (payload?.new) {
            onInsert(payload.new)
          }
        }
      )
      .subscribe()

    return () => {
      try {
        supabase.removeChannel(channel)
      } catch {}
    }
  },

  // ==========================================
  // 11. ADMIN CLOUD MODERATION & HEALTH (v3.1)
  // ==========================================
  async deleteSpeedrun(id) {
    if (isSupabaseConfigured() && supabase) {
      try {
        await supabase.from('speedrun_runs').delete().eq('id', id)
      } catch (e) {
        console.warn('Supabase deleteSpeedrun error:', e)
      }
    }
    const current = getStored(STORAGE_KEYS.SPEEDRUNS, [])
    const updated = current.filter((item) => item.id !== id)
    setStored(STORAGE_KEYS.SPEEDRUNS, updated)
    return true
  },

  async getExplorerProfiles(limit = 30) {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('explorer_profiles')
          .select('*')
          .order('xp', { ascending: false })
          .order('updated_at', { ascending: false })
          .limit(limit)

        if (!error && Array.isArray(data)) {
          return data
        }
      } catch (e) {
        console.warn('Supabase getExplorerProfiles error:', e)
      }
    }

    return [
      {
        visitor_id: getOrCreateVisitorId(),
        display_name: getVisitorName(),
        xp: 0,
        best_speedrun_ms: null,
        updated_at: new Date().toISOString(),
        _local: true,
      },
    ]
  },

  async deleteExplorerProfile(visitorId) {
    if (isSupabaseConfigured() && supabase) {
      try {
        await supabase.from('explorer_profiles').delete().eq('visitor_id', visitorId)
      } catch (e) {
        console.warn('Supabase deleteExplorerProfile error:', e)
      }
    }
    return true
  },

  async resetRoomStats() {
    const zeroed = {
      totalVisits: 0,
      totalCatPets: 0,
      totalCipherSolves: 0,
    }
    if (isSupabaseConfigured() && supabase) {
      try {
        await supabase
          .from('room_world_state')
          .update({
            total_visits: 0,
            total_cat_pets: 0,
            total_cipher_solves: 0,
            updated_at: new Date().toISOString(),
          })
          .eq('id', 1)
      } catch (e) {
        console.warn('Supabase resetRoomStats error:', e)
      }
    }
    setStored(STORAGE_KEYS.ROOM_STATS, zeroed)
    return zeroed
  },

  async checkCloudHealth() {
    const realtimeChannel = import.meta.env.VITE_SUPABASE_REALTIME_CHANNEL || 'pixel-room-lobby'
    if (!isSupabaseConfigured() || !supabase) {
      return {
        configured: false,
        dbReachable: false,
        latencyMs: null,
        authEmail: null,
        realtimeChannel,
        error: null,
      }
    }

    const t0 = performance.now()
    try {
      const [dbRes, authRes] = await Promise.all([
        supabase.from('room_world_state').select('id').eq('id', 1).limit(1),
        supabase.auth.getSession(),
      ])
      const latencyMs = Math.round(performance.now() - t0)
      return {
        configured: true,
        dbReachable: !dbRes.error,
        latencyMs,
        authEmail: authRes?.data?.session?.user?.email || null,
        realtimeChannel,
        error: dbRes.error ? dbRes.error.message : null,
      }
    } catch (e) {
      return {
        configured: true,
        dbReachable: false,
        latencyMs: Math.round(performance.now() - t0),
        authEmail: null,
        realtimeChannel,
        error: e?.message || 'Connection failed',
      }
    }
  },

  // ==========================================
  // 12. COMMUNITY CLOUD PHOTO WALL (v3.3)
  // ==========================================
  async getCommunityPhotos(limit = 12) {
    const localList = getStored(STORAGE_KEYS.COMMUNITY_PHOTOS, [])
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('community_photos')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(limit)

        if (!error && Array.isArray(data)) {
          const seen = new Set(data.map((d) => d.image_url))
          return [...data, ...localList.filter((item) => !seen.has(item.image_url))].slice(0, limit)
        }
      } catch (e) {
        console.warn('Supabase getCommunityPhotos error:', e)
      }
    }
    return localList.slice(0, limit)
  },

  async uploadPhotoToCloudinary(dataUrl) {
    const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
    const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
    if (!cloudName || !uploadPreset || !dataUrl) {
      return { url: dataUrl, storage: 'local' }
    }

    try {
      const blobRes = await fetch(dataUrl)
      const blob = await blobRes.blob()
      const formData = new FormData()
      formData.append('file', blob)
      formData.append('upload_preset', uploadPreset)
      formData.append('folder', 'pixel-room-community')

      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: formData,
      })
      if (res.ok) {
        const json = await res.json()
        if (json?.secure_url) {
          return { url: json.secure_url, storage: 'cloudinary' }
        }
      }
    } catch (e) {
      console.warn('Cloudinary upload fallback to local:', e)
    }
    return { url: dataUrl, storage: 'local' }
  },

  async publishCommunityPhoto({ imageDataUrl, authorName, filterId = 'original', caption = '' }) {
    if (!imageDataUrl) return { ok: false, storage: 'local', entry: null }
    const uploadRes = await this.uploadPhotoToCloudinary(imageDataUrl)
    const entry = {
      visitor_id: getOrCreateVisitorId(),
      author_name: (authorName || getVisitorName()).trim().slice(0, 24) || 'Explorer',
      image_url: uploadRes.url,
      filter_id: filterId,
      caption: String(caption || '').trim().slice(0, 120),
      created_at: new Date().toISOString(),
    }

    if (uploadRes.storage === 'cloudinary' && isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('community_photos')
          .insert([entry])
          .select()
        if (!error && data && data[0]) {
          entry.id = data[0].id
        }
      } catch (e) {
        console.warn('Supabase publishCommunityPhoto error:', e)
      }
    }

    const current = getStored(STORAGE_KEYS.COMMUNITY_PHOTOS, [])
    const updated = [{ ...entry, id: entry.id || `photo_${Date.now()}` }, ...current].slice(0, 8)
    setStored(STORAGE_KEYS.COMMUNITY_PHOTOS, updated)
    eventBus.emit(APP_EVENTS.COMMUNITY_PHOTOS_UPDATED, updated[0])
    return { ok: true, storage: uploadRes.storage, entry: updated[0] }
  },

  async deleteCommunityPhoto(photoId, imageUrl = '') {
    const isCloudId =
      photoId !== undefined &&
      photoId !== null &&
      !String(photoId).startsWith('photo_') &&
      Number.isFinite(Number(photoId))

    if (isCloudId && isSupabaseConfigured() && supabase) {
      try {
        await supabase.from('community_photos').delete().eq('id', Number(photoId))
      } catch (e) {
        console.warn('Supabase deleteCommunityPhoto error:', e)
      }
    }

    const current = getStored(STORAGE_KEYS.COMMUNITY_PHOTOS, [])
    const next = current.filter(
      (item) => item.id !== photoId && (!imageUrl || item.image_url !== imageUrl)
    )
    setStored(STORAGE_KEYS.COMMUNITY_PHOTOS, next)
    eventBus.emit(APP_EVENTS.COMMUNITY_PHOTOS_UPDATED, { deletedId: photoId })
    return { ok: true }
  },

  // ==========================================
  // 9. DYNAMIC AI COMPANION MEMORY & PERSONA
  // ==========================================
  async getAIMemory() {
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('ai_companion_memory')
          .select('*')
          .eq('id', 'default')
          .maybeSingle()

        if (!error && data) {
          const normalized = sanitizeAIMemory(data)
          setStored(STORAGE_KEYS.AI_MEMORY, normalized)
          return { ...normalized, source: 'cloud' }
        }
      } catch (e) {
        console.warn('Supabase getAIMemory error:', e)
      }
    }

    const stored = getStored(STORAGE_KEYS.AI_MEMORY, null)
    const fallback = sanitizeAIMemory(stored || DEFAULT_AI_MEMORY)
    return { ...fallback, source: 'local' }
  },

  async saveAIMemory(memoryInput) {
    const nowIso = new Date().toISOString()
    const normalized = sanitizeAIMemory({ ...memoryInput, updatedAt: nowIso })
    setStored(STORAGE_KEYS.AI_MEMORY, normalized)

    if (isSupabaseConfigured() && supabase) {
      try {
        const payload = {
          id: 'default',
          persona_name: normalized.personaName,
          tone_style: normalized.toneStyle,
          owner_bio: normalized.ownerBio,
          memory_notes: normalized.memoryNotes,
          custom_rules: normalized.customRules,
          updated_at: nowIso,
        }
        const { data, error } = await supabase
          .from('ai_companion_memory')
          .upsert(payload, { onConflict: 'id' })
          .select()
          .maybeSingle()

        if (error) {
          return {
            memory: normalized,
            savedToCloud: false,
            error: error.message || 'Không thể lưu lên Supabase Cloud',
          }
        }

        const cloudNormalized = sanitizeAIMemory(data || payload)
        setStored(STORAGE_KEYS.AI_MEMORY, cloudNormalized)
        return {
          memory: cloudNormalized,
          savedToCloud: true,
          error: null,
        }
      } catch (e) {
        return {
          memory: normalized,
          savedToCloud: false,
          error: e?.message || 'Supabase saveAIMemory error',
        }
      }
    }

    return {
      memory: normalized,
      savedToCloud: false,
      error: null,
    }
  },
}

export default dataService
