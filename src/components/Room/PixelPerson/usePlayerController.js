import { useEffect, useRef, useCallback } from 'react'
import * as THREE from 'three'
import useStore from '../../../store/useStore'
import playerState, {
  clearPlayerClickPath,
  setPlayerClickPath,
  triggerRadarPulse,
  isOnRug,
} from '../../../utils/playerState'
import { findPathAStar, resolveCollision } from './roomNavGrid'
import { ROOM_LANDMARKS, HIDDEN_COLLECTIBLES } from '../../../data/explorationData'
import {
  eventBus,
  APP_EVENTS,
  emitSound,
  emitVfxBurst,
  emitRadarPulse,
} from '../../../utils/eventBus'

// Module-level zero-allocation scratch objects for 60 FPS useFrame
const _camForward = new THREE.Vector3()
const _camRight = new THREE.Vector3()
const _moveDir = new THREE.Vector3()
const _collisionOut = { x: 0, z: 0 }
const _footPos = [0, 0.04, 0]

const WALK_SPEED = 2.05
const RUN_SPEED = 3.25
const JUMP_IMPULSE = 5.4
const GRAVITY = 17.5

export function shouldBlockPlayerKeyboard(s, activeEl = null) {
  if (!s) return true
  if (
    !s.hasEnteredRoom ||
    s.showWelcome ||
    s.directorMode ||
    (s.activeSpace && s.activeSpace !== 'room') ||
    (Array.isArray(s.polaroidImages) && s.polaroidImages.length > 0) ||
    s.activePanel !== null ||
    s.showGuestbook ||
    s.showPortfolioOS ||
    s.showKanbanBoard ||
    s.showLeaderboard ||
    s.showPhotoMode ||
    s.showAdmin ||
    s.showJournal ||
    s.showCustomizer ||
    s.showQuickCV ||
    s.showCommandPalette ||
    s.showAICompanion ||
    s.showSocialPanel
  ) {
    return true
  }
  if (activeEl) {
    const tag = activeEl.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || activeEl.isContentEditable) {
      return true
    }
  }
  return false
}

function isOverlayBlockingInput() {
  const activeEl = typeof document !== 'undefined' ? document.activeElement : null
  return shouldBlockPlayerKeyboard(useStore.getState(), activeEl)
}

function isInteractiveElementFocused() {
  if (typeof document === 'undefined' || !document.activeElement) return false
  const el = document.activeElement
  const tag = el.tagName
  return tag === 'BUTTON' || tag === 'A' || el.getAttribute?.('role') === 'button'
}

function releaseExplorePose(state, groupRef) {
  if (!state || state.explorePose === 'none') return
  if (groupRef?.current) {
    if (state.explorePose === 'sit_chair') {
      groupRef.current.position.set(-1.05, 0.007, -0.82)
      playerState.position.copy(groupRef.current.position)
    } else if (state.explorePose === 'sit_bed') {
      groupRef.current.position.set(-1.38, 0.007, 1.55)
      playerState.position.copy(groupRef.current.position)
    }
  }
  state.clearExplorePose()
}

