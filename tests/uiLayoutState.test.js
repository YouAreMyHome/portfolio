import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import useStore from '../src/store/useStore.js'
import {
  isFullscreenOverlayOpen,
  isFloatingSheetOpen,
  shouldHideRoomChrome,
  shouldHideMobileControls,
  shouldHideBottomHints,
} from '../src/utils/uiLayoutState.js'

const BASE_ROOM_STATE = {
  hasEnteredRoom: true,
  showWelcome: false,
  gameMode: 'explore',
  activePanel: null,
  showPhotoMode: false,
  showQuickCV: false,
  showCommandPalette: false,
  showJournal: false,
  showGuestbook: false,
  showKanbanBoard: false,
  showLeaderboard: false,
  showAdmin: false,
  showPortfolioOS: false,
  polaroidImages: [],
  showCustomizer: false,
  showAICompanion: false,
  showSocialPanel: false,
  showMusicPlayer: false,
  activeDialogue: null,
}

describe('uiLayoutState zero-overlap visibility selectors & mutual exclusion', () => {
  it('hides chrome cleanly when pre-entry or when any fullscreen overlay opens', () => {
    assert.equal(shouldHideRoomChrome(BASE_ROOM_STATE), false)
    assert.equal(shouldHideRoomChrome({ ...BASE_ROOM_STATE, hasEnteredRoom: false }), true)
    assert.equal(shouldHideRoomChrome({ ...BASE_ROOM_STATE, showWelcome: true }), true)

    const fullscreenFlags = [
      { activePanel: 'projects' },
      { showPhotoMode: true },
      { showQuickCV: true },
      { showCommandPalette: true },
      { showJournal: true },
      { showGuestbook: true },
      { showKanbanBoard: true },
      { showLeaderboard: true },
      { showAdmin: true },
      { showPortfolioOS: true },
      { polaroidImages: [{ src: 'a.jpg' }] },
    ]

    for (const override of fullscreenFlags) {
      const merged = { ...BASE_ROOM_STATE, ...override }
      assert.equal(isFullscreenOverlayOpen(merged), true)
      assert.equal(shouldHideRoomChrome(merged), true)
      assert.equal(shouldHideMobileControls(merged), true)
      assert.equal(shouldHideBottomHints(merged), true)
    }
  })

  it('hides mobile controls and bottom hints whenever floating sheets or dialogue open', () => {
    assert.equal(shouldHideMobileControls(BASE_ROOM_STATE), false)
    assert.equal(shouldHideBottomHints(BASE_ROOM_STATE), false)
    assert.equal(shouldHideMobileControls({ ...BASE_ROOM_STATE, gameMode: 'tour' }), true)

    for (const override of [
      { showCustomizer: true },
      { showAICompanion: true },
      { showSocialPanel: true },
      { showMusicPlayer: true },
    ]) {
      const merged = { ...BASE_ROOM_STATE, ...override }
      assert.equal(isFloatingSheetOpen(merged), true)
      assert.equal(shouldHideRoomChrome(merged), false)
      assert.equal(shouldHideMobileControls(merged), true)
      assert.equal(shouldHideBottomHints(merged), true)
    }

    const withDialogue = { ...BASE_ROOM_STATE, activeDialogue: { landmarkId: 'pc' } }
    assert.equal(shouldHideMobileControls(withDialogue), true)
    assert.equal(shouldHideBottomHints(withDialogue), true)
  })

  it('enforces store mutual exclusion across panels, modals, floating drawers, and clock banner', () => {
    const st = useStore.getState()

    st.openCustomizer()
    assert.equal(useStore.getState().showCustomizer, true)

    st.setActivePanel('projects')
    assert.equal(useStore.getState().activePanel, 'projects')
    assert.equal(useStore.getState().showCustomizer, false)
    assert.equal(useStore.getState().showAICompanion, false)
    assert.equal(useStore.getState().showSocialPanel, false)
    assert.equal(useStore.getState().showClockTime, false)
    st.closePanel()

    st.openCustomizer()
    st.openGuestbook()
    assert.equal(useStore.getState().showGuestbook, true)
    assert.equal(useStore.getState().showCustomizer, false)
    st.closeGuestbook()

    st.openAICompanion()
    st.setShowPortfolioOS(true)
    assert.equal(useStore.getState().showPortfolioOS, true)
    assert.equal(useStore.getState().showAICompanion, false)
    st.setShowPortfolioOS(false)

    st.openCustomizer()
    st.toggleRecordPlayer()
    assert.equal(useStore.getState().showMusicPlayer, true)
    assert.equal(useStore.getState().showCustomizer, false)
    st.toggleRecordPlayer()

    st.openQuickCV()
    st.openCommandPalette()
    assert.equal(useStore.getState().showCommandPalette, true)
    st.closeCommandPalette()
    st.closeQuickCV()
  })

  it('keeps MusicPlayer z-index below fullscreen overlays (z < 100) without backdrop-filter', () => {
    const musicCss = fs.readFileSync(path.resolve('src/components/UI/MusicPlayer.css'), 'utf8')
    const zMatches = Array.from(musicCss.matchAll(/z-index:\s*(\d+)/g)).map((m) => Number(m[1]))
    assert.ok(zMatches.length > 0)
    for (const z of zMatches) {
      assert.ok(z < 100, `Expected MusicPlayer z-index < 100 so it never covers modals, got ${z}`)
    }
    assert.equal(/backdrop-filter|backdrop-blur/.test(musicCss), false)
  })
})
