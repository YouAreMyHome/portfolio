import { useEffect, useRef, memo } from 'react'
import { useFrame } from '@react-three/fiber'
import useStore from '../../store/useStore'
import { useSoundStore } from '../../utils/useSounds'
import { spatialAudioEngine } from '../../utils/spatialAudio'
import playerState from '../../utils/playerState'

function SpatialAudioBridge() {
  const ambientAudioOn = useStore((state) => state.ambientAudioOn)
  const isNightMode = useStore((state) => state.isNightMode)
  const lightingPreset = useStore((state) => state.lightingPreset)
  const isRecordPlaying = useStore((state) => state.isRecordPlaying)
  const characterAction = useStore((state) => state.characterAction)
  const activeSpace = useStore((state) => state.activeSpace)
  const isMuted = useSoundStore((state) => state.isMuted)
  const volume = useSoundStore((state) => state.volume)

  const activePreset = isNightMode ? 'night' : lightingPreset || 'morning'
  const enabled = ambientAudioOn && !isMuted

  const latestRef = useRef({ activePreset, volume })
  latestRef.current.activePreset = activePreset
  latestRef.current.volume = volume

  const accumRef = useRef(0)

  useEffect(() => {
    if (enabled) {
      spatialAudioEngine.start(latestRef.current.activePreset, latestRef.current.volume)
    } else {
      spatialAudioEngine.stop()
    }
    return () => {
      spatialAudioEngine.stop()
    }
  }, [enabled])

  useEffect(() => {
    if (enabled) {
      spatialAudioEngine.setPreset(activePreset)
    }
  }, [enabled, activePreset])

  useEffect(() => {
    if (enabled) {
      spatialAudioEngine.setVolume(volume)
    }
  }, [enabled, volume])

  useFrame((_, delta) => {
    if (!enabled) return
    accumRef.current += delta
    if (accumRef.current < 0.066) return // ~15 Hz spatial panning update
    accumRef.current = 0
    spatialAudioEngine.updateSpatial(
      playerState.position,
      playerState.catPos,
      isRecordPlaying,
      characterAction === 'petting_cat',
      activeSpace
    )
  })

  return null
}

export default memo(SpatialAudioBridge)