export function usePlayerController() {
  const keysRef = useRef({
    up: false,
    down: false,
    left: false,
    right: false,
    shift: false,
  })
  const lastStepHalfRef = useRef(0)

  const handleInteractNearest = useCallback(() => {
    const state = useStore.getState()
    if (state.gameMode !== 'explore' || isOverlayBlockingInput()) return
    if (state.activeDialogue) {
      state.closeDialogue()
      return
    }
    const targetId = playerState.nearestLandmarkId
    if (targetId) {
      state.openDialogue(targetId)
    }
  }, [])

  // Keyboard listener with strict input conflict guard
  useEffect(() => {
    const onKeyDown = (e) => {
      if (isOverlayBlockingInput()) {
        keysRef.current.up = false
        keysRef.current.down = false
        keysRef.current.left = false
        keysRef.current.right = false
        keysRef.current.shift = false
        return
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return

      const state = useStore.getState()
      const code = e.code
      const interactiveFocused = isInteractiveElementFocused()

      if (code === 'KeyJ') {
        e.preventDefault()
        state.toggleJournal()
        return
      }
      if (code === 'KeyM') {
        e.preventDefault()
        state.toggleMinimap()
        return
      }
      if (code === 'Tab' && state.gameMode === 'explore') {
        e.preventDefault()
        state.toggleCameraMode()
        return
      }
      if (code === 'KeyQ' && state.gameMode === 'explore') {
        e.preventDefault()
        triggerRadarPulse()
        emitRadarPulse()
        emitSound('radarPing')
        return
      }
      if ((code === 'KeyE' || code === 'Enter') && state.gameMode === 'explore') {
        if (code === 'Enter' && interactiveFocused) return
        e.preventDefault()
        handleInteractNearest()
        return
      }

      if (state.gameMode !== 'explore') return

      if (code === 'KeyW' || code === 'ArrowUp') keysRef.current.up = true
      if (code === 'KeyS' || code === 'ArrowDown') keysRef.current.down = true
      if (code === 'KeyA' || code === 'ArrowLeft') keysRef.current.left = true
      if (code === 'KeyD' || code === 'ArrowRight') keysRef.current.right = true
      if (code === 'ShiftLeft' || code === 'ShiftRight') keysRef.current.shift = true

      if (code === 'Space') {
        if (interactiveFocused) return
        e.preventDefault()
        if (!playerState.isJumping) {
          playerState.isJumping = true
          playerState.jumpVel = JUMP_IMPULSE
          emitSound('jump')
          _footPos[0] = playerState.position.x
          _footPos[1] = 0.05
          _footPos[2] = playerState.position.z
          emitVfxBurst({ position: _footPos, color: '#e2e8f0', type: 'jump', count: 6 })
        }
      }
    }

    const onKeyUp = (e) => {
      const code = e.code
      if (code === 'KeyW' || code === 'ArrowUp') keysRef.current.up = false
      if (code === 'KeyS' || code === 'ArrowDown') keysRef.current.down = false
      if (code === 'KeyA' || code === 'ArrowLeft') keysRef.current.left = false
      if (code === 'KeyD' || code === 'ArrowRight') keysRef.current.right = false
      if (code === 'ShiftLeft' || code === 'ShiftRight') keysRef.current.shift = false
    }

    const onBlur = () => {
      keysRef.current.up = false
      keysRef.current.down = false
      keysRef.current.left = false
      keysRef.current.right = false
      keysRef.current.shift = false
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [handleInteractNearest])

  // Subscribe to EventBus walk commands & interact commands
  useEffect(() => {
    const unsubWalk = eventBus.on(APP_EVENTS.GAME_WALK_TO, (payload) => {
      if (!payload || typeof payload.x !== 'number' || typeof payload.z !== 'number') return
      const path = findPathAStar(playerState.position.x, playerState.position.z, payload.x, payload.z)
      setPlayerClickPath(path, { x: payload.x, z: payload.z }, {
        lookAt: payload.lookAt || null,
        onArriveId: payload.onArriveId || null,
      })
    })
    const unsubInteract = eventBus.on(APP_EVENTS.GAME_INTERACT_NEAREST, handleInteractNearest)
    return () => {
      unsubWalk()
      unsubInteract()
    }
  }, [handleInteractNearest])

  /**
   * 60 FPS movement & interaction step (ZERO allocations)
   */
  const stepPlayer = useCallback((delta, camera, groupRef, gaitPhaseRef) => {
    if (!groupRef.current) return false
    const dt = Math.min(delta, 0.05)
    const curPos = groupRef.current.position
    const state = useStore.getState()
    const blocked = isOverlayBlockingInput()
    const isTour = state.gameMode === 'tour'

    // 1. Read manual keyboard / joystick input (disabled during Guided Tour or modals)
    let inputForward = 0
    let inputRight = 0
    if (!blocked && !isTour) {
      const k = keysRef.current
      if (k.up) inputForward += 1
      if (k.down) inputForward -= 1
      if (k.right) inputRight += 1
      if (k.left) inputRight -= 1

      if (playerState.joystick.active) {
        inputRight += playerState.joystick.x
        inputForward -= playerState.joystick.y
      }
    }

    const hasManualInput = Math.abs(inputForward) > 0.05 || Math.abs(inputRight) > 0.05
    if (hasManualInput && playerState.clickPath.length > 0) {
      clearPlayerClickPath()
    }

    const hasClickWalk = !blocked && playerState.clickPath.length > 0
    if (state.explorePose !== 'none') {
      if (hasManualInput || hasClickWalk || playerState.isJumping) {
        releaseExplorePose(state, groupRef)
      } else {
        playerState.isMoving = false
        return false
      }
    }

    let stepDist = 0
    let movedThisFrame = false
    let desiredAngle = groupRef.current.rotation.y

    if (hasManualInput) {
      // Camera-relative XZ movement
      camera.getWorldDirection(_camForward)
      _camForward.y = 0
      if (_camForward.lengthSq() < 1e-6) {
        _camForward.set(-1, 0, -1)
      }
      _camForward.normalize()
      _camRight.set(-_camForward.z, 0, _camForward.x).normalize()

      _moveDir
        .set(0, 0, 0)
        .addScaledVector(_camForward, inputForward)
        .addScaledVector(_camRight, inputRight)

      if (_moveDir.lengthSq() > 1) _moveDir.normalize()

      const speed = keysRef.current.shift ? RUN_SPEED : WALK_SPEED
      playerState.isRunning = keysRef.current.shift
      const nextX = curPos.x + _moveDir.x * speed * dt
      const nextZ = curPos.z + _moveDir.z * speed * dt

      resolveCollision(nextX, nextZ, 0.24, _collisionOut)
      const movedX = _collisionOut.x - curPos.x
      const movedZ = _collisionOut.z - curPos.z
      stepDist = Math.hypot(movedX, movedZ)

      curPos.x = _collisionOut.x
      curPos.z = _collisionOut.z
      movedThisFrame = stepDist > 0.0008
      desiredAngle = Math.atan2(_moveDir.x, _moveDir.z)
    } else if (playerState.clickPath.length > 0 && !blocked) {
      // Follow A* waypoint queue
      const wp = playerState.clickPath[0]
      const dx = wp.x - curPos.x
      const dz = wp.z - curPos.z
      const dist = Math.hypot(dx, dz)

      if (dist > 0.08) {
        const isFinalWp = playerState.clickPath.length === 1
        // Smooth arrival deceleration (Yuka-style Arrive)
        const arriveScale = isFinalWp && dist < 0.45 ? Math.max(0.45, dist / 0.45) : 1.0
        const speed = (isTour ? 2.15 : WALK_SPEED * 1.05) * arriveScale
        stepDist = Math.min(dist, speed * dt)
        const nx = curPos.x + (dx / dist) * stepDist
        const nz = curPos.z + (dz / dist) * stepDist
        resolveCollision(nx, nz, 0.22, _collisionOut)
        curPos.x = _collisionOut.x
        curPos.z = _collisionOut.z
        movedThisFrame = true
        desiredAngle = Math.atan2(dx, dz)
      } else {
        playerState.clickPath.shift()
        if (playerState.clickPath.length === 0) {
          if (playerState.pendingLookAt) {
            const lx = playerState.pendingLookAt[0] - curPos.x
            const lz = playerState.pendingLookAt[1] - curPos.z
            if (Math.hypot(lx, lz) > 0.05) {
              desiredAngle = Math.atan2(lx, lz)
              playerState.targetRotationY = desiredAngle
            }
          }
          const arriveId = playerState.pendingActionId
          clearPlayerClickPath()
          if (arriveId) {
            state.openDialogue(arriveId)
          }
        }
      }
    }

    // 2. Smooth rotation alignment
    if (movedThisFrame || playerState.clickPath.length === 0) {
      const targetAngle = movedThisFrame ? desiredAngle : playerState.targetRotationY
      if (movedThisFrame) {
        playerState.targetRotationY = desiredAngle
      }
      let angleDiff = (targetAngle - groupRef.current.rotation.y) % (Math.PI * 2)
      if (angleDiff > Math.PI) angleDiff -= Math.PI * 2
      if (angleDiff < -Math.PI) angleDiff += Math.PI * 2
      if (Math.abs(angleDiff) > 0.002) {
        groupRef.current.rotation.y += angleDiff * Math.min(1, dt * (movedThisFrame ? 13 : 8))
      }
    }

    // 3. Jump physics
    if (playerState.isJumping) {
      playerState.jumpY += playerState.jumpVel * dt
      playerState.jumpVel -= GRAVITY * dt
      if (playerState.jumpY <= 0) {
        playerState.jumpY = 0
        playerState.jumpVel = 0
        playerState.isJumping = false
        emitSound(playerState.surface === 'rug' ? 'footstepRug' : 'footstepWood')
        _footPos[0] = curPos.x
        _footPos[1] = 0.04
        _footPos[2] = curPos.z
        emitVfxBurst({
          position: _footPos,
          color: playerState.surface === 'rug' ? '#f5efe6' : '#c29b6f',
          type: 'jump',
          count: 5,
        })
      }
    }

    // 4. Surface & Footstep Audio + VFX synced to stride phase
    playerState.surface = isOnRug(curPos.x, curPos.z) ? 'rug' : 'wood'
    playerState.isMoving = movedThisFrame

    if (movedThisFrame) {
      const strideLength = 0.54
      gaitPhaseRef.current = (gaitPhaseRef.current + (stepDist / strideLength) * Math.PI * 2) % (Math.PI * 2)
      const halfStep = Math.floor(gaitPhaseRef.current / Math.PI)
      if (halfStep !== lastStepHalfRef.current && !playerState.isJumping) {
        lastStepHalfRef.current = halfStep
        emitSound(playerState.surface === 'rug' ? 'footstepRug' : 'footstepWood')
        _footPos[0] = curPos.x
        _footPos[1] = 0.03
        _footPos[2] = curPos.z
        emitVfxBurst({
          position: _footPos,
          color: playerState.surface === 'rug' ? '#ede6db' : '#b8895b',
          type: 'footstep',
          count: 3,
        })
      }
      const bounceY = playerState.isJumping ? 0 : Math.abs(Math.sin(gaitPhaseRef.current)) * 0.015
      curPos.y = 0.007 + bounceY + playerState.jumpY
    } else {
      curPos.y = THREE.MathUtils.lerp(curPos.y, 0.007 + playerState.jumpY, dt * 10)
    }

    // 5. Sync shared mutable playerState
    playerState.position.copy(curPos)
    playerState.rotationY = groupRef.current.rotation.y

    // 6. Proximity check for nearest Landmark (Explore Mode)
    if (state.gameMode === 'explore') {
      let bestId = null
      let bestDist = Infinity
      for (let i = 0; i < ROOM_LANDMARKS.length; i++) {
        const lm = ROOM_LANDMARKS[i]
        const d = Math.hypot(curPos.x - lm.pos[0], curPos.z - lm.pos[2])
        if (d <= lm.interactRadius && d < bestDist) {
          bestDist = d
          bestId = lm.id
        }
      }
      if (playerState.nearestLandmarkId !== bestId) {
        playerState.nearestLandmarkId = bestId
        state.setNearestLandmarkId(bestId)
      }

      // 7. Auto-collect nearby hidden collectibles
      const collected = state.collectedIds
      for (let i = 0; i < HIDDEN_COLLECTIBLES.length; i++) {
        const item = HIDDEN_COLLECTIBLES[i]
        if (collected.includes(item.id)) continue
        const d = Math.hypot(curPos.x - item.pos[0], curPos.z - item.pos[2])
        if (d < 0.62) {
          state.collectItem(item.id)
        }
      }
    } else if (playerState.nearestLandmarkId !== null) {
      playerState.nearestLandmarkId = null
      state.setNearestLandmarkId(null)
    }

    return movedThisFrame
  }, [])

  return { stepPlayer }
}
