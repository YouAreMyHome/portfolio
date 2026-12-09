import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  SORT_ALGORITHMS,
  createSampleArray,
  generateSortSteps,
} from '../src/components/PortfolioOS/lab/sortingEngine.js'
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
} from '../src/components/PortfolioOS/audio/beatEngine.js'

describe('PortfolioOS 3.0 CodeLab sortingEngine & Lo-Fi beatEngine', () => {
  it('sorts sample and reversed arrays deterministically across all 3 algorithms', () => {
    const inputs = [
      createSampleArray(20, 77),
      [99, 80, 64, 52, 41, 33, 25, 19, 12, 10],
    ]

    for (const algo of SORT_ALGORITHMS) {
      for (const sample of inputs) {
        const expected = [...sample].sort((a, b) => a - b)
        const result = generateSortSteps(sample, algo)

        assert.deepEqual(result.sortedArray, expected, `${algo} failed to sort ascending`)
        assert.ok(Array.isArray(result.steps) && result.steps.length >= 2)
        const lastFrame = result.steps[result.steps.length - 1]
        assert.deepEqual(lastFrame.array, expected)
        assert.ok(result.comparisons >= sample.length - 1)
      }
    }
  })

  it('maintains 4x16 beat preset matrix integrity and immutable step toggles', () => {
    for (const preset of Object.values(BEAT_PRESETS)) {
      for (const track of BEAT_TRACKS) {
        const row = preset.pattern[track.id]
        assert.ok(Array.isArray(row) && row.length === BEAT_STEPS)
      }
      assert.ok(countActiveSteps(preset.pattern) > 0)
    }

    const empty = createEmptyPattern()
    assert.equal(countActiveSteps(empty), 0)

    const toggled = toggleBeatCell(empty, 'kick', 0)
    assert.equal(toggled.kick[0], true)
    assert.equal(empty.kick[0], false)

    const cloned = clonePattern(toggled)
    cloned.kick[0] = false
    assert.equal(toggled.kick[0], true)
  })

  it('clamps BPM safely and computes straight vs swing 16th-note durations', () => {
    assert.equal(clampBpm(20), MIN_BPM)
    assert.equal(clampBpm(240), MAX_BPM)
    assert.equal(clampBpm(84), 84)

    const straight = stepDurationMs(100, 0, false)
    assert.equal(straight, 150)

    const swingEven = stepDurationMs(100, 0, true)
    const swingOdd = stepDurationMs(100, 1, true)
    assert.ok(swingEven > straight && swingOdd < straight)
  })
})
