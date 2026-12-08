import * as THREE from 'three'

/**
 * playerState - Shared mutable 60 FPS state bridge
 *
 * Keeps high-frequency frame updates (position, velocity, rotation, click-to-walk queue,
 * joystick input, radar pulse timing) out of React/Zustand so PixelPerson, CameraController,
 * GameVFX, ExplorerSenseFX, and RoomMinimap communicate at 60 FPS with ZERO re-renders.
 */
export function isOnRug(x, z) {
  return x >= -1.6 && x <= 1.6 && z >= -1.0 && z <= 1.6
}

export const playerState = {
  position: new THREE.Vector3(0.95, 0.007, 1.35),
  rotationY: 0.15,
  targetRotationY: 0.15,
  velocity: new THREE.Vector3(0, 0, 0),
  isMoving: false,
  isRunning: false,
  isJumping: false,
  jumpY: 0,
  jumpVel: 0,
  surface: 'rug', // 'rug' | 'wood'
  clickPath: [], // Array of { x, z } world waypoints from A*
  clickTarget: null, // { x, z, timestamp } for floor ripple VFX
  pendingLookAt: null, // Optional { x, z } to face upon arrival
  pendingActionId: null, // Optional landmark ID to open/interact upon arrival
  joystick: { x: 0, y: 0, active: false },
  nearestLandmarkId: null,
  nearestCollectibleId: null,
  radarPulseTime: -10,
  lastClickRippleTime: -10,
  catPos: new THREE.Vector3(0.3, 0.007, 0.5),
  catMode: 'sleep', // 'sleep' | 'follow' | 'chase' | 'petted'
  yarnPos: new THREE.Vector3(0.85, 0.075, -0.15),
  yarnSpeed: 0,
  laserActive: false,
  laserPos: new THREE.Vector3(0.2, 0.02, 0.4),
}

export function setPlayerClickPath(path, targetPos = null, options = {}) {
  playerState.clickPath = Array.isArray(path) ? path : []
  if (targetPos) {
    playerState.clickTarget = {
      x: targetPos.x,
      z: targetPos.z,
      timestamp: typeof performance !== 'undefined' ? performance.now() : Date.now(),
    }
    playerState.lastClickRippleTime = typeof performance !== 'undefined' ? performance.now() / 1000 : 0
  }
  playerState.pendingLookAt = options.lookAt || null
  playerState.pendingActionId = options.onArriveId || null
}

export function clearPlayerClickPath() {
  playerState.clickPath = []
  playerState.pendingLookAt = null
  playerState.pendingActionId = null
}

export function triggerRadarPulse() {
  playerState.radarPulseTime = typeof performance !== 'undefined' ? performance.now() / 1000 : 0
}

export default playerState
