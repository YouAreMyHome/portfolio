/**
 * explorationData - Central static configuration for The Dev's Pixel Room Exploration Game
 *
 * Defines:
 * - 16 ROOM_LANDMARKS (exact coordinates matching 3D furniture in src/components/Room)
 * - 8 GUIDED_TOUR_STOPS (choreographed room tour sequence)
 * - 8 HIDDEN_COLLECTIBLES (scavenger hunt items across room & weather moods)
 * - 6 ROOM_QUESTS
 * - 10 ACHIEVEMENTS
 * - 4 EXPLORER_RANKS
 */

export const ROOM_LANDMARKS = [
  {
    id: 'pc',
    icon: 'Monitor',
    emoji: '💻',
    pos: [-2.5, 0.9, -2.2],
    standPos: [-1.4, -1.6],
    lookAt: [-2.5, -2.2],
    interactRadius: 1.65,
    category: 'workspace',
    actionType: 'panel',
    panelId: 'projects',
    inspectCam: { position: [7.55, 10.45, 7.85], target: [-2.45, 0.95, -2.15], zoom: 220 },
  },
  {
    id: 'chair',
    icon: 'Armchair',
    emoji: '🪑',
    pos: [-1.8, 0.6, -1.2],
    standPos: [-1.0, -0.8],
    lookAt: [-1.8, -1.2],
    interactRadius: 1.3,
    category: 'workspace',
    actionType: 'panel',
    panelId: 'about',
    inspectCam: { position: [3.5, 3.2, 3.5], target: [-1.4, 0.8, -1.2], zoom: 125 },
  },
  {
    id: 'desklamp',
    icon: 'LampDesk',
    emoji: '💡',
    pos: [-2.45, 1.1, -2.4],
    standPos: [-1.5, -1.8],
    lookAt: [-2.45, -2.4],
    interactRadius: 1.6,
    category: 'workspace',
    actionType: 'custom',
    customAction: 'toggleDeskLamp',
    inspectCam: { position: [5.5, 6.2, 5.5], target: [-2.45, 1.0, -2.4], zoom: 175 },
  },
  {
    id: 'planboard',
    icon: 'Kanban',
    emoji: '📋',
    pos: [-3.85, 1.6, -0.3],
    standPos: [-2.9, -0.3],
    lookAt: [-3.85, -0.3],
    interactRadius: 1.45,
    category: 'workspace',
    actionType: 'custom',
    customAction: 'toggleKanbanBoard',
    inspectCam: { position: [6.0, 5.5, 4.5], target: [-3.4, 1.45, -0.3], zoom: 160 },
  },
  {
    id: 'bed',
    icon: 'BedDouble',
    emoji: '🛏️',
    pos: [-2.6, 0.6, 1.5],
    standPos: [-1.4, 1.5],
    lookAt: [-2.6, 1.5],
    interactRadius: 1.65,
    category: 'cozy',
    actionType: 'panel',
    panelId: 'contact',
    inspectCam: { position: [2.5, 3.5, 4.2], target: [-2.2, 0.6, 1.8], zoom: 125 },
  },
  {
    id: 'cat',
    icon: 'Cat',
    emoji: '🐱',
    pos: [0.3, 0.3, 0.5],
    standPos: [0.85, 0.6],
    lookAt: [0.3, 0.5],
    interactRadius: 1.25,
    category: 'cozy',
    actionType: 'custom',
    customAction: 'clickCat',
    inspectCam: { position: [4.8, 4.8, 5.2], target: [0.3, 0.25, 0.5], zoom: 190 },
  },
  {
    id: 'window',
    icon: 'Sun',
    emoji: '🪟',
    pos: [-2.0, 1.7, -3.85],
    standPos: [-1.5, -2.8],
    lookAt: [-2.0, -3.85],
    interactRadius: 1.65,
    category: 'cozy',
    actionType: 'custom',
    customAction: 'cycleLighting',
    inspectCam: { position: [4.5, 5.8, 5.5], target: [-2.0, 1.7, -3.5], zoom: 155 },
  },
  {
    id: 'recordplayer',
    icon: 'Disc3',
    emoji: '🎵',
    pos: [-0.3, 0.6, -3.5],
    standPos: [-0.3, -2.6],
    lookAt: [-0.3, -3.5],
    interactRadius: 1.4,
    category: 'cozy',
    actionType: 'custom',
    customAction: 'toggleRecordPlayer',
    inspectCam: { position: [4.2, 4.5, 4.8], target: [-0.3, 0.6, -3.4], zoom: 175 },
  },
  {
    id: 'tv',
    icon: 'Tv',
    emoji: '🕹️',
    pos: [1.0, 1.0, -3.5],
    standPos: [1.0, -2.4],
    lookAt: [1.0, -3.5],
    interactRadius: 1.65,
    category: 'tech',
    actionType: 'panel',
    panelId: 'playground',
    inspectCam: { position: [4.5, 4.4, 5.2], target: [1.0, 0.95, -3.4], zoom: 170 },
  },
  {
    id: 'clock',
    icon: 'Clock',
    emoji: '🕰️',
    pos: [0.0, 2.2, -3.85],
    standPos: [0.0, -2.8],
    lookAt: [0.0, -3.85],
    interactRadius: 1.5,
    category: 'tech',
    actionType: 'custom',
    customAction: 'toggleClockTime',
    inspectCam: { position: [4.5, 6.2, 5.0], target: [0.0, 2.1, -3.6], zoom: 165 },
  },
  {
    id: 'cabinet',
    icon: 'Archive',
    emoji: '🗄️',
    pos: [3.2, 0.8, -3.2],
    standPos: [2.5, -2.3],
    lookAt: [3.2, -3.2],
    interactRadius: 1.5,
    category: 'cozy',
    actionType: 'custom',
    customAction: 'toggleCabinetDrawer',
    inspectCam: { position: [7.2, 5.8, 4.8], target: [3.1, 0.75, -3.1], zoom: 160 },
  },
  {
    id: 'books',
    icon: 'BookOpen',
    emoji: '📚',
    pos: [2.8, 2.0, -3.85],
    standPos: [2.5, -2.7],
    lookAt: [2.8, -3.85],
    interactRadius: 1.6,
    category: 'art',
    actionType: 'panel',
    panelId: 'blog',
    inspectCam: { position: [6.8, 6.2, 4.6], target: [2.8, 1.9, -3.6], zoom: 170 },
  },
  {
    id: 'guestbook',
    icon: 'StickyNote',
    emoji: '📝',
    pos: [-3.85, 1.35, 1.05],
    standPos: [-2.9, 1.05],
    lookAt: [-3.85, 1.05],
    interactRadius: 1.5,
    category: 'art',
    actionType: 'custom',
    customAction: 'openGuestbook',
    inspectCam: { position: [4.2, 4.8, 5.6], target: [-3.5, 1.35, 1.05], zoom: 165 },
  },
  {
    id: 'polaroid',
    icon: 'Camera',
    emoji: '📸',
    pos: [-3.85, 2.0, -2.1],
    standPos: [-2.9, -1.8],
    lookAt: [-3.85, -2.1],
    interactRadius: 1.6,
    category: 'art',
    actionType: 'custom',
    customAction: 'openPolaroid',
    inspectCam: { position: [4.8, 5.8, 4.2], target: [-3.5, 1.9, -2.0], zoom: 165 },
  },
  {
    id: 'lightswitch',
    icon: 'Sparkles',
    emoji: '✨',
    pos: [-3.85, 1.2, 2.6],
    standPos: [-2.9, 2.6],
    lookAt: [-3.85, 2.6],
    interactRadius: 1.5,
    category: 'cozy',
    actionType: 'custom',
    customAction: 'toggleStringLights',
    inspectCam: { position: [4.0, 4.5, 6.5], target: [-3.6, 1.1, 2.5], zoom: 165 },
  },
  {
    id: 'plants',
    icon: 'Leaf',
    emoji: '🪴',
    pos: [2.25, 0.6, -3.38],
    standPos: [2.1, -2.5],
    lookAt: [2.25, -3.38],
    interactRadius: 1.4,
    category: 'art',
    actionType: 'custom',
    customAction: 'waterPlant',
    inspectCam: { position: [6.2, 5.2, 4.8], target: [2.25, 0.55, -3.2], zoom: 165 },
  },
]

