import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import useStore from '../src/store/useStore.js'
import { shouldHideRoomChrome, shouldHideMobileControls } from '../src/utils/uiLayoutState.js'
import { computeSpatialAudioMix } from '../src/utils/spatialAudio.js'

describe('v6.0 Night Balcony, Camera Director & Dynamic Ambient Soundscape 2.0', () => {
  it('switches between room and balcony views and toggles Camera Director cleanly', () => {
    const st = useStore.getState()
    assert.equal(st.activeSpace, 'room')
    assert.equal(st.directorMode, false)

    st.setActiveSpace('balcony')
    assert.equal(useStore.getState().activeSpace, 'balcony')

    st.toggleBalconyView()
    assert.equal(useStore.getState().activeSpace, 'room')

    st.setDirectorAspect('9:16')
    st.setDirectorSpeed(1.8)
    st.toggleDirectorMode()

    const activeSt = useStore.getState()
    assert.equal(activeSt.directorMode, true)
    assert.equal(activeSt.directorAspect, '9:16')
    assert.equal(activeSt.directorSpeed, 1.8)
    assert.equal(
      shouldHideRoomChrome({ ...activeSt, hasEnteredRoom: true, showWelcome: false }),
      true
    )

    st.exitDirectorMode()
    assert.equal(useStore.getState().directorMode, false)
  })

  it('scales spatial window, turntable, PC desk & typing mix dynamically by distance and space', () => {
    const nearWindow = computeSpatialAudioMix(
      { x: -2.0, z: -3.5 },
      { x: 0.3, z: 0.5 },
      { activeSpace: 'room', preset: 'rainy', isRecordPlaying: false }
    )
    const farCenter = computeSpatialAudioMix(
      { x: 1.5, z: 2.0 },
      { x: 0.3, z: 0.5 },
      { activeSpace: 'room', preset: 'rainy', isRecordPlaying: false }
    )
    assert.ok(nearWindow.windowGain > farCenter.windowGain)

    const onBalcony = computeSpatialAudioMix(
      { x: -2.0, z: -3.5 },
      { x: 0.3, z: 0.5 },
      { activeSpace: 'balcony', preset: 'rainy', isRecordPlaying: true }
    )
    assert.ok(onBalcony.windowGain > nearWindow.windowGain)
    assert.equal(onBalcony.nearPcTyping, false)

    const nearVinyl = computeSpatialAudioMix(
      { x: -0.3, z: -3.2 },
      { x: 0.3, z: 0.5 },
      { activeSpace: 'room', preset: 'morning', isRecordPlaying: true }
    )
    const farVinyl = computeSpatialAudioMix(
      { x: 2.8, z: 2.8 },
      { x: 0.3, z: 0.5 },
      { activeSpace: 'room', preset: 'morning', isRecordPlaying: true }
    )
    assert.ok(nearVinyl.vinylGain > farVinyl.vinylGain)
    assert.ok(nearVinyl.vinylGain > onBalcony.vinylGain)

    const nearPc = computeSpatialAudioMix(
      { x: -2.3, z: -2.0 },
      { x: 0.3, z: 0.5 },
      { activeSpace: 'room', preset: 'morning', isRecordPlaying: false }
    )
    assert.equal(nearPc.nearPcTyping, true)
    assert.ok(nearPc.pcGain > farCenter.pcGain)
  })

  it('isolates Night Balcony Diorama from main Room behind wall and supports transitionToSpace', () => {
    const st = useStore.getState()
    st.setActiveSpace('room')
    assert.equal(useStore.getState().activeSpace, 'room')

    st.transitionToSpace('balcony')
    assert.equal(useStore.getState().activeSpace, 'balcony')

    st.toggleBalconyWithTransition()
    assert.equal(useStore.getState().activeSpace, 'room')

    const roomSource = fs.readFileSync(path.resolve('src/components/Room/Room.jsx'), 'utf8')
    assert.equal(roomSource.includes('<BalconyDiorama'), false)
    assert.equal(roomSource.includes('<BalconyThresholdMat'), true)

    const balconySource = fs.readFileSync(path.resolve('src/components/Room/BalconyDiorama.jsx'), 'utf8')
    assert.equal(balconySource.includes('SKYLINE_TOWERS'), false)

    for (const rel of [
      'public/images/balcony-city-day.png',
      'public/images/balcony-city-sunset.png',
      'public/images/balcony-city-night.png',
    ]) {
      const full = path.resolve(rel)
      assert.equal(fs.existsSync(full), true, `Missing backdrop asset: ${rel}`)
      assert.ok(fs.statSync(full).size > 1024, `Empty backdrop asset: ${rel}`)
    }

    const appSource = fs.readFileSync(path.resolve('src/App.jsx'), 'utf8')
    assert.equal(appSource.includes("activeSpace === 'room' && <Room"), true)
    assert.equal(appSource.includes("activeSpace === 'balcony' && <BalconyDiorama"), true)
    assert.equal(appSource.includes('BALCONY_CITY_BACKDROPS'), true)
  })

  it('completely isolates room controls, laser, tour & mobile joystick when stepping to Balcony', () => {
    useStore.setState({
      activeSpace: 'room',
      tourActive: true,
      catLaserMode: true,
      nearestLandmarkId: 'pc',
      activeDialogue: { landmarkId: 'pc' },
      hasEnteredRoom: true,
      showWelcome: false,
      gameMode: 'explore',
      activePanel: null,
    })

    useStore.getState().setActiveSpace('balcony')
    const balState = useStore.getState()
    assert.equal(balState.activeSpace, 'balcony')
    assert.equal(balState.tourActive, false)
    assert.equal(balState.catLaserMode, false)
    assert.equal(balState.nearestLandmarkId, null)
    assert.equal(balState.activeDialogue, null)
    assert.equal(
      shouldHideMobileControls({
        activeSpace: 'balcony',
        hasEnteredRoom: true,
        showWelcome: false,
        gameMode: 'explore',
        activePanel: null,
      }),
      true
    )

    useStore.getState().setActivePanel('projects')
    assert.equal(useStore.getState().activeSpace, 'room')
    assert.equal(useStore.getState().activePanel, 'projects')

    useStore.getState().closePanel()
  })
})
