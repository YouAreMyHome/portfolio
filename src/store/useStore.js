import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { createUISlice } from './slices/uiSlice'
import { createThemeSlice } from './slices/themeSlice'
import { createCharacterSlice } from './slices/characterSlice'
import { createLoadingSlice } from './slices/loadingSlice'
import { createOverlaySlice } from './slices/overlaySlice'
import { createExplorationSlice } from './slices/explorationSlice'

/**
 * Zustand Store - Modular Slice Architecture
 * 
 * Slices:
 * - uiSlice: Panel overlays, welcome screen, camera & navigation
 * - themeSlice: Lighting presets, day/night cycles, shaders, lamp
 * - characterSlice: Character autonomous behavior, sleeping, bed interaction
 * - loadingSlice: Critical asset preloading, session progress, metrics
 * - overlaySlice: Guestbook, leaderboard, photo mode, kanban, polaroid, audio player
 * - explorationSlice: Game mode, quests, codex, collectibles, tour, achievements
 * 
 * Persisted (localStorage):
 * - isNightMode, stringLightsOn, lightingPreset, retroPixelMode, deskLampOn
 * - discoveredIds, collectedIds, visitedPresets, catPetTotal, tvGamesPlayed, unlockedAchievements, completedQuestIds, tourCompleted, xp, crownUnlocked, crownEquipped, showMinimap
 */
const useStore = create(
  persist(
    (set, get) => ({
      ...createUISlice(set, get),
      ...createThemeSlice(set, get),
      ...createCharacterSlice(set, get),
      ...createLoadingSlice(set, get),
      ...createOverlaySlice(set, get),
      ...createExplorationSlice(set, get),

      // Deprecated backwards-compatibility connector (now handled via AppEventBus)
      onSoundTrigger: null,
      setSoundTrigger: (_callback) => {},
    }),
    {
      name: 'nghia-room-prefs',
      partialize: (state) => ({
        isNightMode: state.isNightMode,
        stringLightsOn: state.stringLightsOn,
        lightingPreset: state.lightingPreset,
        retroPixelMode: state.retroPixelMode,
        graphicsMode: state.graphicsMode,
        deskLampOn: state.deskLampOn,
        discoveredIds: state.discoveredIds,
        collectedIds: state.collectedIds,
        visitedPresets: state.visitedPresets,
        catPetTotal: state.catPetTotal,
        tvGamesPlayed: state.tvGamesPlayed,
        unlockedAchievements: state.unlockedAchievements,
        completedQuestIds: state.completedQuestIds,
        tourCompleted: state.tourCompleted,
        xp: state.xp,
        crownUnlocked: state.crownUnlocked,
        crownEquipped: state.crownEquipped,
        collectedShards: state.collectedShards,
        roomAwakened: state.roomAwakened,
        auroraUnlocked: state.auroraUnlocked,
        showMinimap: state.showMinimap,
        avatarFlannel: state.avatarFlannel,
        avatarAccessory: state.avatarAccessory,
        rugTheme: state.rugTheme,
        wallTheme: state.wallTheme,
        deskLedTheme: state.deskLedTheme,
        catTheme: state.catTheme,
        seasonTheme: state.seasonTheme,
        cabinetKeepsakeFound: state.cabinetKeepsakeFound,
        holoBlueprintUnlocked: state.holoBlueprintUnlocked,
        goldenRigUnlocked: state.goldenRigUnlocked,
        goldenRigOn: state.goldenRigOn,
        unlockedTrophies: state.unlockedTrophies,
        bestSpeedrunMs: state.bestSpeedrunMs,
        coopSparksCount: state.coopSparksCount,
      }),
      merge: (persistedState, currentState) => {
        const ps = persistedState && typeof persistedState === 'object' ? persistedState : {}
        const safeArr = (val, fallback) => (Array.isArray(val) ? val : fallback)
        const safeNum = (val, fallback) =>
          typeof val === 'number' && Number.isFinite(val) && val >= 0 ? val : fallback
        const validFlannels = ['navy', 'sage', 'terracotta', 'charcoal', 'lavender']
        const validAccessories = ['none', 'glasses', 'headphones', 'beanie', 'crown']
        const validRugs = ['terracotta', 'matcha', 'indigo']
        const validWalls = ['cream', 'sage', 'midnight', 'sakura']
        const validLeds = ['indigo', 'cyan', 'amber', 'rose', 'emerald']
        const validCats = ['tuxedo', 'ginger', 'calico', 'snow']
        const validSeasons = ['auto', 'spring', 'summer', 'autumn', 'winter', 'festival']
        return {
          ...currentState,
          ...ps,
          discoveredIds: safeArr(ps.discoveredIds, currentState.discoveredIds),
          collectedIds: safeArr(ps.collectedIds, currentState.collectedIds),
          visitedPresets: safeArr(ps.visitedPresets, currentState.visitedPresets),
          unlockedAchievements: safeArr(ps.unlockedAchievements, currentState.unlockedAchievements),
          completedQuestIds: safeArr(ps.completedQuestIds, currentState.completedQuestIds),
          collectedShards: safeArr(ps.collectedShards, currentState.collectedShards),
          xp: safeNum(ps.xp, currentState.xp),
          catPetTotal: safeNum(ps.catPetTotal, currentState.catPetTotal),
          tvGamesPlayed: safeNum(ps.tvGamesPlayed, currentState.tvGamesPlayed),
          avatarFlannel: validFlannels.includes(ps.avatarFlannel) ? ps.avatarFlannel : currentState.avatarFlannel,
          avatarAccessory: validAccessories.includes(ps.avatarAccessory) ? ps.avatarAccessory : currentState.avatarAccessory,
          rugTheme: validRugs.includes(ps.rugTheme) ? ps.rugTheme : currentState.rugTheme,
          wallTheme: validWalls.includes(ps.wallTheme) ? ps.wallTheme : currentState.wallTheme,
          deskLedTheme: validLeds.includes(ps.deskLedTheme) ? ps.deskLedTheme : currentState.deskLedTheme,
          catTheme: validCats.includes(ps.catTheme) ? ps.catTheme : currentState.catTheme,
          seasonTheme: validSeasons.includes(ps.seasonTheme) ? ps.seasonTheme : currentState.seasonTheme,
          cabinetKeepsakeFound: Boolean(ps.cabinetKeepsakeFound),
          holoBlueprintUnlocked: Boolean(ps.holoBlueprintUnlocked),
          goldenRigUnlocked: Boolean(ps.goldenRigUnlocked),
          goldenRigOn: Boolean(ps.goldenRigOn),
          unlockedTrophies: safeArr(ps.unlockedTrophies, currentState.unlockedTrophies),
          bestSpeedrunMs:
            typeof ps.bestSpeedrunMs === 'number' && Number.isFinite(ps.bestSpeedrunMs) && ps.bestSpeedrunMs > 0
              ? ps.bestSpeedrunMs
              : null,
          coopSparksCount: safeNum(ps.coopSparksCount, currentState.coopSparksCount),
        }
      },
    }
  )
)

export default useStore