export const LANDMARK_MAP = Object.fromEntries(ROOM_LANDMARKS.map((l) => [l.id, l]))

export const GUIDED_TOUR_STOPS = [
  'pc',
  'cat',
  'bed',
  'window',
  'recordplayer',
  'tv',
  'books',
  'polaroid',
].map((id, index) => {
  const landmark = LANDMARK_MAP[id]
  return {
    index,
    landmarkId: id,
    standPos: landmark.standPos,
    lookAt: landmark.lookAt,
    camera: landmark.inspectCam,
  }
})

// Recruiter 60-Second Express Tour (4 essential stops -> Quick-CV 2D)
export const EXPRESS_TOUR_STOPS = ['pc', 'books', 'chair', 'bed'].map((id, index) => {
  const landmark = LANDMARK_MAP[id]
  return {
    index,
    landmarkId: id,
    standPos: landmark.standPos,
    lookAt: landmark.lookAt,
    camera: landmark.inspectCam,
  }
})

export const HIDDEN_COLLECTIBLES = [
  { id: 'floppy', pos: [2.8, 0.35, -1.8], color: '#fbbf24', condition: 'always', shape: 'floppy' },
  { id: 'cartridge', pos: [1.85, 0.35, -2.9], color: '#4ade80', condition: 'always', shape: 'cartridge' },
  { id: 'coffee_bean', pos: [-1.15, 0.35, -2.65], color: '#f59e0b', condition: 'always', shape: 'bean' },
  { id: 'vinyl_gold', pos: [-0.85, 0.35, -3.1], color: '#a855f7', condition: 'always', shape: 'disc' },
  { id: 'rubber_duck', pos: [-1.2, 0.35, 2.9], color: '#fde047', condition: 'always', shape: 'duck' },
  { id: 'pixel_star', pos: [2.9, 0.4, 2.6], color: '#38bdf8', condition: 'night', shape: 'star' },
  { id: 'origami', pos: [0.5, 0.35, 2.8], color: '#60a5fa', condition: 'rainy', shape: 'origami' },
  { id: 'secret_key', pos: [3.1, 0.35, 0.2], color: '#f43f5e', condition: 'always', shape: 'key' },
]

