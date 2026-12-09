import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import useStore from '../src/store/useStore.js'
import { GAME_REGISTRY } from '../src/components/Room/games/gameRegistry.js'
import {
  PLAYER_W,
  createInvadersState,
  updateInvaders,
} from '../src/components/Room/games/SpaceInvadersGame.js'
import { CANVAS_WIDTH } from '../src/components/Room/games/constants.js'
import { ARCADE_TROPHIES } from '../src/data/explorationData.js'

describe('Room Studio 2.0 Smart Home Presets & Space Invaders Arcade', () => {
  it('toggles Smart Home lamps independently and saves/applies/clears 3 room mood slots', () => {
    const st = useStore.getState()
    const initialDesk = st.deskLampOn
    const initialBed = st.bedLampOn
    const initialString = st.stringLightsOn

    st.toggleDeskLamp()
    st.toggleBedLamp()
    st.toggleStringLights()
    assert.equal(useStore.getState().deskLampOn, !initialDesk)
    assert.equal(useStore.getState().bedLampOn, !initialBed)
    assert.equal(useStore.getState().stringLightsOn, !initialString)

    st.setLightingPreset('rainy')
    st.setWallTheme('midnight')
    st.setDeskLedTheme('cyan')
    st.setCatTheme('ginger')

    const snapshot = st.saveRoomMoodSlot(0)
    assert.ok(snapshot)
    assert.equal(snapshot.lightingPreset, 'rainy')
    assert.equal(snapshot.wallTheme, 'midnight')
    assert.equal(snapshot.deskLedTheme, 'cyan')

    // Change room away from saved snapshot
    st.setLightingPreset('morning')
    st.setWallTheme('cream')
    st.setDeskLedTheme('indigo')
    st.setCatTheme('tuxedo')
    assert.equal(useStore.getState().lightingPreset, 'morning')

    // Re-apply slot 0 and verify snapshot restoration
    const applied = st.applyRoomMoodSlot(0)
    assert.equal(applied, true)
    assert.equal(useStore.getState().lightingPreset, 'rainy')
    assert.equal(useStore.getState().wallTheme, 'midnight')
    assert.equal(useStore.getState().deskLedTheme, 'cyan')
    assert.equal(useStore.getState().catTheme, 'ginger')

    // Clear slot 0 and confirm apply returns false
    st.clearRoomMoodSlot(0)
    assert.equal(useStore.getState().roomMoodSlots[0], null)
    assert.equal(st.applyRoomMoodSlot(0), false)
  })

  it('registers Space Invaders as 6th TV game + trophy and destroys aliens cleanly', () => {
    assert.ok(GAME_REGISTRY.invaders)
    assert.equal(ARCADE_TROPHIES.length, 6)
    assert.ok(ARCADE_TROPHIES.some((tr) => tr.id === 'invaders'))

    const state = createInvadersState()
    assert.equal(state.aliens.length, 32)
    assert.equal(state.gameOver, false)

    // Clamps ship movement inside canvas width
    state.moveLeft = true
    for (let i = 0; i < 60; i += 1) updateInvaders(state)
    assert.equal(state.playerX, 8)
    state.moveLeft = false

    state.moveRight = true
    for (let i = 0; i < 120; i += 1) updateInvaders(state)
    assert.equal(state.playerX, CANVAS_WIDTH - PLAYER_W - 8)
    state.moveRight = false

    // Aim beneath first alive alien and fire
    const targetAlien = state.aliens.find((a) => a.row === 3 && a.alive)
    state.playerX = targetAlien.x - PLAYER_W / 2 + targetAlien.w / 2
    state.fireRequested = true
    for (let i = 0; i < 40; i += 1) updateInvaders(state)
    assert.ok(state.score >= targetAlien.points)

    // Clearing final alien advances wave and grants wave bonus
    for (const a of state.aliens) a.alive = false
    const scoreBeforeWave = state.score
    updateInvaders(state)
    assert.equal(state.wave, 2)
    assert.equal(state.score, scoreBeforeWave + 50)
    assert.equal(state.aliens.filter((a) => a.alive).length, 32)
  })
})
