import { getAudioContext } from './useSounds'

const PRESET_PROFILES = {
  morning: {
    bedFreq: 380,
    bedGain: 0.028,
    padGain: 0.0001,
    windowFreq: 1400,
    windowQ: 0.9,
    windowGain: 0.024,
  },
  sunset: {
    bedFreq: 340,
    bedGain: 0.034,
    padGain: 0.012,
    padFreqA: 220,
    padFreqB: 329.63,
    windowFreq: 1050,
    windowQ: 0.85,
    windowGain: 0.022,
  },
  rainy: {
    bedFreq: 680,
    bedGain: 0.072,
    padGain: 0.0001,
    windowFreq: 2100,
    windowQ: 0.65,
    windowGain: 0.088,
  },
  night: {
    bedFreq: 260,
    bedGain: 0.032,
    padGain: 0.0001,
    windowFreq: 850,
    windowQ: 1.1,
    windowGain: 0.018,
  },
  aurora: {
    bedFreq: 420,
    bedGain: 0.038,
    padGain: 0.018,
    padFreqA: 261.63,
    padFreqB: 392.0,
    windowFreq: 1550,
    windowQ: 1.2,
    windowGain: 0.024,
  },
}

function setNodePos(node, x, y, z, time = 0) {
  if (!node) return
  if (node.positionX && node.positionY && node.positionZ) {
    node.positionX.setTargetAtTime(x, time, 0.08)
    node.positionY.setTargetAtTime(y, time, 0.08)
    node.positionZ.setTargetAtTime(z, time, 0.08)
  } else if (typeof node.setPosition === 'function') {
    node.setPosition(x, y, z)
  }
}

function createSpatialPanner(ctx, x, y, z, opts = {}) {
  const panner = ctx.createPanner()
  panner.panningModel = 'equalpower'
  panner.distanceModel = 'inverse'
  panner.refDistance = opts.refDistance ?? 1.2
  panner.maxDistance = opts.maxDistance ?? 8.5
  panner.rolloffFactor = opts.rolloffFactor ?? 1.4
  setNodePos(panner, x, y, z, ctx.currentTime)
  return panner
}

function clamp01(val) {
  return Math.max(0, Math.min(1, val))
}

/**
 * Computes proximity-reactive ambient gains across Room landmarks & Balcony outdoor mode.
 * Exported as a pure helper so Node unit tests can verify mix behavior cleanly.
 */
export function computeSpatialAudioMix(playerPos, catPos, options = {}) {
  const {
    isRecordPlaying = false,
    isPettingCat = false,
    activeSpace = 'room',
    preset = 'morning',
  } = options

  const profile = PRESET_PROFILES[preset] || PRESET_PROFILES.morning
  const px = playerPos?.x ?? 0.95
  const pz = playerPos?.z ?? 1.35
  const cx = catPos?.x ?? 0.3
  const cz = catPos?.z ?? 0.5

  if (activeSpace === 'balcony') {
    return {
      windowGain: Number((profile.windowGain * 1.65).toFixed(5)),
      vinylGain: isRecordPlaying ? Number((0.025 * 0.35).toFixed(5)) : 0.0001,
      pcGain: 0.004,
      purrGain: 0.0001,
      nearPcTyping: false,
    }
  }

  const distWindow = Math.hypot(px - -2.0, pz - -3.85)
  const distVinyl = Math.hypot(px - -0.3, pz - -3.5)
  const distPc = Math.hypot(px - -2.5, pz - -2.2)
  const catDist = Math.hypot(px - cx, pz - cz)

  const windowProx = clamp01(1 - distWindow / 4.2)
  const vinylProx = clamp01(1 - distVinyl / 4.5)
  const pcProx = clamp01(1 - distPc / 3.4)

  const windowGain = profile.windowGain * (0.85 + windowProx * 0.7)
  const vinylGain = isRecordPlaying ? 0.016 + vinylProx * 0.026 : 0.0001
  const pcGain = 0.018 + pcProx * 0.03
  const purrGain = isPettingCat
    ? 0.065
    : catDist < 1.6
      ? 0.015 + (1 - catDist / 1.6) * 0.032
      : 0.0001

  return {
    windowGain: Number(windowGain.toFixed(5)),
    vinylGain: Number(vinylGain.toFixed(5)),
    pcGain: Number(pcGain.toFixed(5)),
    purrGain: Number(purrGain.toFixed(5)),
    nearPcTyping: distPc < 2.1,
  }
}