export const COLLECTIBLE_MAP = Object.fromEntries(HIDDEN_COLLECTIBLES.map((c) => [c.id, c]))

export const ROOM_QUESTS = [
  {
    id: 'morning_ritual',
    xp: 150,
    requiredLandmarks: ['pc', 'chair', 'planboard'],
    type: 'landmarks',
  },
  {
    id: 'feline_friend',
    xp: 150,
    targetCount: 5,
    type: 'cat_pet',
  },
  {
    id: 'arcade_champ',
    xp: 200,
    type: 'tv_arcade',
  },
  {
    id: 'time_traveler',
    xp: 200,
    requiredPresets: ['morning', 'sunset', 'rainy', 'night'],
    type: 'presets',
  },
  {
    id: 'memory_keeper',
    xp: 150,
    requiredLandmarks: ['polaroid', 'books', 'guestbook'],
    type: 'landmarks',
  },
  {
    id: 'relic_hunter',
    xp: 300,
    targetCount: HIDDEN_COLLECTIBLES.length,
    type: 'collectibles',
  },
]

export const ACHIEVEMENTS = [
  { id: 'first_step', icon: '👣', xp: 50 },
  { id: 'curious_mind', icon: '🧭', xp: 100 },
  { id: 'room_cartographer', icon: '🗺️', xp: 250 },
  { id: 'cat_whisperer', icon: '🐾', xp: 100 },
  { id: 'retro_gamer', icon: '🕹️', xp: 120 },
  { id: 'weather_mage', icon: '🌦️', xp: 120 },
  { id: 'relic_seeker', icon: '💎', xp: 100 },
  { id: 'master_collector', icon: '👑', xp: 250 },
  { id: 'tour_graduate', icon: '🎓', xp: 120 },
  { id: 'pixel_legend', icon: '🏆', xp: 300 },
  { id: 'code_breaker', icon: '🔐', xp: 200 },
  { id: 'trophy_collector', icon: '🏅', xp: 180 },
  { id: 'coop_spark', icon: '🤝', xp: 150 },
  { id: 'midnight_architect', icon: '⚡', xp: 250 },
]

