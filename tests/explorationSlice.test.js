import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createExplorationSlice } from '../src/store/slices/explorationSlice.js'
import { HIDDEN_COLLECTIBLES, EXPRESS_TOUR_STOPS } from '../src/data/explorationData.js'

if (typeof globalThis.localStorage === 'undefined') {
  const mem = new Map()
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
    clear: () => mem.clear(),
  }
}

function createSliceHarness(overrides = {}) {
  let state = {}
  const set = (partial) => {
    const patch = typeof partial === 'function' ? partial(state) : partial
    if (patch && typeof patch === 'object') {
      state = { ...state, ...patch }
    }
  }
  const get = () => state
  state = {
    isNightMode: false,
    lightingPreset: 'morning',
    deskLampOn: true,
    stringLightsOn: true,
    ...createExplorationSlice(set, get),
    ...overrides,
  }
  return { get, set }
}

describe('explorationSlice gameplay, Act I/II & panel mutual exclusion', () => {
  it('discovers landmarks idempotently and awards landmark + first_step XP once', () => {
    const { get } = createSliceHarness()
    get().discoverLandmark('pc')

    assert.deepEqual(get().discoveredIds, ['pc'])
    assert.ok(get().unlockedAchievements.includes('first_step'))
    // 40 (discoverLandmark) + 50 (first_step achievement) = 90 XP
    assert.equal(get().xp, 90)
    assert.ok(get().awakenedShards.includes('dawn_spark'))

    const xpBeforeRepeat = get().xp
    get().discoverLandmark('pc')
    assert.equal(get().xp, xpBeforeRepeat)
    assert.equal(get().discoveredIds.length, 1)
  })

  it('tracks an 8-relic speedrun run through completion and unlocks collector achievements', () => {
    const { get } = createSliceHarness()
    get().startSpeedrun()
    assert.equal(get().speedrunActive, true)
    assert.deepEqual(get().collectedIds, [])

    for (const item of HIDDEN_COLLECTIBLES) {
      get().collectItem(item.id)
    }

    assert.equal(get().collectedIds.length, 8)
    assert.equal(get().speedrunActive, false)
    assert.ok(typeof get().lastSpeedrunMs === 'number' && get().lastSpeedrunMs >= 1000)
    assert.equal(get().bestSpeedrunMs, get().lastSpeedrunMs)
    assert.ok(get().unlockedAchievements.includes('relic_seeker'))
    assert.ok(get().unlockedAchievements.includes('master_collector'))
    assert.ok(get().completedQuestIds.includes('relic_hunter'))
  })

  it('unlocks Act I NOVA42 Holo Blueprint and Act II Golden Dev Rig idempotently', () => {
    const { get } = createSliceHarness()

    const firstCipher = get().unlockCipherReward()
    assert.equal(firstCipher, true)
    assert.equal(get().holoBlueprintUnlocked, true)
    assert.equal(get().holoBlueprintOn, true)
    assert.ok(get().unlockedAchievements.includes('code_breaker'))
    const xpAfterCipher = get().xp
    assert.ok(xpAfterCipher >= 400) // 200 cipher + 200 code_breaker achievement

    assert.equal(get().unlockCipherReward(), false)
    assert.equal(get().xp, xpAfterCipher)

    const firstAct2 = get().unlockMidnightBuild()
    assert.equal(firstAct2, true)
    assert.equal(get().goldenRigUnlocked, true)
    assert.equal(get().goldenRigOn, true)
    assert.ok(get().unlockedAchievements.includes('midnight_architect'))
    const xpAfterAct2 = get().xp
    assert.ok(xpAfterAct2 >= xpAfterCipher + 550) // 300 Act II + 250 midnight_architect

    assert.equal(get().unlockMidnightBuild(), false)
    assert.equal(get().xp, xpAfterAct2)
  })

  it('enforces mutual exclusion across floating Studio panels, Quick-CV, and Command Palette', () => {
    const { get } = createSliceHarness()

    get().openCustomizer()
    assert.equal(get().showCustomizer, true)
    assert.equal(get().showAICompanion, false)
    assert.equal(get().showSocialPanel, false)

    get().openAICompanion()
    assert.equal(get().showAICompanion, true)
    assert.equal(get().showCustomizer, false)
    assert.equal(get().showSocialPanel, false)

    get().openSocialPanel()
    assert.equal(get().showSocialPanel, true)
    assert.equal(get().showCustomizer, false)
    assert.equal(get().showAICompanion, false)

    get().openCommandPalette()
    assert.equal(get().showCommandPalette, true)
    assert.equal(get().showSocialPanel, false)
    assert.equal(get().showCustomizer, false)
    assert.equal(get().showAICompanion, false)

    get().openQuickCV()
    assert.equal(get().showQuickCV, true)
    assert.equal(get().showCommandPalette, false)
    assert.equal(get().showCustomizer, false)
    assert.equal(get().showAICompanion, false)
    assert.equal(get().showSocialPanel, false)
  })

  it('snapshots and cleanly restores host Studio themes when visiting and leaving a guest room', () => {
    const { get } = createSliceHarness({
      wallTheme: 'sage',
      deskLedTheme: 'cyan',
      catTheme: 'snow',
    })

    get().enterVisitedRoom({
      visitorId: 'EXP-GUEST1',
      displayName: 'Guest',
      wallTheme: 'sakura',
      deskLedTheme: 'rose',
      catTheme: 'ginger',
    })

    assert.equal(get().wallTheme, 'sakura')
    assert.equal(get().deskLedTheme, 'rose')
    assert.equal(get().catTheme, 'ginger')
    assert.equal(get().visitingRoom.displayName, 'Guest')

    get().exitVisitedRoom()
    assert.equal(get().visitingRoom, null)
    assert.equal(get().wallTheme, 'sage')
    assert.equal(get().deskLedTheme, 'cyan')
    assert.equal(get().catTheme, 'snow')
  })

  it('walks through the 4-stop Recruiter Express Tour and finishes on Quick-CV 2D', () => {
    const { get } = createSliceHarness()
    get().startExpressTour()

    assert.equal(get().gameMode, 'tour')
    assert.equal(get().tourActive, true)
    assert.equal(get().tourVariant, 'express')
    assert.equal(get().tourIndex, 0)
    assert.equal(get().activeDialogue.landmarkId, EXPRESS_TOUR_STOPS[0].landmarkId)

    for (let i = 1; i < EXPRESS_TOUR_STOPS.length; i++) {
      get().nextTourStop()
      assert.equal(get().tourIndex, i)
      assert.equal(get().activeDialogue.landmarkId, EXPRESS_TOUR_STOPS[i].landmarkId)
    }

    // Advancing past final stop finishes tour and opens Quick-CV 2D
    get().nextTourStop()
    assert.equal(get().tourActive, false)
    assert.equal(get().tourCompleted, true)
    assert.equal(get().gameMode, 'explore')
    assert.equal(get().showQuickCV, true)
  })
})
