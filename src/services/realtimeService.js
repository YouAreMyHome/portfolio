import { supabase, isSupabaseConfigured } from './supabaseClient'
import { getOrCreateVisitorId, getVisitorName } from './dataService'
import { eventBus, APP_EVENTS } from '../utils/eventBus'

const CHANNEL_NAME = import.meta.env.VITE_SUPABASE_REALTIME_CHANNEL || 'pixel-room-lobby'

// Module-level zero-allocation peer state cache read at 60 FPS by GhostVisitors
export const remoteGhosts = new Map()

class RealtimeService {
  constructor() {
    this.channel = null
    this.status = 'local' // 'local' | 'connecting' | 'live'
    this.onlineCount = 1
    this.lastMoveSentAt = 0
    this.statusListeners = new Set()
    this.countListeners = new Set()
  }

  _notifyStatus(status) {
    this.status = status
    this.statusListeners.forEach((cb) => {
      try {
        cb(status)
      } catch {}
    })
  }

  _notifyCount(count) {
    this.onlineCount = Math.max(1, count)
    this.countListeners.forEach((cb) => {
      try {
        cb(this.onlineCount)
      } catch {}
    })
  }

  connect({ onStatusChange, onOnlineCountChange } = {}) {
    if (typeof onStatusChange === 'function') this.statusListeners.add(onStatusChange)
    if (typeof onOnlineCountChange === 'function') this.countListeners.add(onOnlineCountChange)

    if (!isSupabaseConfigured() || !supabase) {
      this._notifyStatus('local')
      this._notifyCount(1)
      return () => {
        if (onStatusChange) this.statusListeners.delete(onStatusChange)
        if (onOnlineCountChange) this.countListeners.delete(onOnlineCountChange)
      }
    }

    if (this.channel) {
      onStatusChange?.(this.status)
      onOnlineCountChange?.(this.onlineCount)
      return () => {
        if (onStatusChange) this.statusListeners.delete(onStatusChange)
        if (onOnlineCountChange) this.countListeners.delete(onOnlineCountChange)
      }
    }

    const selfId = getOrCreateVisitorId()
    const selfName = getVisitorName()
    this._notifyStatus('connecting')

    const channel = supabase.channel(CHANNEL_NAME, {
      config: {
        presence: { key: selfId },
        broadcast: { self: false },
      },
    })

    channel
      .on('presence', { event: 'sync' }, () => {
        const presenceState = channel.presenceState() || {}
        const activeIds = Object.keys(presenceState)
        this._notifyCount(activeIds.length || 1)

        // Remove ghosts no longer present in room
        for (const existingId of remoteGhosts.keys()) {
          if (!presenceState[existingId]) {
            remoteGhosts.delete(existingId)
          }
        }

        // Seed newly joined peers if not yet moved
        activeIds.forEach((id) => {
          if (id === selfId || remoteGhosts.has(id)) return
          const meta = presenceState[id]?.[0] || {}
          remoteGhosts.set(id, {
            id,
            x: typeof meta.x === 'number' ? meta.x : 0.95,
            z: typeof meta.z === 'number' ? meta.z : 1.35,
            targetX: typeof meta.x === 'number' ? meta.x : 0.95,
            targetZ: typeof meta.z === 'number' ? meta.z : 1.35,
            rotY: 0,
            targetRotY: 0,
            flannel: meta.flannel || 'navy',
            accessory: meta.accessory || 'none',
            name: meta.name || 'Explorer',
            emote: null,
            emoteUntil: 0,
            lastSeen: Date.now(),
          })
        })
      })
      .on('broadcast', { event: 'move' }, ({ payload }) => {
        if (!payload || !payload.id || payload.id === selfId) return
        const existing = remoteGhosts.get(payload.id)
        if (existing) {
          existing.targetX = typeof payload.x === 'number' ? payload.x : existing.targetX
          existing.targetZ = typeof payload.z === 'number' ? payload.z : existing.targetZ
          existing.targetRotY = typeof payload.rotY === 'number' ? payload.rotY : existing.targetRotY
          existing.flannel = payload.flannel || existing.flannel
          existing.accessory = payload.accessory || existing.accessory
          existing.name = payload.name || existing.name
          existing.lastSeen = Date.now()
        } else {
          remoteGhosts.set(payload.id, {
            id: payload.id,
            x: payload.x ?? 0.95,
            z: payload.z ?? 1.35,
            targetX: payload.x ?? 0.95,
            targetZ: payload.z ?? 1.35,
            rotY: payload.rotY ?? 0,
            targetRotY: payload.rotY ?? 0,
            flannel: payload.flannel || 'navy',
            accessory: payload.accessory || 'none',
            name: payload.name || 'Explorer',
            emote: null,
            emoteUntil: 0,
            lastSeen: Date.now(),
          })
        }
      })
      .on('broadcast', { event: 'emote' }, ({ payload }) => {
        if (!payload || !payload.id || payload.id === selfId) return
        const ghost = remoteGhosts.get(payload.id)
        if (ghost) {
          ghost.emote = payload.emoji
          ghost.emoteUntil = Date.now() + 2600
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          this._notifyStatus('live')
          channel
            .track({
              id: selfId,
              name: selfName,
              x: 0.95,
              z: 1.35,
              joinedAt: Date.now(),
            })
            .catch(() => {})
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          this._notifyStatus('local')
        }
      })

    this.channel = channel

    return () => {
      if (onStatusChange) this.statusListeners.delete(onStatusChange)
      if (onOnlineCountChange) this.countListeners.delete(onOnlineCountChange)
      if (this.statusListeners.size === 0 && this.channel) {
        try {
          supabase.removeChannel(this.channel)
        } catch {}
        this.channel = null
        remoteGhosts.clear()
      }
    }
  }

  broadcastMove({ x, z, rotY, flannel, accessory }) {
    if (!this.channel || this.status !== 'live') return
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    if (now - this.lastMoveSentAt < 100) return // 10 Hz throttle
    this.lastMoveSentAt = now

    this.channel
      .send({
        type: 'broadcast',
        event: 'move',
        payload: {
          id: getOrCreateVisitorId(),
          name: getVisitorName(),
          x: Number(x.toFixed(2)),
          z: Number(z.toFixed(2)),
          rotY: Number(rotY.toFixed(2)),
          flannel,
          accessory,
        },
      })
      .catch(() => {})
  }

  broadcastEmote(emoji, x = 0, z = 0) {
    eventBus.emit(APP_EVENTS.SOCIAL_EMOTE, { emoji, x, z, isSelf: true })
    if (!this.channel || this.status !== 'live') return

    this.channel
      .send({
        type: 'broadcast',
        event: 'emote',
        payload: {
          id: getOrCreateVisitorId(),
          emoji,
          x,
          z,
        },
      })
      .catch(() => {})
  }
}

export const realtimeService = new RealtimeService()
export default realtimeService
