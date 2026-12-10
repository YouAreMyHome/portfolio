import useStore from '../store/useStore'
import { getPolaroidStories } from '../data/polaroidData'

/**
 * Executes the interactive portfolio/environment action associated with a landmark.
 * Keeps callbacks out of Zustand state.
 */
export function executeLandmarkAction(landmark) {
  if (!landmark) return
  const state = useStore.getState()
  state.discoverLandmark(landmark.id)

  if (landmark.id === 'pc') {
    state.closeDialogue()
    state.setShowPortfolioOS(true)
    return
  }

  if (landmark.actionType === 'panel' && landmark.panelId) {
    state.closeDialogue()
    state.setActivePanel(landmark.panelId)
    return
  }

  switch (landmark.customAction) {
    case 'toggleDeskLamp':
      state.toggleDeskLamp()
      break
    case 'toggleKanbanBoard':
      state.closeDialogue()
      state.toggleKanbanBoard()
      break
    case 'clickCat':
      state.clickCat()
      break
    case 'cycleLighting': {
      const cycle = { morning: 'sunset', sunset: 'rainy', rainy: 'night', night: 'morning' }
      const current = state.isNightMode ? 'night' : state.lightingPreset || 'morning'
      state.setLightingPreset(cycle[current] || 'sunset')
      break
    }
    case 'toggleRecordPlayer':
      state.closeDialogue()
      state.toggleRecordPlayer()
      break
    case 'toggleClockTime':
      state.toggleClockTime()
      break
    case 'openGuestbook':
      state.closeDialogue()
      state.openGuestbook()
      break
    case 'openPolaroid':
      state.closeDialogue()
      state.openPolaroid(getPolaroidStories(state.holoBlueprintUnlocked), 0)
      break
    case 'toggleStringLights':
      state.toggleStringLights()
      break
    case 'toggleCabinetDrawer':
      state.toggleCabinetDrawer(2)
      break
    case 'waterPlant':
      state.waterPlant()
      break
    default:
      break
  }
}