class SpatialAudioEngine {
  constructor() {
    this.isRunning = false
    this.preset = 'morning'
    this.activeSpace = 'room'
    this.nearPcTyping = false
    this.volume = 0.5
    this.brownBuffer = null
    this.whiteBuffer = null
    this.nodes = null
    this.accentTimer = null
    this.tickCounter = 0
  }

  _ensureBuffers(ctx) {
    const sampleCount = ctx.sampleRate * 2
    if (!this.brownBuffer || this.brownBuffer.sampleRate !== ctx.sampleRate) {
      const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate)
      const data = buf.getChannelData(0)
      let lastOut = 0
      for (let i = 0; i < sampleCount; i++) {
        const white = Math.random() * 2 - 1
        data[i] = (lastOut + 0.03 * white) / 1.03
        lastOut = data[i]
        data[i] *= 2.4
      }
      this.brownBuffer = buf
    }
    if (!this.whiteBuffer || this.whiteBuffer.sampleRate !== ctx.sampleRate) {
      const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < sampleCount; i++) {
        data[i] = Math.random() * 2 - 1
      }
      this.whiteBuffer = buf
    }
  }

  _initListener(ctx) {
    const l = ctx.listener
    if (!l) return
    if (l.forwardX) {
      const now = ctx.currentTime
      l.forwardX.setValueAtTime(-0.707, now)
      l.forwardY.setValueAtTime(0, now)
      l.forwardZ.setValueAtTime(-0.707, now)
      l.upX.setValueAtTime(0, now)
      l.upY.setValueAtTime(1, now)
      l.upZ.setValueAtTime(0, now)
    } else if (typeof l.setOrientation === 'function') {
      l.setOrientation(-0.707, 0, -0.707, 0, 1, 0)
    }
    setNodePos(l, 0.95, 1.1, 1.35, ctx.currentTime)
  }

  start(preset = 'morning', volume = 0.5) {
    this.preset = preset || 'morning'
    this.volume = typeof volume === 'number' ? volume : 0.5
    if (this.isRunning) {
      this.setPreset(this.preset)
      this.setVolume(this.volume)
      return
    }

    const ctx = getAudioContext()
    if (!ctx) return
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }

    this._ensureBuffers(ctx)
    this._initListener(ctx)

    const now = ctx.currentTime
    const profile = PRESET_PROFILES[this.preset] || PRESET_PROFILES.morning

    const masterGain = ctx.createGain()
    masterGain.gain.setValueAtTime(0.0001, now)
    masterGain.gain.linearRampToValueAtTime(Math.max(0.0001, this.volume), now + 0.45)
    masterGain.connect(ctx.destination)

    // Layer A: Global Atmospheric Bed + Warm Harmonic Pads (Sunset / Aurora)
    const bedSource = ctx.createBufferSource()
    bedSource.buffer = this.brownBuffer
    bedSource.loop = true
    const bedFilter = ctx.createBiquadFilter()
    bedFilter.type = 'lowpass'
    bedFilter.frequency.setValueAtTime(profile.bedFreq, now)
    const bedGain = ctx.createGain()
    bedGain.gain.setValueAtTime(profile.bedGain, now)
    bedSource.connect(bedFilter)
    bedFilter.connect(bedGain)
    bedGain.connect(masterGain)
    bedSource.start(now)

    const padOsc1 = ctx.createOscillator()
    const padOsc2 = ctx.createOscillator()
    const padGain = ctx.createGain()
    padOsc1.type = 'sine'
    padOsc2.type = 'sine'
    padOsc1.frequency.setValueAtTime(profile.padFreqA || 220, now)
    padOsc2.frequency.setValueAtTime(profile.padFreqB || 329.63, now)
    padGain.gain.setValueAtTime(profile.padGain || 0.0001, now)
    padOsc1.connect(padGain)
    padOsc2.connect(padGain)
    padGain.connect(masterGain)
    padOsc1.start(now)
    padOsc2.start(now)

    // Layer B: Spatial Window Weather [-2.0, 1.5, -3.85]
    const windowPanner = createSpatialPanner(ctx, -2.0, 1.5, -3.85)
    windowPanner.connect(masterGain)
    const windowSource = ctx.createBufferSource()
    windowSource.buffer = this.whiteBuffer
    windowSource.loop = true
    const windowFilter = ctx.createBiquadFilter()
    windowFilter.type = 'bandpass'
    windowFilter.frequency.setValueAtTime(profile.windowFreq, now)
    windowFilter.Q.setValueAtTime(profile.windowQ, now)
    const windowGain = ctx.createGain()
    windowGain.gain.setValueAtTime(profile.windowGain, now)
    windowSource.connect(windowFilter)
    windowFilter.connect(windowGain)
    windowGain.connect(windowPanner)
    windowSource.start(now)

    // Layer C: Spatial PC Workstation Hum [-2.5, 0.9, -2.2]
    const pcPanner = createSpatialPanner(ctx, -2.5, 0.9, -2.2, { refDistance: 0.9, rolloffFactor: 1.8 })
    pcPanner.connect(masterGain)
    const pcSource = ctx.createBufferSource()
    pcSource.buffer = this.brownBuffer
    pcSource.loop = true
    const pcFilter = ctx.createBiquadFilter()
    pcFilter.type = 'bandpass'
    pcFilter.frequency.setValueAtTime(165, now)
    pcFilter.Q.setValueAtTime(1.8, now)
    const pcGain = ctx.createGain()
    pcGain.gain.setValueAtTime(0.028, now)
    pcSource.connect(pcFilter)
    pcFilter.connect(pcGain)
    pcGain.connect(pcPanner)
    pcSource.start(now)

    // Layer D: Spatial Cat Purr (follows playerState.catPos)
    const catPanner = createSpatialPanner(ctx, 0.3, 0.25, 0.5, { refDistance: 0.8, maxDistance: 5.5, rolloffFactor: 2.0 })
    catPanner.connect(masterGain)
    const purrOsc = ctx.createOscillator()
    const purrLfo = ctx.createOscillator()
    const purrLfoGain = ctx.createGain()
    const purrGain = ctx.createGain()
    purrOsc.type = 'triangle'
    purrOsc.frequency.setValueAtTime(72, now)
    purrLfo.type = 'sine'
    purrLfo.frequency.setValueAtTime(24, now)
    purrLfoGain.gain.setValueAtTime(0.015, now)
    purrGain.gain.setValueAtTime(0.0001, now)
    purrLfo.connect(purrLfoGain)
    purrLfoGain.connect(purrGain.gain)
    purrOsc.connect(purrGain)
    purrGain.connect(catPanner)
    purrOsc.start(now)
    purrLfo.start(now)

    // Layer E: Spatial Record Player Vinyl Crackle [-0.3, 0.6, -3.5]
    const vinylPanner = createSpatialPanner(ctx, -0.3, 0.6, -3.5, { refDistance: 1.0, maxDistance: 6.5 })
    vinylPanner.connect(masterGain)
    const vinylSource = ctx.createBufferSource()
    vinylSource.buffer = this.whiteBuffer
    vinylSource.loop = true
    const vinylFilter = ctx.createBiquadFilter()
    vinylFilter.type = 'highpass'
    vinylFilter.frequency.setValueAtTime(2800, now)
    const vinylGain = ctx.createGain()
    vinylGain.gain.setValueAtTime(0.0001, now)
    vinylSource.connect(vinylFilter)
    vinylFilter.connect(vinylGain)
    vinylGain.connect(vinylPanner)
    vinylSource.start(now)

    // Layer F: Spatial Wall Clock Panner [0.0, 2.2, -3.85]
    const clockPanner = createSpatialPanner(ctx, 0.0, 2.2, -3.85, { refDistance: 1.0, maxDistance: 6.5, rolloffFactor: 1.7 })
    clockPanner.connect(masterGain)

    this.nodes = {
      ctx,
      masterGain,
      bedSource,
      bedFilter,
      bedGain,
      padOsc1,
      padOsc2,
      padGain,
      windowPanner,
      windowSource,
      windowFilter,
      windowGain,
      pcPanner,
      pcSource,
      pcGain,
      catPanner,
      purrOsc,
      purrLfo,
      purrGain,
      vinylPanner,
      vinylSource,
      vinylGain,
      clockPanner,
    }
    this.isRunning = true
    this.tickCounter = 0

    this.accentTimer = setInterval(() => {
      this._triggerPeriodicSpatialAccents()
    }, 1000)
  }

  _triggerPeriodicSpatialAccents() {
    if (!this.isRunning || !this.nodes) return
    const { ctx, clockPanner, windowPanner, pcPanner } = this.nodes
    if (ctx.state !== 'running') return

    this.tickCounter += 1
    const now = ctx.currentTime

    // Subtle mechanical keyboard clicks when standing near the PC desk
    if (this.nearPcTyping && this.activeSpace === 'room' && this.tickCounter % 2 === 0 && pcPanner) {
      try {
        ;[0, 0.09, 0.21].forEach((offset, ki) => {
          const osc = ctx.createOscillator()
          const g = ctx.createGain()
          const t0 = now + offset
          osc.type = 'triangle'
          osc.frequency.setValueAtTime(1250 + ki * 140, t0)
          osc.frequency.exponentialRampToValueAtTime(420, t0 + 0.024)
          g.gain.setValueAtTime(0.0001, t0)
          g.gain.linearRampToValueAtTime(0.014, t0 + 0.003)
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.028)
          osc.connect(g)
          g.connect(pcPanner)
          osc.start(t0)
          osc.stop(t0 + 0.03)
        })
      } catch {}
    }

    // Subtle spatial wall-clock tick every second
    try {
      const tickBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.018), ctx.sampleRate)
      const data = tickBuf.getChannelData(0)
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.2))
      }
      const src = ctx.createBufferSource()
      const filt = ctx.createBiquadFilter()
      const gain = ctx.createGain()
      src.buffer = tickBuf
      filt.type = 'bandpass'
      filt.frequency.setValueAtTime(1750, now)
      filt.Q.value = 3.0
      gain.gain.setValueAtTime(0.032, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018)
      src.connect(filt)
      filt.connect(gain)
      gain.connect(clockPanner)
      src.start(now)
      src.stop(now + 0.018)
    } catch {}

    // Mood-specific window accents
    if (this.preset === 'morning' && this.tickCounter % 6 === 0) {
      try {
        ;[2100, 2580].forEach((freq, i) => {
          const osc = ctx.createOscillator()
          const g = ctx.createGain()
          osc.type = 'sine'
          const t0 = now + i * 0.11
          osc.frequency.setValueAtTime(freq, t0)
          osc.frequency.exponentialRampToValueAtTime(freq * 1.15, t0 + 0.06)
          g.gain.setValueAtTime(0.0001, t0)
          g.gain.linearRampToValueAtTime(0.018, t0 + 0.015)
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09)
          osc.connect(g)
          g.connect(windowPanner)
          osc.start(t0)
          osc.stop(t0 + 0.09)
        })
      } catch {}
    } else if (this.preset === 'night' && this.tickCounter % 4 === 0) {
      try {
        ;[0, 0.09].forEach((offset) => {
          const osc = ctx.createOscillator()
          const g = ctx.createGain()
          osc.type = 'sine'
          const t0 = now + offset
          osc.frequency.setValueAtTime(4100, t0)
          g.gain.setValueAtTime(0.0001, t0)
          g.gain.linearRampToValueAtTime(0.009, t0 + 0.015)
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.065)
          osc.connect(g)
          g.connect(windowPanner)
          osc.start(t0)
          osc.stop(t0 + 0.065)
        })
      } catch {}
    } else if (this.preset === 'aurora' && this.tickCounter % 5 === 0) {
      try {
        const notes = [1046.5, 1318.51, 1567.98]
        const freq = notes[(this.tickCounter / 5) % notes.length | 0]
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now)
        g.gain.setValueAtTime(0.0001, now)
        g.gain.linearRampToValueAtTime(0.016, now + 0.08)
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.75)
        osc.connect(g)
        g.connect(windowPanner)
        osc.start(now)
        osc.stop(now + 0.75)
      } catch {}
    }
  }

  setPreset(preset) {
    this.preset = preset || 'morning'
    if (!this.isRunning || !this.nodes) return
    const { ctx, bedFilter, bedGain, padOsc1, padOsc2, padGain, windowFilter, windowGain } = this.nodes
    const now = ctx.currentTime
    const profile = PRESET_PROFILES[this.preset] || PRESET_PROFILES.morning

    bedFilter.frequency.setTargetAtTime(profile.bedFreq, now, 0.4)
    bedGain.gain.setTargetAtTime(profile.bedGain, now, 0.4)
    padGain.gain.setTargetAtTime(profile.padGain || 0.0001, now, 0.45)
    if (profile.padFreqA) padOsc1.frequency.setTargetAtTime(profile.padFreqA, now, 0.4)
    if (profile.padFreqB) padOsc2.frequency.setTargetAtTime(profile.padFreqB, now, 0.4)
    windowFilter.frequency.setTargetAtTime(profile.windowFreq, now, 0.4)
    windowFilter.Q.setTargetAtTime(profile.windowQ, now, 0.4)
    windowGain.gain.setTargetAtTime(profile.windowGain, now, 0.4)
  }

  setVolume(volume) {
    this.volume = typeof volume === 'number' ? volume : 0.5
    if (!this.isRunning || !this.nodes) return
    const { ctx, masterGain } = this.nodes
    masterGain.gain.setTargetAtTime(Math.max(0.0001, this.volume), ctx.currentTime, 0.15)
  }

  updateSpatial(playerPos, catPos, isRecordPlaying, isPettingCat, activeSpace = 'room') {
    this.activeSpace = activeSpace
    if (!this.isRunning || !this.nodes || !playerPos || !catPos) return
    const { ctx, catPanner, purrGain, vinylGain, windowGain, pcGain } = this.nodes
    const now = ctx.currentTime

    setNodePos(ctx.listener, playerPos.x, 1.1, playerPos.z, now)
    setNodePos(catPanner, catPos.x, 0.25, catPos.z, now)

    const mix = computeSpatialAudioMix(playerPos, catPos, {
      isRecordPlaying,
      isPettingCat,
      activeSpace,
      preset: this.preset,
    })
    this.nearPcTyping = mix.nearPcTyping

    purrGain.gain.setTargetAtTime(mix.purrGain, now, 0.18)
    vinylGain.gain.setTargetAtTime(mix.vinylGain, now, 0.22)
    windowGain?.gain.setTargetAtTime(mix.windowGain, now, 0.24)
    pcGain?.gain.setTargetAtTime(mix.pcGain, now, 0.22)
  }

  stop() {
    if (this.accentTimer) {
      clearInterval(this.accentTimer)
      this.accentTimer = null
    }
    if (this.nodes) {
      const { bedSource, padOsc1, padOsc2, windowSource, pcSource, purrOsc, purrLfo, vinylSource, masterGain } =
        this.nodes
      ;[bedSource, padOsc1, padOsc2, windowSource, pcSource, purrOsc, purrLfo, vinylSource].forEach((n) => {
        try {
          n.stop()
        } catch {}
      })
      try {
        masterGain.disconnect()
      } catch {}
      this.nodes = null
    }
    this.isRunning = false
  }
}

export const spatialAudioEngine = new SpatialAudioEngine()
export default spatialAudioEngine
