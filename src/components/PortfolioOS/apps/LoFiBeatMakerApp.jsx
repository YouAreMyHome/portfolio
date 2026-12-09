import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Play, Square, RotateCcw, Disc3 } from 'lucide-react'
import {
  BEAT_PRESETS,
  BEAT_STEPS,
  BEAT_TRACKS,
  MAX_BPM,
  MIN_BPM,
  clampBpm,
  clonePattern,
  countActiveSteps,
  createEmptyPattern,
  stepDurationMs,
  toggleBeatCell,
  triggerBeatStep,
} from '../audio/beatEngine'
import { emitSound } from '../../../utils/eventBus'

export default function LoFiBeatMakerApp() {
  const { t } = useTranslation()
  const [bpm, setBpm] = useState(BEAT_PRESETS.chill_study.bpm)
  const [swing, setSwing] = useState(BEAT_PRESETS.chill_study.swing)
  const [vinylWarmth, setVinylWarmth] = useState(true)
  const [pattern, setPattern] = useState(() => clonePattern(BEAT_PRESETS.chill_study.pattern))
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentStep, setCurrentStep] = useState(-1)

  const audioCtxRef = useRef(null)
  const filterRef = useRef(null)
  const stepTimerRef = useRef(null)
  const patternRef = useRef(pattern)
  const bpmRef = useRef(bpm)
  const swingRef = useRef(swing)
  const vinylWarmthRef = useRef(vinylWarmth)

  patternRef.current = pattern
  bpmRef.current = bpm
  swingRef.current = swing
  vinylWarmthRef.current = vinylWarmth

  const ensureAudioEngine = useCallback(() => {
    if (typeof window === 'undefined') return null
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return null
    if (!audioCtxRef.current) {
      const ctx = new Ctx()
      const lowpass = ctx.createBiquadFilter()
      lowpass.type = 'lowpass'
      lowpass.frequency.value = vinylWarmthRef.current ? 2600 : 12000
      const masterGain = ctx.createGain()
      masterGain.gain.value = 0.72
      lowpass.connect(masterGain)
      masterGain.connect(ctx.destination)
      audioCtxRef.current = ctx
      filterRef.current = lowpass
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {})
    }
    return { ctx: audioCtxRef.current, master: filterRef.current }
  }, [])

  useEffect(() => {
    if (filterRef.current && audioCtxRef.current) {
      filterRef.current.frequency.setValueAtTime(
        vinylWarmth ? 2600 : 12000,
        audioCtxRef.current.currentTime
      )
    }
  }, [vinylWarmth])

  // Step sequencer playback loop
  useEffect(() => {
    if (!isPlaying) {
      if (stepTimerRef.current) {
        clearTimeout(stepTimerRef.current)
        stepTimerRef.current = null
      }
      setCurrentStep(-1)
      return undefined
    }

    let cancelled = false
    let stepCursor = 0

    const tick = () => {
      if (cancelled) return
      const activeStep = stepCursor % BEAT_STEPS
      setCurrentStep(activeStep)

      const engine = ensureAudioEngine()
      if (engine) {
        const activeTracks = BEAT_TRACKS.filter((tr) => patternRef.current[tr.id]?.[activeStep]).map(
          (tr) => tr.id
        )
        triggerBeatStep(engine.ctx, engine.master, activeTracks, activeStep)
      }

      const waitMs = stepDurationMs(bpmRef.current, activeStep, swingRef.current)
      stepCursor += 1
      stepTimerRef.current = setTimeout(tick, waitMs)
    }

    tick()

    return () => {
      cancelled = true
      if (stepTimerRef.current) {
        clearTimeout(stepTimerRef.current)
        stepTimerRef.current = null
      }
    }
  }, [isPlaying, ensureAudioEngine])

  // Clean up Web Audio context on unmount
  useEffect(() => {
    return () => {
      if (stepTimerRef.current) clearTimeout(stepTimerRef.current)
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {})
      }
    }
  }, [])

  const activeCount = useMemo(() => countActiveSteps(pattern), [pattern])

  const handleTogglePlay = () => {
    if (!isPlaying) ensureAudioEngine()
    setIsPlaying((prev) => !prev)
  }

  const handleApplyPreset = (presetKey) => {
    const preset = BEAT_PRESETS[presetKey]
    if (!preset) return
    emitSound('click')
    setBpm(preset.bpm)
    setSwing(preset.swing)
    setPattern(clonePattern(preset.pattern))
  }

  const handlePreviewTrack = (trackId) => {
    const engine = ensureAudioEngine()
    if (engine) {
      triggerBeatStep(engine.ctx, engine.master, [trackId], Math.max(0, currentStep))
    }
  }

  return (
    <>
      <div className="beatmaker-toolbar">
        <button
          type="button"
          className={`toolbar-btn ${isPlaying ? 'active' : 'primary'}`}
          onClick={handleTogglePlay}
        >
          {isPlaying ? <Square size={13} /> : <Play size={13} />}
          <span>{isPlaying ? t('os.beatmaker.stop') : t('os.beatmaker.play')}</span>
        </button>

        <label className="beatmaker-bpm-control">
          <span>BPM</span>
          <input
            type="range"
            min={MIN_BPM}
            max={MAX_BPM}
            value={bpm}
            onChange={(e) => setBpm(clampBpm(e.target.value))}
          />
          <strong>{bpm}</strong>
        </label>

        <button
          type="button"
          className={`toolbar-btn ${swing ? 'active' : ''}`}
          onClick={() => {
            emitSound('click')
            setSwing((s) => !s)
          }}
        >
          {t('os.beatmaker.swing')}
        </button>

        <button
          type="button"
          className={`toolbar-btn ${vinylWarmth ? 'active' : ''}`}
          onClick={() => {
            emitSound('click')
            setVinylWarmth((v) => !v)
          }}
        >
          <Disc3 size={13} /> {t('os.beatmaker.vinyl_warmth')}
        </button>

        <div className="beatmaker-presets">
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => handleApplyPreset('chill_study')}
          >
            {t('os.beatmaker.preset_chill')}
          </button>
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => handleApplyPreset('rainy_midnight')}
          >
            {t('os.beatmaker.preset_rain')}
          </button>
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => handleApplyPreset('boom_bap')}
          >
            {t('os.beatmaker.preset_boom')}
          </button>
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => {
              emitSound('click')
              setPattern(createEmptyPattern())
            }}
          >
            <RotateCcw size={12} /> {t('os.beatmaker.clear')}
          </button>
        </div>
      </div>

      <div className="window-content beatmaker-content">
        <div className="beatmaker-grid">
          {BEAT_TRACKS.map((track) => (
            <div key={track.id} className="beatmaker-row">
              <button
                type="button"
                className="beatmaker-track-btn"
                style={{ borderLeftColor: track.color }}
                onClick={() => handlePreviewTrack(track.id)}
              >
                {track.label}
              </button>
              <div className="beatmaker-steps">
                {Array.from({ length: BEAT_STEPS }, (_, stepIdx) => {
                  const isOn = Boolean(pattern[track.id]?.[stepIdx])
                  const isHead = currentStep === stepIdx
                  const isBeatGroup = Math.floor(stepIdx / 4) % 2 === 1
                  return (
                    <button
                      key={stepIdx}
                      type="button"
                      className={`beatmaker-cell ${isOn ? 'on' : ''} ${
                        isHead ? 'playhead' : ''
                      } ${isBeatGroup ? 'alt-bar' : ''}`}
                      style={isOn ? { backgroundColor: track.color } : undefined}
                      onClick={() =>
                        setPattern((prev) => toggleBeatCell(prev, track.id, stepIdx))
                      }
                      aria-label={`${track.label} step ${stepIdx + 1}`}
                    />
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="window-statusbar">
        <span className="statusbar-item">
          {bpm} BPM • {swing ? 'Swing' : 'Straight'} • {vinylWarmth ? 'Lo-Fi LPF' : 'Clean'}
        </span>
        <span className="statusbar-item">
          {activeCount} {t('os.beatmaker.active_steps')} •{' '}
          {isPlaying ? t('os.beatmaker.status_playing') : t('os.beatmaker.status_ready')}
        </span>
      </div>
    </>
  )
}
