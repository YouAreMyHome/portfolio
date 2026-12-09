import { emitSound, emitAnalytics } from '../../utils/eventBus'

export const createUISlice = (set, get) => ({
  activePanel: null, // 'projects', 'skills', 'playground', 'contact', 'about', 'blog'
  isLoading: false,
  showWelcome: false,
  hasEnteredRoom: false,
  cameraZoom: 80,
  isZoomed: false,
  hoveredObject: null,
  showClockTime: false,
  activeProjectIndex: 0,
  showPortfolioOS: false,
  isMonitorFocused: false,

  setActiveProjectIndex: (index) => set({ activeProjectIndex: index }),
  setShowPortfolioOS: (show) => {
    if (show) {
      set({
        showPortfolioOS: true,
        showCustomizer: false,
        showAICompanion: false,
        showSocialPanel: false,
        showClockTime: false,
        activeDialogue: null,
      })
    } else {
      set({ showPortfolioOS: false })
    }
  },
  togglePortfolioOS: () => {
    const next = !get().showPortfolioOS
    if (next) {
      set({
        showPortfolioOS: true,
        showCustomizer: false,
        showAICompanion: false,
        showSocialPanel: false,
        showClockTime: false,
        activeDialogue: null,
      })
    } else {
      set({ showPortfolioOS: false })
    }
  },
  toggleMonitorFocus: () => set((state) => ({ isMonitorFocused: !state.isMonitorFocused })),
  setMonitorFocused: (val) => set({ isMonitorFocused: val }),

  setActivePanel: (panel) => {
    if (panel) {
      emitSound('panelOpen')
      emitAnalytics('panel_open', { panel })
      set({
        activePanel: panel,
        isZoomed: true,
        showCustomizer: false,
        showAICompanion: false,
        showSocialPanel: false,
        showQuickCV: false,
        showCommandPalette: false,
        showJournal: false,
        showClockTime: false,
        activeDialogue: null,
      })
      return
    }
    set({
      activePanel: null,
      isZoomed: false,
    })
  },

  closePanel: () => {
    emitSound('panelClose')
    set({
      activePanel: null,
      isZoomed: false,
      isMonitorFocused: false,
    })
  },

  setShowWelcome: (show) => set({ showWelcome: show }),

  enterRoom: () => {
    emitSound('panelOpen')
    set({ hasEnteredRoom: true })
  },

  completeWelcomeExit: () => set({ showWelcome: false }),

  setLoading: (loading) => set({ isLoading: loading }),

  setCameraTarget: (target) => set({ cameraTarget: target }),
  setCameraZoom: (zoom) => set({ cameraZoom: zoom }),

  setHoveredObject: (obj) => set({ hoveredObject: obj }),

  toggleClockTime: () => {
    const { showClockTime } = get()
    emitSound('click')
    set({ showClockTime: !showClockTime })
    if (!showClockTime) {
      setTimeout(() => set({ showClockTime: false }), 3000)
    }
  },
})

