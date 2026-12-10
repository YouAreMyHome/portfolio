import { useCallback, useEffect, useRef } from 'react'
import { create } from 'zustand'

/**
 * Sound Effects System
 * Uses Web Audio API for low-latency playback
 */

// Sound store for global mute control
export const useSoundStore = create((set) => ({
  isMuted: false,
  volume: 0.5,
  toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
  setVolume: (volume) => set({ volume: Math.max(0, Math.min(1, volume)) }),
}))

// Audio context singleton
let audioContext = null

export const getAudioContext = () => {
  if (!audioContext) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) {
        console.warn('AudioContext not supported in this browser')
        return null
      }
      audioContext = new AudioCtx()
    } catch (error) {
      console.warn('Failed to initialize AudioContext:', error)
      return null
    }
  }
  return audioContext
}

// Resume audio context on user interaction (required by browsers)
export const resumeAudioContext = () => {
  try {
    const ctx = getAudioContext()
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(err => console.warn('Failed to resume AudioContext:', err))
    }
  } catch (error) {
    console.warn('Error resuming AudioContext:', error)
  }
}

// Sound generators using Web Audio API (no external files needed!)
const soundGenerators = {
  // Click sound - short blip
  click: (ctx, volume) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    
    osc.type = 'sine'
    osc.frequency.setValueAtTime(800, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.1)
    
    gain.gain.setValueAtTime(volume * 0.3, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)
    
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.1)
  },
  
  // Hover sound - subtle tick
  hover: (ctx, volume) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    
    osc.type = 'sine'
    osc.frequency.setValueAtTime(1200, ctx.currentTime)
    
    gain.gain.setValueAtTime(volume * 0.1, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05)
    
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.05)
  },
  
  // Panel open - ascending chime
  panelOpen: (ctx, volume) => {
    const notes = [523, 659, 784] // C5, E5, G5
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime)
      
      const startTime = ctx.currentTime + i * 0.08
      gain.gain.setValueAtTime(0, startTime)
      gain.gain.linearRampToValueAtTime(volume * 0.2, startTime + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.2)
      
      osc.start(startTime)
      osc.stop(startTime + 0.2)
    })
  },
  
  // Panel close - descending
  panelClose: (ctx, volume) => {
    const notes = [784, 659, 523] // G5, E5, C5
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime)
      
      const startTime = ctx.currentTime + i * 0.06
      gain.gain.setValueAtTime(0, startTime)
      gain.gain.linearRampToValueAtTime(volume * 0.15, startTime + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.15)
      
      osc.start(startTime)
      osc.stop(startTime + 0.15)
    })
  },
  
  // Day mode - bright sound
  dayMode: (ctx, volume) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    
    osc.type = 'sine'
    osc.frequency.setValueAtTime(440, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15)
    
    gain.gain.setValueAtTime(volume * 0.25, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3)
    
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.3)
  },
  
  // Night mode - softer, lower sound
  nightMode: (ctx, volume) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    
    osc.type = 'sine'
    osc.frequency.setValueAtTime(440, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.2)
    
    gain.gain.setValueAtTime(volume * 0.2, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4)
    
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.4)
  },
  
  // Cat meow - synthesized meow
  meow: (ctx, volume) => {
    // Main "meow" tone
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    
    osc.type = 'sine'
    // Meow frequency contour
    osc.frequency.setValueAtTime(700, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(500, ctx.currentTime + 0.1)
    osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.2)
    osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.4)
    
    gain.gain.setValueAtTime(volume * 0.3, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(volume * 0.4, ctx.currentTime + 0.15)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4)
    
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.4)
  },
  
  // Easter egg - celebration fanfare
  easterEgg: (ctx, volume) => {
    const melody = [523, 659, 784, 1047] // C5, E5, G5, C6
    melody.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      
      osc.type = 'square'
      osc.frequency.setValueAtTime(freq, ctx.currentTime)
      
      const startTime = ctx.currentTime + i * 0.1
      gain.gain.setValueAtTime(0, startTime)
      gain.gain.linearRampToValueAtTime(volume * 0.15, startTime + 0.02)
      gain.gain.setValueAtTime(volume * 0.15, startTime + 0.08)
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.25)
      
      osc.start(startTime)
      osc.stop(startTime + 0.25)
    })
  },
  
  // Success sound
  success: (ctx, volume) => {
    const notes = [523, 784] // C5, G5
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime)
      
      const startTime = ctx.currentTime + i * 0.1
      gain.gain.setValueAtTime(volume * 0.25, startTime)
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.2)
      
      osc.start(startTime)
      osc.stop(startTime + 0.2)
    })
  },
  
  // Character - bubble pop
  charPop: (ctx, volume) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.setValueAtTime(200, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.08)
    gain.gain.setValueAtTime(volume * 0.25, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.08)
  },

  // Character - happy ding
  charHappy: (ctx, volume) => {
    ;[880, 1100].forEach((freq) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime)
      gain.gain.setValueAtTime(volume * 0.18, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15)
      osc.start(ctx.currentTime)
      osc.stop(ctx.currentTime + 0.15)
    })
  },

  // Character - angry buzz
  charAngry: (ctx, volume) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = 'square'
    osc.frequency.setValueAtTime(120, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.2)
    gain.gain.setValueAtTime(volume * 0.20, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.2)
  },

  // Character - shy hmm
  charShy: (ctx, volume) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.setValueAtTime(300, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.2)
    gain.gain.setValueAtTime(volume * 0.12, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.2)
  },

  // Character - tired sigh
  charTired: (ctx, volume) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.setValueAtTime(250, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.3)
    gain.gain.setValueAtTime(volume * 0.15, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(volume * 0.08, ctx.currentTime + 0.15)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.3)
  },

  // Whoosh - for transitions
  whoosh: (ctx, volume) => {
    const bufferSize = ctx.sampleRate * 0.2
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize)
    }
    
    const source = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    
    source.buffer = buffer
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(1000, ctx.currentTime)
    filter.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.2)
    filter.Q.value = 1
    
    source.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    
    gain.gain.setValueAtTime(volume * 0.3, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2)
    
    source.start(ctx.currentTime)
    source.stop(ctx.currentTime + 0.2)
  },

  // Footstep on hardwood floor
  footstepWood: (ctx, volume) => {
    const bufferSize = Math.floor(ctx.sampleRate * 0.045)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28))
    }
    const source = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()

    source.buffer = buffer
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(240 + Math.random() * 70, ctx.currentTime)
    filter.Q.value = 1.6

    source.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)

    gain.gain.setValueAtTime(volume * 0.16, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045)

    source.start(ctx.currentTime)
    source.stop(ctx.currentTime + 0.045)
  },

  // Footstep on woven Japandi rug
  footstepRug: (ctx, volume) => {
    const bufferSize = Math.floor(ctx.sampleRate * 0.055)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35))
    }
    const source = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()

    source.buffer = buffer
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(175 + Math.random() * 40, ctx.currentTime)

    source.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)

    gain.gain.setValueAtTime(volume * 0.13, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.055)

    source.start(ctx.currentTime)
    source.stop(ctx.currentTime + 0.055)
  },

  // Light jump chirp
  jump: (ctx, volume) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.type = 'sine'
    osc.frequency.setValueAtTime(240, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(520, ctx.currentTime + 0.09)

    gain.gain.setValueAtTime(volume * 0.18, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)

    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.1)
  },

  // Discovery arpeggio
  discover: (ctx, volume) => {
    const notes = [523.25, 659.25, 783.99, 1174.66]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.07)
      const start = ctx.currentTime + i * 0.07
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(volume * 0.22, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.26)
      osc.start(start)
      osc.stop(start + 0.26)
    })
  },

  // Collectible sparkle chime
  collect: (ctx, volume) => {
    const notes = [783.99, 987.77, 1174.66, 1567.98]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.055)
      const start = ctx.currentTime + i * 0.055
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(volume * 0.24, start + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22)
      osc.start(start)
      osc.stop(start + 0.22)
    })
  },

  // RPG Quest fanfare
  questComplete: (ctx, volume) => {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.085)
      const start = ctx.currentTime + i * 0.085
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(volume * 0.25, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35)
      osc.start(start)
      osc.stop(start + 0.35)
    })
  },

  // Explorer Sense sonar ping
  radarPing: (ctx, volume) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.setValueAtTime(520, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(920, ctx.currentTime + 0.28)
    gain.gain.setValueAtTime(volume * 0.22, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.42)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.42)
  },

  // Soft RPG typewriter blip
  dialogueBlip: (ctx, volume) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(590 + Math.random() * 90, ctx.currentTime)
    gain.gain.setValueAtTime(volume * 0.06, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.03)
  },

  // Shimmering crystal swell when a Story Shard awakens
  shardAwaken: (ctx, volume) => {
    const notes = [659.25, 987.77, 1318.51]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.09)
      const start = ctx.currentTime + i * 0.09
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(volume * 0.24, start + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42)
      osc.start(start)
      osc.stop(start + 0.42)
    })
  },

  // Lush harp cascade when absorbing a Story Shard
  shardCollect: (ctx, volume) => {
    const notes = [523.25, 783.99, 987.77, 1174.66, 1567.98]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.065)
      const start = ctx.currentTime + i * 0.065
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(volume * 0.26, start + 0.025)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.48)
      osc.start(start)
      osc.stop(start + 0.48)
    })
  },

  // Celestial awakening progression when all 4 Story Shards unite
  awakeningFinale: (ctx, volume) => {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.09)
      const start = ctx.currentTime + i * 0.09
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(volume * 0.26, start + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.75)
      osc.start(start)
      osc.stop(start + 0.75)
    })
  },

  // Delicate firefly chime
  fireflyChime: (ctx, volume) => {
    const notes = [1318.51, 1760.0]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.06)
      const start = ctx.currentTime + i * 0.06
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(volume * 0.16, start + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24)
      osc.start(start)
      osc.stop(start + 0.24)
    })
  },

  // Cabinet wooden drawer slide
  drawerSlide: (ctx, volume) => {
    const duration = 0.18
    const bufferSize = Math.floor(ctx.sampleRate * duration)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI)
      data[i] = (Math.random() * 2 - 1) * env * 0.8
    }
    const source = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    source.buffer = buffer
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(320, ctx.currentTime)
    filter.frequency.linearRampToValueAtTime(520, ctx.currentTime + duration)
    filter.Q.value = 1.4
    source.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    gain.gain.setValueAtTime(volume * 0.2, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
    source.start(ctx.currentTime)
    source.stop(ctx.currentTime + duration)
  },

  // Airy leaf rustle & subtle water droplet
  plantRustle: (ctx, volume) => {
    const duration = 0.14
    const bufferSize = Math.floor(ctx.sampleRate * duration)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI)
      data[i] = (Math.random() * 2 - 1) * env
    }
    const source = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    source.buffer = buffer
    filter.type = 'highpass'
    filter.frequency.setValueAtTime(1400, ctx.currentTime)
    source.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    gain.gain.setValueAtTime(volume * 0.14, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
    source.start(ctx.currentTime)
    source.stop(ctx.currentTime + duration)

    // Subtle droplet blip
    const osc = ctx.createOscillator()
    const dropGain = ctx.createGain()
    osc.connect(dropGain)
    dropGain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.setValueAtTime(720, ctx.currentTime + 0.04)
    osc.frequency.exponentialRampToValueAtTime(1120, ctx.currentTime + 0.11)
    dropGain.gain.setValueAtTime(0.0001, ctx.currentTime)
    dropGain.gain.linearRampToValueAtTime(volume * 0.12, ctx.currentTime + 0.05)
    dropGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12)
    osc.start(ctx.currentTime + 0.04)
    osc.stop(ctx.currentTime + 0.12)
  },

  // Soft playful ball bounce thump
  ballBounce: (ctx, volume) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.setValueAtTime(190, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.075)
    gain.gain.setValueAtTime(volume * 0.2, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.08)
  },

  // Gentle cat purr resonance
  catPurr: (ctx, volume) => {
    const duration = 0.26
    const osc = ctx.createOscillator()
    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    const gain = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(75, ctx.currentTime)

    lfo.type = 'sine'
    lfo.frequency.setValueAtTime(24, ctx.currentTime)
    lfoGain.gain.setValueAtTime(volume * 0.08, ctx.currentTime)

    gain.gain.setValueAtTime(volume * 0.14, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)

    lfo.connect(lfoGain)
    lfoGain.connect(gain.gain)
    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(ctx.currentTime)
    lfo.start(ctx.currentTime)
    osc.stop(ctx.currentTime + duration)
    lfo.stop(ctx.currentTime + duration)
  },

  // Crisp mechanical light switch snap
  switchClick: (ctx, volume) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.type = 'square'
    osc.frequency.setValueAtTime(1600, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + 0.03)
    gain.gain.setValueAtTime(volume * 0.14, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.032)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.032)
  },

  // Delicate wooden wall-clock tick
  clockTick: (ctx, volume) => {
    const duration = 0.025
    const bufferSize = Math.floor(ctx.sampleRate * duration)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.22))
    }
    const source = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    source.buffer = buffer
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(1800, ctx.currentTime)
    filter.Q.value = 3.2
    source.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    gain.gain.setValueAtTime(volume * 0.1, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
    source.start(ctx.currentTime)
    source.stop(ctx.currentTime + duration)
  },

  // Sliding glass patio door & gentle night breeze
  doorSlide: (ctx, volume) => {
    const duration = 0.34
    const bufferSize = Math.floor(ctx.sampleRate * duration)
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI)
      data[i] = (Math.random() * 2 - 1) * env * 0.72
    }
    const source = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    source.buffer = buffer
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(280, ctx.currentTime)
    filter.frequency.linearRampToValueAtTime(620, ctx.currentTime + duration * 0.45)
    filter.frequency.linearRampToValueAtTime(340, ctx.currentTime + duration)
    filter.Q.value = 1.6
    source.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    gain.gain.setValueAtTime(volume * 0.2, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)
    source.start(ctx.currentTime)
    source.stop(ctx.currentTime + duration)

    // Subtle airy breath
    const breathDur = 0.25
    const breathSize = Math.floor(ctx.sampleRate * breathDur)
    const breathBuf = ctx.createBuffer(1, breathSize, ctx.sampleRate)
    const bData = breathBuf.getChannelData(0)
    for (let i = 0; i < breathSize; i++) {
      const env = Math.sin((i / breathSize) * Math.PI)
      bData[i] = (Math.random() * 2 - 1) * env * 0.4
    }
    const bSrc = ctx.createBufferSource()
    const bFilter = ctx.createBiquadFilter()
    const bGain = ctx.createGain()
    bSrc.buffer = breathBuf
    bFilter.type = 'lowpass'
    bFilter.frequency.setValueAtTime(520, ctx.currentTime + 0.08)
    bSrc.connect(bFilter)
    bFilter.connect(bGain)
    bGain.connect(ctx.destination)
    bGain.gain.setValueAtTime(volume * 0.1, ctx.currentTime + 0.08)
    bGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08 + breathDur)
    bSrc.start(ctx.currentTime + 0.08)
    bSrc.stop(ctx.currentTime + 0.08 + breathDur)
  },
}

