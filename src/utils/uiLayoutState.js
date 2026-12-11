/**
 * Pure Zustand UI visibility selectors preventing overlapping HUD layers
 * across desktop viewports and compact mobile screens.
 */

export function getIsStudioDark(isNightMode, lightingPreset) {
  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  return Boolean(
    isNightMode || activePreset === 'rainy' || activePreset === 'sunset' || activePreset === 'aurora'
  )
}

export const selectIsStudioDark = (state) =>
  getIsStudioDark(state.isNightMode, state.lightingPreset)

export function isFullscreenOverlayOpen(state) {
  if (!state) return false
  return Boolean(
    state.activePanel !== null ||
      state.showPhotoMode ||
      state.showQuickCV ||
      state.showCommandPalette ||
      state.showJournal ||
      state.showGuestbook ||
      state.showKanbanBoard ||
      state.showLeaderboard ||
      state.showAdmin ||
      state.showPortfolioOS ||
      state.directorMode ||
      (Array.isArray(state.polaroidImages) && state.polaroidImages.length > 0)
  )
}

export function isFloatingSheetOpen(state) {
  if (!state) return false
  return Boolean(
    state.showCustomizer ||
      state.showAICompanion ||
      state.showSocialPanel ||
      state.showMusicPlayer
  )
}

export function shouldHideRoomChrome(state) {
  if (!state) return true
  return Boolean(!state.hasEnteredRoom || state.showWelcome || isFullscreenOverlayOpen(state))
}

export function shouldHideMobileControls(state) {
  if (!state) return true
  return Boolean(
    shouldHideRoomChrome(state) ||
      (state.activeSpace && state.activeSpace !== 'room') ||
      state.gameMode !== 'explore' ||
      isFloatingSheetOpen(state) ||
      state.activeDialogue
  )
}

export function shouldHideBottomHints(state) {
  if (!state) return true
  return Boolean(
    shouldHideRoomChrome(state) || isFloatingSheetOpen(state) || state.activeDialogue
  )
}

export function shouldPause3DCanvas(state) {
  if (!state) return false
  return Boolean(state.showQuickCV || state.showPortfolioOS || state.showAdmin)
}
