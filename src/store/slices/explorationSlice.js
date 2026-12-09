import {
  ROOM_LANDMARKS,
  LANDMARK_MAP,
  GUIDED_TOUR_STOPS,
  EXPRESS_TOUR_STOPS,
  HIDDEN_COLLECTIBLES,
  COLLECTIBLE_MAP,
  ROOM_QUESTS,
  ACHIEVEMENTS,
  ARCADE_TROPHIES,
  STORY_CHAPTERS,
  STORY_CHAPTER_MAP,
} from '../../data/explorationData'
import { emitSound, emitAnalytics, emitVfxBurst, emitGameWalkTo } from '../../utils/eventBus'

let toastCounter = 0

function makeToast(type, titleKey, subtitleKey, xp = 0, meta = {}) {
  toastCounter += 1
  return {
    id: `toast_${Date.now()}_${toastCounter}`,
    type,
    titleKey,
    subtitleKey,
    xp,
    meta,
  }
}

export const createExplorationSlice = (set, get) => {
  const evaluateProgress = () => {
    const state = get()
    const {
      discoveredIds,
      collectedIds,
      visitedPresets,
      catPetTotal,
      tvGamesPlayed,
      completedQuestIds,
      unlockedAchievements,
      xp,
      crownUnlocked,
    } = state

    const newCompletedQuests = []
    let bonusXp = 0

    for (const quest of ROOM_QUESTS) {
      if (completedQuestIds.includes(quest.id)) continue
      let done = false
      if (quest.type === 'landmarks') {
        done = quest.requiredLandmarks.every((id) => discoveredIds.includes(id))
      } else if (quest.type === 'cat_pet') {
        done = catPetTotal >= quest.targetCount
      } else if (quest.type === 'tv_arcade') {
        done = discoveredIds.includes('tv') && tvGamesPlayed >= 1
      } else if (quest.type === 'presets') {
        done = quest.requiredPresets.every((p) => visitedPresets.includes(p))
      } else if (quest.type === 'collectibles') {
        done = collectedIds.length >= quest.targetCount
      }

      if (done) {
        newCompletedQuests.push(quest.id)
        bonusXp += quest.xp
      }
    }

    const mergedQuests = newCompletedQuests.length > 0
      ? [...completedQuestIds, ...newCompletedQuests]
      : completedQuestIds

    const newAchievements = []
    const checkAch = (id, cond) => {
      if (cond && !unlockedAchievements.includes(id) && !newAchievements.includes(id)) {
        const ach = ACHIEVEMENTS.find((a) => a.id === id)
        newAchievements.push(id)
        if (ach) bonusXp += ach.xp
      }
    }

    checkAch('first_step', discoveredIds.length >= 1)
    checkAch('curious_mind', discoveredIds.length >= 6)
    checkAch('room_cartographer', discoveredIds.length >= ROOM_LANDMARKS.length)
    checkAch('cat_whisperer', catPetTotal >= 5)
    checkAch('retro_gamer', tvGamesPlayed >= 1)
    checkAch('weather_mage', ['morning', 'sunset', 'rainy', 'night'].every((p) => visitedPresets.includes(p)))
    checkAch('relic_seeker', collectedIds.length >= 1)
    checkAch('master_collector', collectedIds.length >= HIDDEN_COLLECTIBLES.length)
    checkAch('tour_graduate', state.tourCompleted === true)
    checkAch('code_breaker', state.holoBlueprintUnlocked === true)
    checkAch('trophy_collector', state.unlockedTrophies.length >= 1)
    checkAch('coop_spark', state.coopSparksCount >= 1)
    checkAch('midnight_architect', state.goldenRigUnlocked === true)
    checkAch(
      'pixel_legend',
      discoveredIds.length >= ROOM_LANDMARKS.length &&
        collectedIds.length >= HIDDEN_COLLECTIBLES.length &&
        mergedQuests.length >= ROOM_QUESTS.length
    )

    const mergedAchievements = newAchievements.length > 0
      ? [...unlockedAchievements, ...newAchievements]
      : unlockedAchievements

    const shouldUnlockCrown =
      crownUnlocked ||
      mergedQuests.length >= ROOM_QUESTS.length ||
      (discoveredIds.length >= 12 && collectedIds.length >= 6)

    if (newCompletedQuests.length > 0 || newAchievements.length > 0 || shouldUnlockCrown !== crownUnlocked) {
      const toasts = [...state.toastQueue]
      newCompletedQuests.forEach((qid) => {
        const q = ROOM_QUESTS.find((item) => item.id === qid)
        toasts.push(makeToast('quest', `game.quests.${qid}.title`, 'game.toast.quest_done', q?.xp || 0))
      })
      newAchievements.forEach((aid) => {
        const a = ACHIEVEMENTS.find((item) => item.id === aid)
        toasts.push(makeToast('achievement', `game.achievements.${aid}.title`, 'game.toast.achievement_unlocked', a?.xp || 0, { icon: a?.icon }))
      })

      if (newCompletedQuests.length > 0) {
        emitSound('questComplete')
      } else if (newAchievements.length > 0) {
        emitSound('success')
      }

      set({
        completedQuestIds: mergedQuests,
        unlockedAchievements: mergedAchievements,
        xp: xp + bonusXp,
        crownUnlocked: shouldUnlockCrown,
        crownEquipped: !crownUnlocked && shouldUnlockCrown ? true : state.crownEquipped,
        toastQueue: toasts.slice(-4),
      })
    }
  }

  return {
    // Core Game Mode & Camera Mode
    gameMode: 'explore', // 'explore' | 'tour' | 'diorama'
    cameraMode: 'follow', // 'follow' | 'overview'

    // Persistent Exploration Progress
    discoveredIds: [],
    collectedIds: [],
    visitedPresets: [],
    catPetTotal: 0,
    tvGamesPlayed: 0,
    unlockedAchievements: [],
    completedQuestIds: [],
    tourCompleted: false,
    xp: 0,
    crownUnlocked: false,
    crownEquipped: false,

    // 4-Chapter Environmental Story ("The Four Sparks")
    awakenedShards: [],
    collectedShards: [],
    roomAwakened: false,
    auroraUnlocked: false,
    storyWhisper: null,

    // Runtime Tour, Dialogue, Journal & HUD state
    tourActive: false,
    tourIndex: 0,
    tourVariant: 'full', // 'full' | 'express'
    activeDialogue: null,
    showJournal: false,
    journalTab: 'codex',
    showMinimap: true,
    nearestLandmarkId: null,
    toastQueue: [],
    ambientAudioOn: false,

    // v2.1 Tactile World, Poses & Customizer state
    explorePose: 'none', // 'none' | 'sit_chair' | 'sit_bed' | 'pet_cat'
    showCustomizer: false,
    cabinetDrawerOpen: [false, false, false],
    cabinetKeepsakeFound: false,
    plantWatered: false,
    avatarFlannel: 'navy', // 'navy' | 'sage' | 'terracotta' | 'charcoal' | 'lavender'
    avatarAccessory: 'none', // 'none' | 'glasses' | 'headphones' | 'beanie' | 'crown'
    rugTheme: 'terracotta', // 'terracotta' | 'matcha' | 'indigo'

    // v2.2 Cross-Space Cipher & Arcade Trophies
    holoBlueprintUnlocked: false,
    holoBlueprintOn: false,
    unlockedTrophies: [],

    // v3.0 Social Room, Cloud Sync & Speedrun Challenge
    cloudStatus: 'local', // 'local' | 'connecting' | 'live'
    onlineCount: 1,
    roomStats: { totalVisits: 1, totalCatPets: 0, totalCipherSolves: 0 },
    speedrunActive: false,
    speedrunStartTime: 0,
    lastSpeedrunMs: null,
    bestSpeedrunMs: null,
    coopSparksCount: 0,
    radioSyncEnabled: false,

    // v3.3 Creative Room Studio & Shareable Visit Room
    wallTheme: 'cream', // 'cream' | 'sage' | 'midnight' | 'sakura'
    deskLedTheme: 'indigo', // 'indigo' | 'cyan' | 'amber' | 'rose' | 'emerald'
    catTheme: 'tuxedo', // 'tuxedo' | 'ginger' | 'calico' | 'snow'
    visitingRoom: null,
    _ownRoomSnapshot: null,

    // v3.4 Story Act II ("The Midnight Build")
    goldenRigUnlocked: false,
    goldenRigOn: false,

    // v4.0 Dynamic Seasons, Cat Laser & AI Companion
    seasonTheme: 'auto', // 'auto' | 'spring' | 'summer' | 'autumn' | 'winter' | 'festival'
    catLaserMode: false,
    showAICompanion: false,
    showSocialPanel: false,

    // v4.3 Recruiter Quick-CV & Command Palette
    showQuickCV: false,
    showCommandPalette: false,

    setGameMode: (mode) => {
      emitSound('click')
      emitAnalytics('game_mode_change', { mode })
      if (mode === 'tour') {
        get().startGuidedTour()
        return
      }
      set({
        gameMode: mode,
        tourActive: false,
        activeDialogue: null,
        explorePose: 'none',
      })
    },

    setCameraMode: (cameraMode) => {
      emitSound('click')
      set({ cameraMode })
    },

    toggleCameraMode: () => {
      const next = get().cameraMode === 'follow' ? 'overview' : 'follow'
      emitSound('click')
      set({ cameraMode: next })
    },

    setNearestLandmarkId: (nearestLandmarkId) => {
      if (get().nearestLandmarkId !== nearestLandmarkId) {
        set({ nearestLandmarkId })
      }
    },

    discoverLandmark: (id) => {
      if (!LANDMARK_MAP[id]) return
      const state = get()
      if (!state.discoveredIds.includes(id)) {
        const landmark = LANDMARK_MAP[id]
        const nextDiscovered = [...state.discoveredIds, id]
        const nextToasts = [
          ...state.toastQueue,
          makeToast('discover', `game.landmarks.${id}.title`, 'game.toast.discovered', 40, { emoji: landmark.emoji }),
        ].slice(-4)

        emitSound('discover')
        emitAnalytics('landmark_discovered', { id })
        emitVfxBurst({ position: landmark.pos, color: '#38bdf8', type: 'discover', count: 16 })

        set({
          discoveredIds: nextDiscovered,
          xp: state.xp + 40,
          toastQueue: nextToasts,
        })
        evaluateProgress()
      }
      get().checkStoryTriggers({ landmarkId: id })
    },

    collectItem: (id) => {
      const item = COLLECTIBLE_MAP[id]
      if (!item) return
      const state = get()
      if (state.collectedIds.includes(id)) return

      const nextCollected = [...state.collectedIds, id]
      const nextToasts = [
        ...state.toastQueue,
        makeToast('collect', `game.collectibles.${id}.title`, 'game.toast.collected', 60, { color: item.color }),
      ].slice(-4)

      emitSound('collect')
      emitAnalytics('collectible_found', { id })
      emitVfxBurst({ position: item.pos, color: item.color, type: 'collect', count: 20 })

      let speedrunPatch = null
      if (state.speedrunActive && nextCollected.length >= HIDDEN_COLLECTIBLES.length) {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
        const durationMs = Math.max(1000, Math.round(now - (state.speedrunStartTime || now)))
        const nextBest = state.bestSpeedrunMs ? Math.min(state.bestSpeedrunMs, durationMs) : durationMs
        emitSound('awakeningFinale')
        nextToasts.push(
          makeToast('quest', 'game.speedrun.finished_title', 'game.speedrun.finished_sub', 150, { emoji: '⏱️' })
        )
        speedrunPatch = {
          speedrunActive: false,
          speedrunStartTime: 0,
          lastSpeedrunMs: durationMs,
          bestSpeedrunMs: nextBest,
        }
        import('../../services/dataService')
          .then(({ dataService, getOrCreateVisitorId, getVisitorName }) => {
            dataService.submitSpeedrun({
              visitorId: getOrCreateVisitorId(),
              playerName: getVisitorName(),
              durationMs,
              relicsCount: nextCollected.length,
              shardsCount: state.collectedShards.length,
            })
          })
          .catch(() => {})
      }

      set({
        collectedIds: nextCollected,
        xp: state.xp + 60 + (speedrunPatch ? 150 : 0),
        toastQueue: nextToasts.slice(-4),
        ...(speedrunPatch || {}),
      })
      evaluateProgress()
    },

    recordPresetVisited: (preset) => {
      if (!preset) return
      const state = get()
      if (state.visitedPresets.includes(preset)) return
      set({ visitedPresets: [...state.visitedPresets, preset] })
      evaluateProgress()
    },

    recordCatPet: () => {
      const state = get()
      const landmark = LANDMARK_MAP.cat
      emitVfxBurst({ position: [landmark.pos[0], landmark.pos[1] + 0.35, landmark.pos[2]], color: '#fb7185', type: 'heart', count: 8 })
      set({ catPetTotal: state.catPetTotal + 1 })
      if (!state.discoveredIds.includes('cat')) {
        get().discoverLandmark('cat')
      } else {
        evaluateProgress()
      }
      import('../../services/dataService')
        .then(({ dataService }) => dataService.incrementRoomStat('total_cat_pets'))
        .then((stats) => {
          if (stats) set({ roomStats: stats })
        })
        .catch(() => {})
    },

    recordTvGamePlayed: () => {
      const state = get()
      set({ tvGamesPlayed: state.tvGamesPlayed + 1 })
      if (!state.discoveredIds.includes('tv')) {
        get().discoverLandmark('tv')
      } else {
        evaluateProgress()
      }
      get().checkStoryTriggers({ landmarkId: 'tv' })
    },

    clearStoryWhisper: () => set({ storyWhisper: null }),

    awakenShard: (chapterId) => {
      const ch = STORY_CHAPTER_MAP[chapterId]
      if (!ch) return
      const state = get()
      if (state.awakenedShards.includes(chapterId) || state.collectedShards.includes(chapterId)) {
        return
      }
      emitSound('shardAwaken')
      emitVfxBurst({ position: ch.shardPos, color: ch.color, type: 'discover', count: 18 })
      set({
        awakenedShards: [...state.awakenedShards, chapterId],
        storyWhisper: {
          id: `whisper_awaken_${chapterId}_${Date.now()}`,
          emoji: ch.emoji,
          key: `game.story.chapters.${chapterId}.awaken_whisper`,
        },
      })
    },

    collectShard: (chapterId) => {
      const ch = STORY_CHAPTER_MAP[chapterId]
      if (!ch) return
      const state = get()
      if (state.collectedShards.includes(chapterId)) return

      const nextCollected = [...state.collectedShards, chapterId]
      const nextAwakened = state.awakenedShards.filter((id) => id !== chapterId)
      const isComplete = nextCollected.length >= STORY_CHAPTERS.length

      emitVfxBurst({ position: ch.shardPos, color: ch.color, type: 'collect', count: 24 })
      emitAnalytics('story_shard_collected', { chapterId, total: nextCollected.length })

      if (isComplete) {
        emitSound('awakeningFinale')
        set({
          collectedShards: nextCollected,
          awakenedShards: nextAwakened,
          roomAwakened: true,
          auroraUnlocked: true,
          crownUnlocked: true,
          crownEquipped: true,
          xp: state.xp + 120,
          storyWhisper: {
            id: `whisper_finale_${Date.now()}`,
            emoji: '✨',
            key: 'game.story.finale_whisper',
          },
          toastQueue: [
            ...state.toastQueue,
            makeToast('quest', 'game.story.finale_title', 'game.story.finale_subtitle', 120, { emoji: '✨' }),
          ].slice(-4),
        })
        get().setLightingPreset?.('aurora')
      } else {
        emitSound('shardCollect')
        set({
          collectedShards: nextCollected,
          awakenedShards: nextAwakened,
          xp: state.xp + 120,
          storyWhisper: {
            id: `whisper_collect_${chapterId}_${Date.now()}`,
            emoji: ch.emoji,
            key: `game.story.chapters.${chapterId}.collect_whisper`,
          },
          toastQueue: [
            ...state.toastQueue,
            makeToast('collect', `game.story.chapters.${chapterId}.title`, 'game.story.shard_absorbed', 120, { emoji: ch.emoji }),
          ].slice(-4),
        })
      }
      evaluateProgress()
    },

    checkStoryTriggers: (context = {}) => {
      const state = get()
      if (state.roomAwakened) return
      const mood = state.isNightMode ? 'night' : state.lightingPreset || 'morning'
      const lm = context.landmarkId

      // Chapter 1: Dawn Spark -> Morning + (Desk Lamp toggled or PC interacted)
      if (
        mood === 'morning' &&
        (context.deskLampToggled || state.deskLampOn || lm === 'pc' || lm === 'desklamp')
      ) {
        get().awakenShard('dawn_spark')
      }

      // Chapter 2: Sunset Rhythm -> Sunset + (Music playing or Cat petted)
      if (
        mood === 'sunset' &&
        (state.isRecordPlaying || state.showMusicPlayer || context.catPetted || lm === 'cat' || lm === 'recordplayer')
      ) {
        get().awakenShard('sunset_rhythm')
      }

      // Chapter 3: Rainy Focus -> Rainy + (TV or Books interacted)
      if (mood === 'rainy' && (lm === 'tv' || lm === 'books')) {
        get().awakenShard('rainy_focus')
      }

      // Chapter 4: Midnight Dream -> Night + String Lights ON
      if (mood === 'night' && state.stringLightsOn) {
        get().awakenShard('midnight_dream')
      }
    },

    openDialogue: (landmarkId) => {
      const landmark = LANDMARK_MAP[landmarkId]
      if (!landmark) return
      get().discoverLandmark(landmarkId)
      emitSound('click')
      set({
        activeDialogue: {
          landmarkId,
          emoji: landmark.emoji,
          category: landmark.category,
          actionType: landmark.actionType,
          panelId: landmark.panelId || null,
          customAction: landmark.customAction || null,
        },
      })
    },

    closeDialogue: () => {
      set({ activeDialogue: null })
    },

    startGuidedTour: (variant = 'full') => {
      const normalized = variant === 'express' ? 'express' : 'full'
      const stops = normalized === 'express' ? EXPRESS_TOUR_STOPS : GUIDED_TOUR_STOPS
      const firstStop = stops[0]
      emitSound('panelOpen')
      emitAnalytics('guided_tour_start', { variant: normalized })
      set({
        gameMode: 'tour',
        tourActive: true,
        tourIndex: 0,
        tourVariant: normalized,
        showJournal: false,
        showQuickCV: false,
        showCommandPalette: false,
        showCustomizer: false,
        showAICompanion: false,
        showSocialPanel: false,
      })
      if (firstStop) {
        get().discoverLandmark(firstStop.landmarkId)
        const lm = LANDMARK_MAP[firstStop.landmarkId]
        set({
          activeDialogue: {
            landmarkId: firstStop.landmarkId,
            emoji: lm.emoji,
            category: lm.category,
            actionType: lm.actionType,
            panelId: lm.panelId || null,
            customAction: lm.customAction || null,
            isTour: true,
          },
        })
        emitGameWalkTo({
          x: firstStop.standPos[0],
          z: firstStop.standPos[1],
          lookAt: firstStop.lookAt,
        })
      }
    },

    startExpressTour: () => {
      get().startGuidedTour('express')
    },

    nextTourStop: () => {
      const state = get()
      const stops = state.tourVariant === 'express' ? EXPRESS_TOUR_STOPS : GUIDED_TOUR_STOPS
      const nextIdx = state.tourIndex + 1
      if (nextIdx >= stops.length) {
        const wasExpress = state.tourVariant === 'express'
        set({ tourCompleted: true })
        evaluateProgress()
        get().stopGuidedTour()
        if (wasExpress) {
          get().openQuickCV()
        }
        return
      }
      const stop = stops[nextIdx]
      emitSound('click')
      get().discoverLandmark(stop.landmarkId)
      const lm = LANDMARK_MAP[stop.landmarkId]
      set({
        tourIndex: nextIdx,
        activeDialogue: {
          landmarkId: stop.landmarkId,
          emoji: lm.emoji,
          category: lm.category,
          actionType: lm.actionType,
          panelId: lm.panelId || null,
          customAction: lm.customAction || null,
          isTour: true,
        },
      })
      emitGameWalkTo({
        x: stop.standPos[0],
        z: stop.standPos[1],
        lookAt: stop.lookAt,
      })
    },

    prevTourStop: () => {
      const state = get()
      const stops = state.tourVariant === 'express' ? EXPRESS_TOUR_STOPS : GUIDED_TOUR_STOPS
      const prevIdx = Math.max(0, state.tourIndex - 1)
      const stop = stops[prevIdx]
      if (!stop) return
      emitSound('click')
      const lm = LANDMARK_MAP[stop.landmarkId]
      set({
        tourIndex: prevIdx,
        activeDialogue: {
          landmarkId: stop.landmarkId,
          emoji: lm.emoji,
          category: lm.category,
          actionType: lm.actionType,
          panelId: lm.panelId || null,
          customAction: lm.customAction || null,
          isTour: true,
        },
      })
      emitGameWalkTo({
        x: stop.standPos[0],
        z: stop.standPos[1],
        lookAt: stop.lookAt,
      })
    },

    stopGuidedTour: () => {
      emitSound('panelClose')
      set({
        tourActive: false,
        gameMode: 'explore',
        activeDialogue: null,
      })
    },

    openJournal: (tab = 'codex') => {
      emitSound('panelOpen')
      set({ showJournal: true, journalTab: tab })
    },

    closeJournal: () => {
      emitSound('panelClose')
      set({ showJournal: false })
    },

    toggleJournal: () => {
      const isOpen = get().showJournal
      if (isOpen) {
        get().closeJournal()
      } else {
        get().openJournal(get().journalTab)
      }
    },

    setJournalTab: (journalTab) => {
      emitSound('click')
      set({ journalTab })
    },

    toggleMinimap: () => {
      emitSound('click')
      set((state) => ({ showMinimap: !state.showMinimap }))
    },

    toggleCrown: () => {
      if (!get().crownUnlocked) return
      emitSound('click')
      set((state) => {
        const nextEquipped = !state.crownEquipped
        return {
          crownEquipped: nextEquipped,
          avatarAccessory: nextEquipped
            ? 'crown'
            : state.avatarAccessory === 'crown'
              ? 'none'
              : state.avatarAccessory,
        }
      })
    },

    setExplorePose: (pose) => {
      emitSound(pose === 'pet_cat' ? 'catPurr' : 'click')
      set({
        explorePose: pose,
        activeDialogue: null,
      })
    },

    clearExplorePose: () => {
      if (get().explorePose !== 'none') {
        set({ explorePose: 'none' })
      }
    },

    openCustomizer: () => {
      emitSound('panelOpen')
      set({
        showCustomizer: true,
        showAICompanion: false,
        showSocialPanel: false,
        showCommandPalette: false,
        showClockTime: false,
        activeDialogue: null,
      })
    },

    closeCustomizer: () => {
      emitSound('panelClose')
      set({ showCustomizer: false })
    },

    toggleCustomizer: () => {
      if (get().showCustomizer) {
        get().closeCustomizer()
      } else {
        get().openCustomizer()
      }
    },

    setAvatarFlannel: (avatarFlannel) => {
      emitSound('click')
      set({ avatarFlannel })
    },

    setAvatarAccessory: (avatarAccessory) => {
      if (avatarAccessory === 'crown' && !get().crownUnlocked) return
      emitSound('click')
      set({
        avatarAccessory,
        crownEquipped: avatarAccessory === 'crown',
      })
    },

    setRugTheme: (rugTheme) => {
      emitSound('click')
      set({ rugTheme })
    },

    setWallTheme: (wallTheme) => {
      emitSound('click')
      set({ wallTheme })
    },

    setDeskLedTheme: (deskLedTheme) => {
      emitSound('click')
      set({ deskLedTheme })
    },

    setCatTheme: (catTheme) => {
      emitSound('click')
      set({ catTheme })
    },

    setSeasonTheme: (seasonTheme) => {
      emitSound('click')
      set({ seasonTheme })
    },

    toggleCatLaserMode: () => {
      emitSound('click')
      set((state) => ({ catLaserMode: !state.catLaserMode }))
    },

    openAICompanion: () => {
      emitSound('panelOpen')
      set({
        showAICompanion: true,
        showCustomizer: false,
        showSocialPanel: false,
        showCommandPalette: false,
        showClockTime: false,
        activeDialogue: null,
      })
    },

    closeAICompanion: () => {
      emitSound('panelClose')
      set({ showAICompanion: false })
    },

    toggleAICompanion: () => {
      if (get().showAICompanion) {
        get().closeAICompanion()
      } else {
        get().openAICompanion()
      }
    },

    openSocialPanel: () => {
      emitSound('panelOpen')
      set({
        showSocialPanel: true,
        showCustomizer: false,
        showAICompanion: false,
        showCommandPalette: false,
        showClockTime: false,
        activeDialogue: null,
      })
    },

    closeSocialPanel: () => {
      emitSound('panelClose')
      set({ showSocialPanel: false })
    },

    toggleSocialPanel: () => {
      if (get().showSocialPanel) {
        get().closeSocialPanel()
      } else {
        get().openSocialPanel()
      }
    },

    openQuickCV: () => {
      emitSound('panelOpen')
      emitAnalytics('quick_cv_open')
      set({
        showQuickCV: true,
        showCommandPalette: false,
        showCustomizer: false,
        showAICompanion: false,
        showSocialPanel: false,
        activeDialogue: null,
      })
    },

    closeQuickCV: () => {
      emitSound('panelClose')
      set({ showQuickCV: false })
    },

    toggleQuickCV: () => {
      if (get().showQuickCV) {
        get().closeQuickCV()
      } else {
        get().openQuickCV()
      }
    },

    openCommandPalette: () => {
      emitSound('panelOpen')
      emitAnalytics('command_palette_open')
      set({
        showCommandPalette: true,
        showCustomizer: false,
        showAICompanion: false,
        showSocialPanel: false,
        activeDialogue: null,
      })
    },

    closeCommandPalette: () => {
      emitSound('panelClose')
      set({ showCommandPalette: false })
    },

    toggleCommandPalette: () => {
      if (get().showCommandPalette) {
        get().closeCommandPalette()
      } else {
        get().openCommandPalette()
      }
    },

    enterVisitedRoom: (room) => {
      if (!room || typeof room !== 'object') return
      const validWalls = ['cream', 'sage', 'midnight', 'sakura']
      const validLeds = ['indigo', 'cyan', 'amber', 'rose', 'emerald']
      const validCats = ['tuxedo', 'ginger', 'calico', 'snow']
      const validRugs = ['terracotta', 'matcha', 'indigo']
      const validFlannels = ['navy', 'sage', 'terracotta', 'charcoal', 'lavender']
      const validAccs = ['none', 'glasses', 'headphones', 'beanie', 'crown']

      set((state) => {
        const snapshot = state._ownRoomSnapshot || {
          wallTheme: state.wallTheme,
          deskLedTheme: state.deskLedTheme,
          catTheme: state.catTheme,
          rugTheme: state.rugTheme,
          avatarFlannel: state.avatarFlannel,
          avatarAccessory: state.avatarAccessory,
        }
        return {
          _ownRoomSnapshot: snapshot,
          visitingRoom: {
            visitorId: room.visitorId || 'HOST',
            displayName: room.displayName || 'Explorer',
          },
          wallTheme: validWalls.includes(room.wallTheme) ? room.wallTheme : state.wallTheme,
          deskLedTheme: validLeds.includes(room.deskLedTheme) ? room.deskLedTheme : state.deskLedTheme,
          catTheme: validCats.includes(room.catTheme) ? room.catTheme : state.catTheme,
          rugTheme: validRugs.includes(room.rugTheme) ? room.rugTheme : state.rugTheme,
          avatarFlannel: validFlannels.includes(room.avatarFlannel) ? room.avatarFlannel : state.avatarFlannel,
          avatarAccessory: validAccs.includes(room.avatarAccessory) ? room.avatarAccessory : state.avatarAccessory,
        }
      })
    },

    exitVisitedRoom: () => {
      emitSound('click')
      set((state) => {
        const snap = state._ownRoomSnapshot
        return {
          visitingRoom: null,
          _ownRoomSnapshot: null,
          ...(snap || {}),
        }
      })
      try {
        const url = new URL(window.location.href)
        ;['visit', 'name', 'wall', 'led', 'cat', 'rug', 'flannel', 'acc'].forEach((k) => {
          url.searchParams.delete(k)
        })
        window.history.replaceState({}, '', url.pathname + url.search + url.hash)
      } catch {}
    },

    toggleCabinetDrawer: (index = 2) => {
      const state = get()
      const idx = Math.max(0, Math.min(2, index))
      const nextOpen = [...state.cabinetDrawerOpen]
      nextOpen[idx] = !nextOpen[idx]
      emitSound('drawerSlide')
      set({ cabinetDrawerOpen: nextOpen })
      state.discoverLandmark('cabinet')

      if (idx === 2 && nextOpen[2] && !state.cabinetKeepsakeFound) {
        emitSound('collect')
        emitVfxBurst({ position: [3.2, 0.92, -2.8], color: '#fbbf24', type: 'collect', count: 16 })
        set((s) => ({
          cabinetKeepsakeFound: true,
          xp: s.xp + 30,
          storyWhisper: {
            id: `whisper_keepsake_${Date.now()}`,
            emoji: '📼',
            key: 'game.tactile.keepsake_whisper',
          },
        }))
        evaluateProgress()
      }
    },

    waterPlant: () => {
      const state = get()
      const wasWatered = state.plantWatered
      emitSound('plantRustle')
      emitVfxBurst({ position: [2.25, 0.72, -3.38], color: '#38bdf8', type: 'collect', count: 10 })
      emitVfxBurst({ position: [2.25, 0.78, -3.38], color: '#fb7185', type: 'heart', count: 8 })
      state.discoverLandmark('plants')
      set({
        plantWatered: true,
        ...(!wasWatered
          ? {
              storyWhisper: {
                id: `whisper_plant_${Date.now()}`,
                emoji: '🌸',
                key: 'game.tactile.plant_bloom_whisper',
              },
            }
          : {}),
      })
    },

    toggleAmbientAudio: () => {
      emitSound('click')
      set((state) => ({ ambientAudioOn: !state.ambientAudioOn }))
    },

    dismissToast: (id) => {
      set((state) => ({
        toastQueue: state.toastQueue.filter((t) => t.id !== id),
      }))
    },

    resetExplorationProgress: () => {
      emitSound('click')
      set({
        discoveredIds: [],
        collectedIds: [],
        visitedPresets: [],
        catPetTotal: 0,
        tvGamesPlayed: 0,
        unlockedAchievements: [],
        completedQuestIds: [],
        tourCompleted: false,
        xp: 0,
        crownUnlocked: false,
        crownEquipped: false,
        awakenedShards: [],
        collectedShards: [],
        roomAwakened: false,
        auroraUnlocked: false,
        storyWhisper: null,
        toastQueue: [],
        holoBlueprintUnlocked: false,
        holoBlueprintOn: false,
        unlockedTrophies: [],
        coopSparksCount: 0,
        goldenRigUnlocked: false,
        goldenRigOn: false,
      })
    },

    unlockCipherReward: () => {
      const state = get()
      if (state.holoBlueprintUnlocked) {
        emitSound('click')
        set({ holoBlueprintOn: true })
        return false
      }
      emitSound('awakeningFinale')
      emitAnalytics('cipher_unlocked')
      emitVfxBurst({ position: [-2.5, 1.15, -2.2], color: '#22d3ee', type: 'collect', count: 24 })
      set({
        holoBlueprintUnlocked: true,
        holoBlueprintOn: true,
        xp: state.xp + 200,
        storyWhisper: {
          id: `whisper_cipher_${Date.now()}`,
          emoji: '🔷',
          key: 'game.cipher.unlocked_whisper',
        },
        toastQueue: [
          ...state.toastQueue,
          makeToast('quest', 'game.cipher.toast_title', 'game.cipher.toast_sub', 200, { emoji: '🔷' }),
        ].slice(-4),
      })
      evaluateProgress()
      import('../../services/dataService')
        .then(({ dataService }) => dataService.incrementRoomStat('total_cipher_solves'))
        .then((stats) => {
          if (stats) set({ roomStats: stats })
        })
        .catch(() => {})
      return true
    },

    toggleHoloBlueprint: () => {
      if (!get().holoBlueprintUnlocked) return
      emitSound('click')
      set((state) => ({ holoBlueprintOn: !state.holoBlueprintOn }))
    },

    unlockMidnightBuild: () => {
      const state = get()
      if (state.goldenRigUnlocked) {
        emitSound('click')
        set({ goldenRigOn: true })
        return false
      }
      emitSound('awakeningFinale')
      emitAnalytics('act2_midnight_build')
      emitVfxBurst({ position: [-1.55, 1.15, -2.5], color: '#fbbf24', type: 'collect', count: 28 })
      set({
        goldenRigUnlocked: true,
        goldenRigOn: true,
        xp: state.xp + 300,
        storyWhisper: {
          id: `whisper_act2_${Date.now()}`,
          emoji: '⚡',
          key: 'game.act2.unlocked_whisper',
        },
        toastQueue: [
          ...state.toastQueue,
          makeToast('quest', 'game.act2.toast_title', 'game.act2.toast_sub', 300, { emoji: '⚡' }),
        ].slice(-4),
      })
      evaluateProgress()
      return true
    },

    toggleGoldenRig: () => {
      if (!get().goldenRigUnlocked) return
      emitSound('click')
      set((state) => ({ goldenRigOn: !state.goldenRigOn }))
    },

    recordArcadeScore: (gameId, score) => {
      const trophy = ARCADE_TROPHIES.find((item) => item.id === gameId)
      if (!trophy || score < trophy.threshold) return
      const state = get()
      if (state.unlockedTrophies.includes(gameId)) return

      const nextTrophies = [...state.unlockedTrophies, gameId]
      emitSound('questComplete')
      emitAnalytics('arcade_trophy_unlocked', { gameId, score })
      emitVfxBurst({ position: [3.2, 1.25, -3.0], color: trophy.color, type: 'collect', count: 18 })
      set({
        unlockedTrophies: nextTrophies,
        xp: state.xp + 80,
        storyWhisper: {
          id: `whisper_trophy_${gameId}_${Date.now()}`,
          emoji: '🏆',
          key: 'game.trophies.spawned_whisper',
        },
        toastQueue: [
          ...state.toastQueue,
          makeToast('achievement', `game.trophies.${gameId}`, 'game.trophies.unlocked_sub', 80, {
            emoji: trophy.emoji,
          }),
        ].slice(-4),
      })
      evaluateProgress()
    },

    setCloudMeta: (meta) => {
      if (!meta || typeof meta !== 'object') return
      set((state) => ({
        cloudStatus: meta.cloudStatus ?? state.cloudStatus,
        onlineCount: typeof meta.onlineCount === 'number' ? meta.onlineCount : state.onlineCount,
        roomStats: meta.roomStats ?? state.roomStats,
      }))
    },

    startSpeedrun: () => {
      emitSound('questComplete')
      emitAnalytics('speedrun_start')
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
      set({
        collectedIds: [],
        speedrunActive: true,
        speedrunStartTime: now,
        gameMode: 'explore',
        tourActive: false,
        activeDialogue: null,
        explorePose: 'none',
        storyWhisper: {
          id: `whisper_speedrun_start_${Date.now()}`,
          emoji: '⏱️',
          key: 'game.speedrun.started_whisper',
        },
      })
    },

    cancelSpeedrun: () => {
      emitSound('click')
      set({ speedrunActive: false, speedrunStartTime: 0 })
    },

    recordCoopSpark: (partnerName = 'Explorer') => {
      const state = get()
      emitSound('questComplete')
      emitAnalytics('coop_spark', { partnerName })
      set({
        coopSparksCount: state.coopSparksCount + 1,
        xp: state.xp + 40,
        storyWhisper: {
          id: `whisper_coop_${Date.now()}`,
          emoji: '🤝',
          key: 'game.social.coop_spark_whisper',
        },
        toastQueue: [
          ...state.toastQueue,
          makeToast('quest', 'game.social.coop_spark_title', 'game.social.coop_spark_sub', 40, {
            emoji: '🤝',
          }),
        ].slice(-4),
      })
      evaluateProgress()
    },

    toggleRadioSync: () => {
      emitSound('click')
      set((state) => ({ radioSyncEnabled: !state.radioSyncEnabled }))
    },

    hydrateFromCloud: (profile) => {
      if (!profile || typeof profile !== 'object') return
      set((state) => {
        const union = (a = [], b = []) => Array.from(new Set([...(a || []), ...(b || [])]))
        const cloudSpeed = typeof profile.bestSpeedrunMs === 'number' && profile.bestSpeedrunMs > 0
          ? profile.bestSpeedrunMs
          : null
        const mergedBestSpeed =
          state.bestSpeedrunMs && cloudSpeed
            ? Math.min(state.bestSpeedrunMs, cloudSpeed)
            : state.bestSpeedrunMs || cloudSpeed
        const mergedAwakened = state.roomAwakened || Boolean(profile.roomAwakened)
        return {
          xp: Math.max(state.xp, Number(profile.xp) || 0),
          discoveredIds: union(state.discoveredIds, profile.discoveredIds),
          collectedIds: union(state.collectedIds, profile.collectedIds),
          collectedShards: union(state.collectedShards, profile.collectedShards),
          unlockedTrophies: union(state.unlockedTrophies, profile.unlockedTrophies),
          completedQuestIds: union(state.completedQuestIds, profile.completedQuestIds),
          unlockedAchievements: union(state.unlockedAchievements, profile.unlockedAchievements),
          holoBlueprintUnlocked: state.holoBlueprintUnlocked || Boolean(profile.holoBlueprintUnlocked),
          roomAwakened: mergedAwakened,
          auroraUnlocked: state.auroraUnlocked || mergedAwakened,
          avatarFlannel:
            state.avatarFlannel !== 'navy' ? state.avatarFlannel : profile.avatarFlannel || 'navy',
          avatarAccessory:
            state.avatarAccessory !== 'none' ? state.avatarAccessory : profile.avatarAccessory || 'none',
          rugTheme: state.rugTheme !== 'terracotta' ? state.rugTheme : profile.rugTheme || 'terracotta',
          wallTheme: state.wallTheme !== 'cream' ? state.wallTheme : profile.wallTheme || 'cream',
          deskLedTheme:
            state.deskLedTheme !== 'indigo' ? state.deskLedTheme : profile.deskLedTheme || 'indigo',
          catTheme: state.catTheme !== 'tuxedo' ? state.catTheme : profile.catTheme || 'tuxedo',
          bestSpeedrunMs: mergedBestSpeed,
        }
      })
    },
  }
}
