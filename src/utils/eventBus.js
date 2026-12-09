/**
 * AppEventBus - Lightweight Pub-Sub Event Bus Pattern
 * 
 * Decouples cross-cutting concerns (audio effects, analytics tracking, notifications)
 * from UI and Store state management.
 */

class EventBus {
  constructor() {
    this.listeners = new Map()
  }

  /**
   * Subscribe to an event
   * @param {string} event - Event name (e.g. 'AUDIO:PLAY', 'ANALYTICS:TRACK')
   * @param {Function} callback - Event handler
   * @returns {Function} Unsubscribe function
   */
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event).add(callback)

    return () => this.off(event, callback)
  }

  /**
   * Unsubscribe from an event
   * @param {string} event - Event name
   * @param {Function} callback - Event handler to remove
   */
  off(event, callback) {
    const handlers = this.listeners.get(event)
    if (handlers) {
      handlers.delete(callback)
      if (handlers.size === 0) {
        this.listeners.delete(event)
      }
    }
  }

  /**
   * Emit an event to all subscribers
   * @param {string} event - Event name
   * @param {*} data - Payload passed to subscribers
   */
  emit(event, data) {
    const handlers = this.listeners.get(event)
    if (handlers) {
      handlers.forEach((cb) => {
        try {
          cb(data)
        } catch (err) {
          console.error(`[EventBus] Error in handler for "${event}":`, err)
        }
      })
    }
  }

  /**
   * Remove all listeners
   */
  clear() {
    this.listeners.clear()
  }
}

export const eventBus = new EventBus()

// Standard Event Type Constants
export const APP_EVENTS = {
  AUDIO_PLAY: 'AUDIO:PLAY',
  ANALYTICS_TRACK: 'ANALYTICS:TRACK',
  TOAST_SHOW: 'TOAST:SHOW',
  GAME_VFX_BURST: 'GAME:VFX_BURST',
  GAME_RADAR_PULSE: 'GAME:RADAR_PULSE',
  GAME_INTERACT_NEAREST: 'GAME:INTERACT_NEAREST',
  GAME_WALK_TO: 'GAME:WALK_TO',
  PHOTO_CAPTURE_REQUEST: 'photo:capture_request',
  GUESTBOOK_UPDATED: 'guestbook:updated',
  SOCIAL_EMOTE: 'social:emote',
  SOCIAL_COOP_SPARK: 'social:coop_spark',
  SOCIAL_VISITOR_SELECT: 'social:visitor_select',
  RADIO_SYNC: 'radio:sync',
  COMMUNITY_PHOTOS_UPDATED: 'community:photos_updated',
  BBS_CHAT_MESSAGE: 'social:bbs_chat',
  OS_OPEN_APP: 'os:open_app',
}

/**
 * Convenience helper to emit audio sound playback
 * @param {string} soundName
 */
export const emitSound = (soundName) => {
  eventBus.emit(APP_EVENTS.AUDIO_PLAY, soundName)
}

/**
 * Convenience helper to emit analytics tracking
 * @param {string} eventName
 * @param {object} [properties]
 */
export const emitAnalytics = (eventName, properties) => {
  eventBus.emit(APP_EVENTS.ANALYTICS_TRACK, { name: eventName, properties })
}

/**
 * Emit a pooled 3D VFX particle burst
 * @param {{ position: number[], color?: string, type?: string, count?: number }} payload
 */
export const emitVfxBurst = (payload) => {
  eventBus.emit(APP_EVENTS.GAME_VFX_BURST, payload)
}

/**
 * Emit Explorer Sense radar pulse event
 */
export const emitRadarPulse = () => {
  eventBus.emit(APP_EVENTS.GAME_RADAR_PULSE)
}

/**
 * Command the character to walk to a room coordinate via A* pathfinding
 * @param {{ x: number, z: number, lookAt?: number[], onArriveId?: string }} payload
 */
export const emitGameWalkTo = (payload) => {
  eventBus.emit(APP_EVENTS.GAME_WALK_TO, payload)
}

let _pendingOSAppId = null

/**
 * Request PortfolioOS to open or focus a specific desktop app (works even on cold start).
 * @param {string} appId
 */
export const requestOSApp = (appId) => {
  if (!appId) return
  _pendingOSAppId = appId
  eventBus.emit(APP_EVENTS.OS_OPEN_APP, appId)
}

/**
 * Consume any queued PortfolioOS app launch request once PortfolioOSDesktop mounts.
 * @returns {string | null}
 */
export const consumePendingOSApp = () => {
  const next = _pendingOSAppId
  _pendingOSAppId = null
  return next
}

export default eventBus

