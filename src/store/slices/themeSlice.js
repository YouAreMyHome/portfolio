import { emitSound, emitAnalytics } from '../../utils/eventBus'

export const ROOM_MOOD_SLOTS_KEY = 'pixel_room_mood_slots_v1'

const EMPTY_MOOD_SLOTS = [null, null, null]

function loadMoodSlots() {
  try {
    if (typeof localStorage === 'undefined') return [...EMPTY_MOOD_SLOTS]
    const raw = localStorage.getItem(ROOM_MOOD_SLOTS_KEY)
    if (!raw) return [...EMPTY_MOOD_SLOTS]
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [...EMPTY_MOOD_SLOTS]
    return [0, 1, 2].map((i) => (parsed[i] && typeof parsed[i] === 'object' ? parsed[i] : null))
  } catch {
    return [...EMPTY_MOOD_SLOTS]
  }
}

function persistMoodSlots(slots) {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(ROOM_MOOD_SLOTS_KEY, JSON.stringify(slots))
  } catch {
    // Ignore storage quota / private-browsing failures
  }
}

// Automatically detect initial ambient preset based on user local time
export const getInitialAmbientPreset = () => {
  try {
    const hour = new Date().getHours()
    if (hour >= 5 && hour < 16) return 'morning'
    if (hour >= 16 && hour < 19) return 'sunset'
    return 'night'
  } catch {
    return 'morning'
  }
}

const defaultAmbientPreset = getInitialAmbientPreset()

export const createThemeSlice = (set, get) => ({
  // Theme & Lighting Presets ('morning' | 'sunset' | 'rainy' | 'night')
  isNightMode: defaultAmbientPreset === 'night',
  lightingPreset: defaultAmbientPreset,
  retroPixelMode: false,
  graphicsMode: 'smooth', // 'smooth' (60+ FPS native) | 'high' (Bloom + SMAA + 1024 shadows)
  deskLampOn: defaultAmbientPreset === 'night',
  stringLightsOn: false,
  bedLampOn: defaultAmbientPreset === 'night' || defaultAmbientPreset === 'sunset',
  roomMoodSlots: loadMoodSlots(),

  // Scene transition
  transitionPhase: 'idle', // 'idle' | 'covering' | 'revealing'
  transitionTarget: 'night', // 'night' | 'day'

  // Auto Scenario Tour (24h Day-Night Cycle)
  isAutoScenarioRunning: false,

  toggleNightMode: () => {
    const { isNightMode, transitionPhase } = get()
    if (transitionPhase !== 'idle') return // debounce - wait until transition finishes

    emitSound(isNightMode ? 'dayMode' : 'nightMode')
    const nextMode = !isNightMode
    emitAnalytics('theme_toggle', { theme: nextMode ? 'night' : 'day' })

    // Phase 1 - covering: overlay fade-in
    set({ transitionPhase: 'covering', transitionTarget: nextMode ? 'night' : 'day' })

    setTimeout(() => {
      // Phase 2 - flip mode while overlay covers scene
      set({ isNightMode: nextMode })

      // Phase 3 - wait for Three.js render cycles
      let frames = 0
      const waitForRender = () => {
        frames++
        if (frames < 8) {
          requestAnimationFrame(waitForRender)
        } else {
          set({ transitionPhase: 'revealing' })
          setTimeout(() => set({ transitionPhase: 'idle' }), 360)
        }
      }
      requestAnimationFrame(waitForRender)
    }, 280)
  },

  setLightingPreset: (preset) => {
    emitSound('click')
    const isNight = preset === 'night'
    set({
      lightingPreset: preset,
      isNightMode: isNight,
    })
    get().recordPresetVisited?.(preset)
    get().checkStoryTriggers?.({ preset })
  },

  toggleRetroPixelMode: () => {
    emitSound('click')
    set((state) => ({ retroPixelMode: !state.retroPixelMode }))
  },

  toggleGraphicsMode: () => {
    emitSound('click')
    set((state) => ({
      graphicsMode: state.graphicsMode === 'high' ? 'smooth' : 'high',
    }))
  },

  toggleDeskLamp: () => {
    emitSound('click')
    set((state) => ({ deskLampOn: !state.deskLampOn }))
    get().checkStoryTriggers?.({ deskLampToggled: true })
  },

  toggleStringLights: () => {
    emitSound('click')
    set((state) => ({ stringLightsOn: !state.stringLightsOn }))
    get().checkStoryTriggers?.({ stringLightsToggled: true })
  },

  toggleBedLamp: () => {
    emitSound('click')
    set((state) => ({ bedLampOn: !state.bedLampOn }))
  },

  saveRoomMoodSlot: (slotIndex) => {
    if (slotIndex < 0 || slotIndex > 2) return null
    const st = get()
    const snapshot = {
      lightingPreset: st.lightingPreset || 'morning',
      isNightMode: Boolean(st.isNightMode),
      deskLampOn: Boolean(st.deskLampOn),
      stringLightsOn: Boolean(st.stringLightsOn),
      bedLampOn: Boolean(st.bedLampOn),
      wallTheme: st.wallTheme || 'cream',
      rugTheme: st.rugTheme || 'terracotta',
      deskLedTheme: st.deskLedTheme || 'indigo',
      catTheme: st.catTheme || 'tuxedo',
      seasonTheme: st.seasonTheme || 'auto',
      avatarFlannel: st.avatarFlannel || 'navy',
      savedAt: Date.now(),
    }
    const nextSlots = [...(st.roomMoodSlots || EMPTY_MOOD_SLOTS)]
    nextSlots[slotIndex] = snapshot
    persistMoodSlots(nextSlots)
    emitSound('click')
    set({ roomMoodSlots: nextSlots })
    return snapshot
  },

  applyRoomMoodSlot: (slotIndex) => {
    if (slotIndex < 0 || slotIndex > 2) return false
    const st = get()
    const preset = st.roomMoodSlots?.[slotIndex]
    if (!preset) return false

    emitSound('panelOpen')
    set({
      lightingPreset: preset.lightingPreset || 'morning',
      isNightMode: Boolean(preset.isNightMode),
      deskLampOn: Boolean(preset.deskLampOn),
      stringLightsOn: Boolean(preset.stringLightsOn),
      bedLampOn: Boolean(preset.bedLampOn),
    })

    st.setWallTheme?.(preset.wallTheme || 'cream')
    st.setRugTheme?.(preset.rugTheme || 'terracotta')
    st.setDeskLedTheme?.(preset.deskLedTheme || 'indigo')
    st.setCatTheme?.(preset.catTheme || 'tuxedo')
    st.setSeasonTheme?.(preset.seasonTheme || 'auto')
    st.setAvatarFlannel?.(preset.avatarFlannel || 'navy')
    return true
  },

  clearRoomMoodSlot: (slotIndex) => {
    if (slotIndex < 0 || slotIndex > 2) return
    const nextSlots = [...(get().roomMoodSlots || EMPTY_MOOD_SLOTS)]
    nextSlots[slotIndex] = null
    persistMoodSlots(nextSlots)
    emitSound('click')
    set({ roomMoodSlots: nextSlots })
  },

  toggleAutoScenario: () => {
    emitSound('click')
    set((state) => ({ isAutoScenarioRunning: !state.isAutoScenarioRunning }))
  },

  setAutoScenarioRunning: (running) => set({ isAutoScenarioRunning: running }),
})