/**
 * Procedural Ambient Soundscape hook (soft rain / cozy night breeze)
 */
export function useAmbientAudio(enabled, preset) {
  const { isMuted, volume } = useSoundStore()
  const nodesRef = useRef(null)

  useEffect(() => {
    if (!enabled || isMuted) {
      if (nodesRef.current) {
        try {
          nodesRef.current.source.stop()
          nodesRef.current.gain.disconnect()
        } catch { }
        nodesRef.current = null
      }
      return
    }

    const ctx = getAudioContext()
    if (!ctx) return

    const sampleCount = ctx.sampleRate * 2
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let lastOut = 0
    for (let i = 0; i < sampleCount; i++) {
      const white = Math.random() * 2 - 1
      data[i] = (lastOut + 0.03 * white) / 1.03
      lastOut = data[i]
      data[i] *= 2.5
    }

    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(preset === 'rainy' ? 950 : 420, ctx.currentTime)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(volume * (preset === 'rainy' ? 0.09 : 0.045), ctx.currentTime + 0.6)

    source.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    source.start()

    nodesRef.current = { source, gain }

    return () => {
      try {
        source.stop()
        gain.disconnect()
      } catch { }
      nodesRef.current = null
    }
  }, [enabled, isMuted, preset, volume])
}

/**
 * useSounds hook
 * @returns {Object} Sound functions
 */
