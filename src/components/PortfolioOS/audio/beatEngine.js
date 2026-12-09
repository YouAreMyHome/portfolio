export const BEAT_STEPS = 16
export const MIN_BPM = 64
export const MAX_BPM = 128
export const DEFAULT_BPM = 84

export const BEAT_TRACKS = [
  { id: 'kick', label: 'KICK', color: '#f97316' },
  { id: 'snare', label: 'SNARE', color: '#38bdf8' },
  { id: 'hihat', label: 'HI-HAT', color: '#facc15' },
  { id: 'rhodes', label: 'RHODES', color: '#a855f7' },
]

export function createEmptyPattern() {
  return {
    kick: Array(BEAT_STEPS).fill(false),
    snare: Array(BEAT_STEPS).fill(false),
    hihat: Array(BEAT_STEPS).fill(false),
    rhodes: Array(BEAT_STEPS).fill(false),
  }
}

function fromSteps(indices) {
  const row = Array(BEAT_STEPS).fill(false)
  for (const idx of indices) {
    if (idx >= 0 && idx < BEAT_STEPS) row[idx] = true
  }
  return row
}

export const BEAT_PRESETS = {
  chill_study: {
    id: 'chill_study',
    bpm: 82,
    swing: true,
    pattern: {
      kick: fromSteps([0, 3, 8, 10]),
      snare: fromSteps([4, 12]),
      hihat: fromSteps([0, 2, 4, 6, 8, 10, 12, 14]),
      rhodes: fromSteps([0, 6, 10]),
    },
  },
  rainy_midnight: {
    id: 'rainy_midnight',
    bpm: 74,
    swing: true,
    pattern: {
      kick: fromSteps([0, 7, 10]),
      snare: fromSteps([4, 12, 15]),
      hihat: fromSteps([2, 6, 10, 14]),
      rhodes: fromSteps([0, 4, 8, 12]),
    },
  },
  boom_bap: {
    id: 'boom_bap',
    bpm: 92,
    swing: false,
    pattern: {
      kick: fromSteps([0, 2, 7, 8, 11]),
      snare: fromSteps([4, 12]),
      hihat: fromSteps([0, 2, 4, 6, 7, 8, 10, 12, 14, 15]),
      rhodes: fromSteps([0, 8]),
    },
  },
}

export function clampBpm(bpm) {
  const numeric = Number(bpm)
  if (!Number.isFinite(numeric)) return DEFAULT_BPM
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(numeric)))
}

export function stepDurationMs(bpm, stepIndex = 0, swing = false) {
  const safeBpm = clampBpm(bpm)
  const baseSixteenth = 60000 / safeBpm / 4
  if (!swing) return Math.round(baseSixteenth)
  const factor = stepIndex % 2 === 0 ? 1.14 : 0.86
  return Math.round(baseSixteenth * factor)
}

export function clonePattern(pattern) {
  const empty = createEmptyPattern()
  for (const track of BEAT_TRACKS) {
    const src = pattern?.[track.id]
    if (Array.isArray(src)) {
      empty[track.id] = Array.from({ length: BEAT_STEPS }, (_, i) => Boolean(src[i]))
    }
  }
  return empty
}

export function toggleBeatCell(pattern, trackId, stepIndex) {
  if (stepIndex < 0 || stepIndex >= BEAT_STEPS) return clonePattern(pattern)
  const next = clonePattern(pattern)
  if (!Array.isArray(next[trackId])) return next
  next[trackId][stepIndex] = !next[trackId][stepIndex]
  return next
}

export function countActiveSteps(pattern) {
  if (!pattern) return 0
  return BEAT_TRACKS.reduce((sum, track) => {
    const row = pattern[track.id]
    if (!Array.isArray(row)) return sum
    return sum + row.filter(Boolean).length
  }, 0)
}

const LOFI_CHORDS = [
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [164.81, 196.0, 246.94, 293.66], // Em7
  [146.83, 174.61, 220.0, 329.63], // Dm9
  [130.81, 164.81, 196.0, 246.94], // Cmaj7
]

function createNoiseBuffer(audioCtx, durationSec = 0.25) {
  const sampleCount = Math.floor(audioCtx.sampleRate * durationSec)
  const buffer = audioCtx.createBuffer(1, sampleCount, audioCtx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < sampleCount; i += 1) {
    data[i] = Math.random() * 2 - 1
  }
  return buffer
}

/**
 * Synthesizes 1 step of kick, snare, hi-hat, and lo-fi Rhodes chords via Web Audio API.
 * Safe no-op if called without a browser AudioContext.
 */
export function triggerBeatStep(audioCtx, masterNode, activeTrackIds, stepIndex = 0) {
  if (!audioCtx || !masterNode || !Array.isArray(activeTrackIds) || activeTrackIds.length === 0) {
    return
  }

  const now = audioCtx.currentTime

  if (activeTrackIds.includes('kick')) {
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(135, now)
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14)
    gain.gain.setValueAtTime(0.85, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22)
    osc.connect(gain)
    gain.connect(masterNode)
    osc.start(now)
    osc.stop(now + 0.23)
  }

  if (activeTrackIds.includes('snare')) {
    const noiseSrc = audioCtx.createBufferSource()
    noiseSrc.buffer = createNoiseBuffer(audioCtx, 0.18)
    const bandpass = audioCtx.createBiquadFilter()
    bandpass.type = 'bandpass'
    bandpass.frequency.setValueAtTime(1600, now)
    const noiseGain = audioCtx.createGain()
    noiseGain.gain.setValueAtTime(0.36, now)
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
    noiseSrc.connect(bandpass)
    bandpass.connect(noiseGain)
    noiseGain.connect(masterNode)
    noiseSrc.start(now)

    const bodyOsc = audioCtx.createOscillator()
    const bodyGain = audioCtx.createGain()
    bodyOsc.type = 'triangle'
    bodyOsc.frequency.setValueAtTime(185, now)
    bodyOsc.frequency.exponentialRampToValueAtTime(95, now + 0.08)
    bodyGain.gain.setValueAtTime(0.28, now)
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
    bodyOsc.connect(bodyGain)
    bodyGain.connect(masterNode)
    bodyOsc.start(now)
    bodyOsc.stop(now + 0.1)
  }

  if (activeTrackIds.includes('hihat')) {
    const hatSrc = audioCtx.createBufferSource()
    hatSrc.buffer = createNoiseBuffer(audioCtx, 0.08)
    const highpass = audioCtx.createBiquadFilter()
    highpass.type = 'highpass'
    highpass.frequency.setValueAtTime(6800, now)
    const hatGain = audioCtx.createGain()
    hatGain.gain.setValueAtTime(0.18, now)
    hatGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065)
    hatSrc.connect(highpass)
    highpass.connect(hatGain)
    hatGain.connect(masterNode)
    hatSrc.start(now)
  }

  if (activeTrackIds.includes('rhodes')) {
    const chord = LOFI_CHORDS[Math.floor(stepIndex / 4) % LOFI_CHORDS.length]
    const chordFilter = audioCtx.createBiquadFilter()
    chordFilter.type = 'lowpass'
    chordFilter.frequency.setValueAtTime(1450, now)
    chordFilter.connect(masterNode)

    for (const freq of chord) {
      const osc = audioCtx.createOscillator()
      const noteGain = audioCtx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, now)
      noteGain.gain.setValueAtTime(0.001, now)
      noteGain.gain.linearRampToValueAtTime(0.09, now + 0.03)
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55)
      osc.connect(noteGain)
      noteGain.connect(chordFilter)
      osc.start(now)
      osc.stop(now + 0.56)
    }
  }
}
