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
  activeSpace: 'room', // 'room' | 'balcony'
  directorMode: false,
  directorAspect: '16:9', // '16:9' | '9:16'
  directorSpeed: 1, // 0.5 | 1 | 1.8

  setActiveProjectIndex: (index) => set({ activeProjectIndex: index }),
  setShowPortfolioOS: (show) => {
    if (show) {
      set({
        showPortfolioOS: true,
        activeSpace: 'room',
        activePanel: null,
        isZoomed: false,
        isMonitorFocused: false,
        showQuickCV: false,
        showCommandPalette: false,
        showJournal: false,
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
        activeSpace: 'room',
        activePanel: null,
        isZoomed: false,
        isMonitorFocused: false,
        showQuickCV: false,
        showCommandPalette: false,
        showJournal: false,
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
        activeSpace: 'room',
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

  setActiveSpace: (space, { silent = false } = {}) => {
    const targetSpace = space === 'balcony' ? 'balcony' : 'room'
    if (!silent) emitSound('panelOpen')
    emitAnalytics('space_switch', { space: targetSpace })
    set({
      activeSpace: targetSpace,
      hoveredObject: null,
      activePanel: null,
      isZoomed: false,
      isMonitorFocused: false,
      showCustomizer: false,
      showAICompanion: false,
      showSocialPanel: false,
      showClockTime: false,
      activeDialogue: null,
      tourActive: false,
      catLaserMode: false,
      nearestLandmarkId: null,
    })
  },

  toggleBalconyView: () => {
    const next = get().activeSpace === 'balcony' ? 'room' : 'balcony'
    get().setActiveSpace(next)
  },

  transitionToSpace: (space) => {
    const targetSpace = space === 'balcony' ? 'balcony' : 'room'
    const { activeSpace, transitionPhase } = get()
    if (activeSpace === targetSpace || transitionPhase !== 'idle') return

    emitSound('doorSlide')

    if (typeof window === 'undefined' || typeof requestAnimationFrame === 'undefined') {
      get().setActiveSpace(targetSpace, { silent: true })
      return
    }

    set({
      transitionPhase: 'covering',
      transitionTarget: targetSpace === 'balcony' ? 'to-balcony' : 'to-room',
      hoveredObject: null,
    })

    setTimeout(() => {
      get().setActiveSpace(targetSpace, { silent: true })

      let frames = 0
      const waitForRender = () => {
        frames++
        if (frames < 6) {
          requestAnimationFrame(waitForRender)
        } else {
          set({ transitionPhase: 'revealing' })
          setTimeout(() => set({ transitionPhase: 'idle' }), 360)
        }
      }
      requestAnimationFrame(waitForRender)
    }, 260)
  },

  toggleBalconyWithTransition: () => {
    const next = get().activeSpace === 'balcony' ? 'room' : 'balcony'
    get().transitionToSpace(next)
  },

  toggleDirectorMode: () => {
    const next = !get().directorMode
    emitSound('click')
    if (next) {
      emitAnalytics('director_mode_enter')
      set({
        directorMode: true,
        activePanel: null,
        isZoomed: false,
        isMonitorFocused: false,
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
    set({ directorMode: false })
  },

  exitDirectorMode: () => set({ directorMode: false }),

  setDirectorAspect: (aspect) => {
    emitSound('click')
    set({ directorAspect: aspect === '9:16' ? '9:16' : '16:9' })
  },

  setDirectorSpeed: (speed) => {
    emitSound('click')
    set({ directorSpeed: Number(speed) || 1 })
  },
})