export function useSounds() {
  const { isMuted, volume } = useSoundStore()
  const lastHoverTime = useRef(0)
  
  // Resume audio context on first interaction
  useEffect(() => {
    const handleInteraction = () => {
      resumeAudioContext()
      window.removeEventListener('click', handleInteraction)
      window.removeEventListener('touchstart', handleInteraction)
    }
    
    window.addEventListener('click', handleInteraction)
    window.addEventListener('touchstart', handleInteraction)
    
    return () => {
      window.removeEventListener('click', handleInteraction)
      window.removeEventListener('touchstart', handleInteraction)
    }
  }, [])
  
  const playSound = useCallback((soundName) => {
    if (isMuted) return
    
    const generator = soundGenerators[soundName]
    if (!generator) {
      console.warn(`Sound "${soundName}" not found`)
      return
    }
    
    try {
      const ctx = getAudioContext()
      generator(ctx, volume)
    } catch (error) {
      console.warn('Error playing sound:', error)
    }
  }, [isMuted, volume])
  
  // Debounced hover sound
  const playHover = useCallback(() => {
    const now = Date.now()
    if (now - lastHoverTime.current > 100) {
      lastHoverTime.current = now
      playSound('hover')
    }
  }, [playSound])
  
  const playClick = useCallback(() => playSound('click'), [playSound])
  const playPanelOpen = useCallback(() => playSound('panelOpen'), [playSound])
  const playPanelClose = useCallback(() => playSound('panelClose'), [playSound])
  const playDayMode = useCallback(() => playSound('dayMode'), [playSound])
  const playNightMode = useCallback(() => playSound('nightMode'), [playSound])
  const playMeow = useCallback(() => playSound('meow'), [playSound])
  const playEasterEgg = useCallback(() => playSound('easterEgg'), [playSound])
  const playSuccess = useCallback(() => playSound('success'), [playSound])
  const playWhoosh = useCallback(() => playSound('whoosh'), [playSound])

  return {
    playClick,
    playHover,
    playPanelOpen,
    playPanelClose,
    playDayMode,
    playNightMode,
    playMeow,
    playEasterEgg,
    playSuccess,
    playWhoosh,
    playSound,
  }
}

export default useSounds