export const SECRET_CIPHER_CODE = 'NOVA42'

export const ARCADE_TROPHIES = [
  { id: 'snake', emoji: '🐍', color: '#4ade80', threshold: 30, label: '30+' },
  { id: 'pong', emoji: '🏓', color: '#22d3ee', threshold: 1, label: '1W+' },
  { id: 'dino', emoji: '🦖', color: '#f97316', threshold: 100, label: '100+' },
  { id: 'tetris', emoji: '🧩', color: '#a855f7', threshold: 100, label: '100+' },
  { id: 'breakout', emoji: '🧱', color: '#f472b6', threshold: 120, label: '120+' },
  { id: 'invaders', emoji: '👾', color: '#38bdf8', threshold: 150, label: '150+' },
]

export const EXPLORER_RANKS = [
  { id: 'visitor', minXp: 0, badge: '🌱' },
  { id: 'curious', minXp: 250, badge: '🧭' },
  { id: 'explorer', minXp: 600, badge: '⚡' },
  { id: 'master', minXp: 1100, badge: '👑' },
]

export function getExplorerRank(xp) {
  let rank = EXPLORER_RANKS[0]
  for (const r of EXPLORER_RANKS) {
    if (xp >= r.minXp) rank = r
  }
  return rank
}

export function getNextExplorerRank(xp) {
  for (const r of EXPLORER_RANKS) {
    if (xp < r.minXp) return r
  }
  return null
}

/**
 * STORY_CHAPTERS - "4 Mảnh Ánh Sáng" / "The Four Sparks"
 * Environmental cause-and-effect storyline with visual formulas (zero wall-of-text).
 */
export const STORY_CHAPTERS = [
  {
    id: 'dawn_spark',
    index: 0,
    emoji: '☀️',
    clueEmoji: '💡',
    color: '#fbbf24',
    mood: 'morning',
    formula: '☀️ + 💡',
    shardPos: [-1.9, 1.05, -1.9],
    guidePos: [-2.35, 1.35, -2.25],
    clueLandmark: 'desklamp',
  },
  {
    id: 'sunset_rhythm',
    index: 1,
    emoji: '🌇',
    clueEmoji: '🎵',
    color: '#fb923c',
    mood: 'sunset',
    formula: '🌇 + 🎵 / 🐱',
    shardPos: [0.3, 0.95, 0.45],
    guidePos: [0.3, 0.75, 0.5],
    clueLandmark: 'cat',
  },
  {
    id: 'rainy_focus',
    index: 2,
    emoji: '🌧️',
    clueEmoji: '🕹️',
    color: '#38bdf8',
    mood: 'rainy',
    formula: '🌧️ + 🕹️ / 📚',
    shardPos: [-1.55, 1.15, -3.1],
    guidePos: [1.0, 1.35, -3.2],
    clueLandmark: 'tv',
  },
  {
    id: 'midnight_dream',
    index: 3,
    emoji: '🌙',
    clueEmoji: '✨',
    color: '#a855f7',
    mood: 'night',
    formula: '🌙 + ✨',
    shardPos: [-3.15, 1.2, -1.4],
    guidePos: [-3.55, 1.4, 2.4],
    clueLandmark: 'lightswitch',
  },
]

export const STORY_CHAPTER_MAP = Object.fromEntries(STORY_CHAPTERS.map((c) => [c.id, c]))
