import { supabase, isSupabaseConfigured } from './supabaseClient'
import { getOrCreateVisitorId, getVisitorName } from './dataService'
import { eventBus, APP_EVENTS } from '../utils/eventBus'

const CHANNEL_NAME = import.meta.env.VITE_SUPABASE_REALTIME_CHANNEL || 'pixel-room-lobby'
const COOP_EMOTES = new Set(['👋', '❤️', '✨'])

// Module-level zero-allocation peer state cache read at 60 FPS by GhostVisitors
export const remoteGhosts = new Map()
export const recentChatMessages = []

class RealtimeService {
  constructor() {
    this.channel = null
    this.status = 'local' // 'local' | 'connecting' | 'live'
    this.onlineCount = 1
    this.lastMoveSentAt = 0
    this.lastPresenceAt = 0
    this.lastCoopAt = 0
    this.lastSelfEmote = { emoji: null, at: 0, x: 0, z: 0 }
    this.statusListeners = new Set()
    this.countListeners = new Set()
    this.peerListeners = new Set()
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

  _notifyPeers() {
    const list = Array.from(remoteGhosts.values())
    this.peerListeners.forEach((cb) => {
      try {
        cb(list)
      } catch {}
    })
  }

  _createGhostFromMeta(id, meta = {}) {
    return {
      id,
      x: typeof meta.x === 'number' ? meta.x : 0.95,
      z: typeof meta.z === 'number' ? meta.z : 1.35,
      targetX: typeof meta.x === 'number' ? meta.x : 0.95,
      targetZ: typeof meta.z === 'number' ? meta.z : 1.35,
      rotY: typeof meta.rotY === 'number' ? meta.rotY : 0,
      targetRotY: typeof meta.rotY === 'number' ? meta.rotY : 0,
      flannel: meta.flannel || 'navy',
      accessory: meta.accessory || 'none',
      pose: meta.pose || 'none',
      xp: Number(meta.xp) || 0,
      relicsCount: Number(meta.relicsCount) || 0,
      bestSpeedrunMs: typeof meta.bestSpeedrunMs === 'number' ? meta.bestSpeedrunMs : null,
      name: meta.name || 'Explorer',
      emote: null,
      emoteUntil: 0,
      emoteAt: 0,
      lastSeen: Date.now(),
    }
  }

  connect({ onStatusChange, onOnlineCountChange, onPeersChange } = {}) {
    if (typeof onStatusChange === 'function') this.statusListeners.add(onStatusChange)
    if (typeof onOnlineCountChange === 'function') this.countListeners.add(onOnlineCountChange)
    if (typeof onPeersChange === 'function') this.peerListeners.add(onPeersChange)

    if (!isSupabaseConfigured() || !supabase) {
      this._notifyStatus('local')
      this._notifyCount(1)
      onPeersChange?.(Array.from(remoteGhosts.values()))
      return () => {
        if (onStatusChange) this.statusListeners.delete(onStatusChange)
        if (onOnlineCountChange) this.countListeners.delete(onOnlineCountChange)
        if (onPeersChange) this.peerListeners.delete(onPeersChange)
      }
    }

    if (this.channel) {
      onStatusChange?.(this.status)
      onOnlineCountChange?.(this.onlineCount)
      onPeersChange?.(Array.from(remoteGhosts.values()))
      return () => {
        if (onStatusChange) this.statusListeners.delete(onStatusChange)
        if (onOnlineCountChange) this.countListeners.delete(onOnlineCountChange)
        if (onPeersChange) this.peerListeners.delete(onPeersChange)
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

        // Seed or enrich peers from presence state
        activeIds.forEach((id) => {
          if (id === selfId) return
          const meta = presenceState[id]?.[0] || {}
          const existing = remoteGhosts.get(id)
          if (!existing) {
            remoteGhosts.set(id, this._createGhostFromMeta(id, meta))
          } else {
            if (meta.name) existing.name = meta.name
            if (meta.flannel) existing.flannel = meta.flannel
            if (meta.accessory) existing.accessory = meta.accessory
            if (typeof meta.xp === 'number') existing.xp = meta.xp
            if (typeof meta.relicsCount === 'number') existing.relicsCount = meta.relicsCount
            if (typeof meta.bestSpeedrunMs === 'number') existing.bestSpeedrunMs = meta.bestSpeedrunMs
          }
        })

        this._notifyPeers()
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
          existing.pose = payload.pose || existing.pose
          if (typeof payload.xp === 'number') existing.xp = payload.xp
          if (typeof payload.relicsCount === 'number') existing.relicsCount = payload.relicsCount
          if (typeof payload.bestSpeedrunMs === 'number') {
            existing.bestSpeedrunMs = payload.bestSpeedrunMs
          }
          existing.name = payload.name || existing.name
          existing.lastSeen = Date.now()
        } else {
          remoteGhosts.set(payload.id, this._createGhostFromMeta(payload.id, payload))
          this._notifyPeers()
        }
      })
      .on('broadcast', { event: 'emote' }, ({ payload }) => {
        if (!payload || !payload.id || payload.id === selfId) return
        const ghost = remoteGhosts.get(payload.id)
        const now = Date.now()
        if (ghost) {
          ghost.emote = payload.emoji
          ghost.emoteUntil = now + 2600
          ghost.emoteAt = now

          const selfEmote = this.lastSelfEmote
          if (
            now - selfEmote.at <= 3200 &&
            COOP_EMOTES.has(selfEmote.emoji) &&
            COOP_EMOTES.has(payload.emoji) &&
            Math.hypot(ghost.x - selfEmote.x, ghost.z - selfEmote.z) <= 1.45 &&
            now - this.lastCoopAt > 4000
          ) {
            this.broadcastCoopSpark({
              partnerId: ghost.id,
              partnerName: ghost.name,
              x: (selfEmote.x + ghost.x) / 2,
              z: (selfEmote.z + ghost.z) / 2,
              emoji: payload.emoji,
            })
          }
        }
      })
      .on('broadcast', { event: 'coop_spark' }, ({ payload }) => {
        if (!payload) return
        const now = Date.now()
        if (now - this.lastCoopAt > 2000) {
          this.lastCoopAt = now
          eventBus.emit(APP_EVENTS.SOCIAL_COOP_SPARK, payload)
        }
      })
      .on('broadcast', { event: 'greet' }, ({ payload }) => {
        if (!payload || payload.targetId !== selfId) return
        const sender = remoteGhosts.get(payload.fromId)
        if (sender) {
          sender.emote = payload.emoji || '👋'
          sender.emoteUntil = Date.now() + 2600
          sender.emoteAt = Date.now()
        }
        eventBus.emit(APP_EVENTS.AUDIO_PLAY, 'charHappy')
      })
      .on('broadcast', { event: 'radio_sync' }, ({ payload }) => {
        if (!payload || payload.id === selfId) return
        eventBus.emit(APP_EVENTS.RADIO_SYNC, payload)
      })
      .on('broadcast', { event: 'bbs_chat' }, ({ payload }) => {
        if (!payload || !payload.text || payload.fromId === selfId) return
        const msg = {
          id: payload.id || `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          author: String(payload.author || 'Explorer').slice(0, 24),
          text: String(payload.text).slice(0, 180),
          at: Number(payload.at) || Date.now(),
          isSelf: false,
        }
        recentChatMessages.push(msg)
        if (recentChatMessages.length > 40) recentChatMessages.shift()
        eventBus.emit(APP_EVENTS.BBS_CHAT_MESSAGE, msg)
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
      if (onPeersChange) this.peerListeners.delete(onPeersChange)
      if (this.statusListeners.size === 0 && this.peerListeners.size === 0 && this.channel) {
        try {
          supabase.removeChannel(this.channel)
        } catch {}
        this.channel = null
        remoteGhosts.clear()
      }
    }
  }

  updatePresence(meta = {}) {
    if (!this.channel || this.status !== 'live') return
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    if (now - this.lastPresenceAt < 1500) return
    this.lastPresenceAt = now

    this.channel
      .track({
        id: getOrCreateVisitorId(),
        name: getVisitorName(),
        ...meta,
        updatedAt: Date.now(),
      })
      .catch(() => {})
  }

  broadcastMove({
    x,
    z,
    rotY,
    flannel,
    accessory,
    pose = 'none',
    xp = 0,
    relicsCount = 0,
    bestSpeedrunMs = null,
  }) {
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
          pose,
          xp,
          relicsCount,
          bestSpeedrunMs,
        },
      })
      .catch(() => {})
  }

  broadcastCoopSpark(payload) {
    this.lastCoopAt = Date.now()
    eventBus.emit(APP_EVENTS.SOCIAL_COOP_SPARK, payload)
    if (!this.channel || this.status !== 'live') return

    this.channel
      .send({
        type: 'broadcast',
        event: 'coop_spark',
        payload,
      })
      .catch(() => {})
  }

  broadcastEmote(emoji, x = 0, z = 0) {
    const now = Date.now()
    this.lastSelfEmote = { emoji, at: now, x, z }
    eventBus.emit(APP_EVENTS.SOCIAL_EMOTE, { emoji, x, z, isSelf: true })

    if (COOP_EMOTES.has(emoji) && now - this.lastCoopAt > 4000) {
      for (const ghost of remoteGhosts.values()) {
        if (
          now - ghost.emoteAt <= 3200 &&
          COOP_EMOTES.has(ghost.emote) &&
          Math.hypot(ghost.x - x, ghost.z - z) <= 1.45
        ) {
          this.broadcastCoopSpark({
            partnerId: ghost.id,
            partnerName: ghost.name,
            x: (x + ghost.x) / 2,
            z: (z + ghost.z) / 2,
            emoji,
          })
          break
        }
      }
    }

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

  sendGreet(targetId, emoji = '👋', x = 0, z = 0) {
    this.broadcastEmote(emoji, x, z)
    if (!this.channel || this.status !== 'live' || !targetId) return

    this.channel
      .send({
        type: 'broadcast',
        event: 'greet',
        payload: {
          fromId: getOrCreateVisitorId(),
          fromName: getVisitorName(),
          targetId,
          emoji,
        },
      })
      .catch(() => {})
  }

  broadcastRadioState({ trackIndex, currentTime, isPlaying }) {
    if (!this.channel || this.status !== 'live') return

    this.channel
      .send({
        type: 'broadcast',
        event: 'radio_sync',
        payload: {
          id: getOrCreateVisitorId(),
          name: getVisitorName(),
          trackIndex,
          currentTime: Number(currentTime) || 0,
          isPlaying: Boolean(isPlaying),
          sentAt: Date.now(),
        },
      })
      .catch(() => {})
  }

  broadcastChatMessage(rawText) {
    const cleanText = String(rawText || '').trim().slice(0, 180)
    if (!cleanText) return null

    const msg = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      fromId: getOrCreateVisitorId(),
      author: getVisitorName(),
      text: cleanText,
      at: Date.now(),
      isSelf: true,
    }
    recentChatMessages.push(msg)
    if (recentChatMessages.length > 40) recentChatMessages.shift()
    eventBus.emit(APP_EVENTS.BBS_CHAT_MESSAGE, msg)

    if (this.channel && this.status === 'live') {
      this.channel
        .send({
          type: 'broadcast',
          event: 'bbs_chat',
          payload: msg,
        })
        .catch(() => {})
    }
    return msg
  }
}

export const realtimeService = new RealtimeService()
export default realtimeService
