import { useEffect, useRef, memo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import useStore from '../../store/useStore'
import { eventBus, APP_EVENTS } from '../../utils/eventBus'

function AdaptiveFpsGovernor({ targetDpr = 1.5 }) {
  const { gl, scene, camera, setDpr } = useThree()
  const hasEnteredRoom = useStore((state) => state.hasEnteredRoom)

  const settleReadyRef = useRef(false)
  const rampedRef = useRef(false)
  const downscaledRef = useRef(false)
  const windowTimeRef = useRef(0)
  const framesRef = useRef(0)
  const checksRef = useRef(0)
  const doneRef = useRef(false)

  // Synchronous WebGL render-before-capture hook for PhotoMode (never black canvas)
  useEffect(() => {
    const unsub = eventBus.on(APP_EVENTS.PHOTO_CAPTURE_REQUEST, (cb) => {
      if (typeof cb !== 'function') return
      try {
        gl.render(scene, camera)
        const dataUrl = gl.domElement.toDataURL('image/png')
        cb(dataUrl)
      } catch (err) {
        console.warn('[PhotoCapture] Failed to capture WebGL frame:', err)
        cb(null)
      }
    })
    return unsub
  }, [gl, scene, camera])

  // Wait 600ms after room entry before sampling FPS for progressive DPR ramp-up
  useEffect(() => {
    if (!hasEnteredRoom) {
      settleReadyRef.current = false
      return undefined
    }
    const timer = setTimeout(() => {
      settleReadyRef.current = true
    }, 600)
    return () => clearTimeout(timer)
  }, [hasEnteredRoom])

  // Keep user-selected graphics quality DPR in sync after initial ramp
  useEffect(() => {
    if (!hasEnteredRoom || !rampedRef.current || downscaledRef.current) return
    if (typeof setDpr === 'function') {
      setDpr(targetDpr)
    }
  }, [hasEnteredRoom, targetDpr, setDpr])

  // Progressive DPR ramp-up + Auto-Adaptive FPS Governor
  useFrame((_, delta) => {
    if (doneRef.current || !hasEnteredRoom || !settleReadyRef.current) return
    if (delta > 0.25) return // Ignore tab switches / focus loss spikes

    windowTimeRef.current += delta
    framesRef.current += 1

    if (!rampedRef.current) {
      if (windowTimeRef.current >= 1.2) {
        const avgFps = framesRef.current / windowTimeRef.current
        const curDpr = gl.getPixelRatio()
        if (avgFps >= 50 && curDpr < targetDpr && typeof setDpr === 'function') {
          setDpr(targetDpr)
        }
        rampedRef.current = true
        windowTimeRef.current = 0
        framesRef.current = 0
      }
      return
    }

    if (windowTimeRef.current >= 3.0) {
      if (framesRef.current >= 45) {
        const avgFps = framesRef.current / windowTimeRef.current
        const curDpr = gl.getPixelRatio()
        if (avgFps < 42 && curDpr > 0.85 && typeof setDpr === 'function') {
          downscaledRef.current = true
          setDpr(Math.max(0.85, Number((curDpr * 0.8).toFixed(2))))
        }
        const st = useStore.getState()
        if (avgFps < 35 && st.graphicsMode === 'high') {
          st.setGraphicsMode('smooth')
        }
      }

      windowTimeRef.current = 0
      framesRef.current = 0
      checksRef.current += 1
      if (checksRef.current >= 2) {
        doneRef.current = true
      }
    }
  })

  return null
}

export default memo(AdaptiveFpsGovernor)
