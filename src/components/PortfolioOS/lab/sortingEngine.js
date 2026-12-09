export const SORT_ALGORITHMS = ['quicksort', 'mergesort', 'insertionsort']

/**
 * Generates a deterministic pseudo-random sample array in [10, 100] for sorting visualization.
 */
export function createSampleArray(size = 24, seed = 42) {
  const count = Math.max(6, Math.min(48, Math.floor(Number(size) || 24)))
  let state = (Math.floor(Number(seed) || 42) >>> 0) || 1
  const out = []
  for (let i = 0; i < count; i += 1) {
    state = (state * 1664525 + 1013904223) >>> 0
    const val = 10 + (state % 91)
    out.push(val)
  }
  return out
}

/**
 * Generates step-by-step telemetry frames for QuickSort, MergeSort, or InsertionSort.
 * Each frame captures `{ array, active, swapped, comparisons, swaps }`.
 */
export function generateSortSteps(inputArray, algorithm = 'quicksort') {
  const arr = Array.isArray(inputArray) ? [...inputArray] : createSampleArray()
  const steps = []
  let comparisons = 0
  let swaps = 0

  const record = (active = [], swapped = []) => {
    steps.push({
      array: [...arr],
      active,
      swapped,
      comparisons,
      swaps,
    })
  }

  record()

  if (algorithm === 'insertionsort') {
    for (let i = 1; i < arr.length; i += 1) {
      let j = i
      while (j > 0) {
        comparisons += 1
        record([j - 1, j], [])
        if (arr[j - 1] > arr[j]) {
          const tmp = arr[j - 1]
          arr[j - 1] = arr[j]
          arr[j] = tmp
          swaps += 1
          record([], [j - 1, j])
          j -= 1
        } else {
          break
        }
      }
    }
  } else if (algorithm === 'mergesort') {
    const merge = (left, mid, right) => {
      const merged = []
      let i = left
      let j = mid + 1

      while (i <= mid && j <= right) {
        comparisons += 1
        record([i, j], [])
        if (arr[i] <= arr[j]) {
          merged.push(arr[i])
          i += 1
        } else {
          merged.push(arr[j])
          j += 1
        }
      }
      while (i <= mid) {
        merged.push(arr[i])
        i += 1
      }
      while (j <= right) {
        merged.push(arr[j])
        j += 1
      }

      for (let k = 0; k < merged.length; k += 1) {
        if (arr[left + k] !== merged[k]) {
          swaps += 1
        }
        arr[left + k] = merged[k]
        record([left + k], [left + k])
      }
    }

    const divide = (left, right) => {
      if (left >= right) return
      const mid = Math.floor((left + right) / 2)
      divide(left, mid)
      divide(mid + 1, right)
      merge(left, mid, right)
    }

    divide(0, arr.length - 1)
  } else {
    const partition = (low, high) => {
      const pivot = arr[high]
      let i = low
      for (let j = low; j < high; j += 1) {
        comparisons += 1
        record([j, high], [])
        if (arr[j] <= pivot) {
          if (i !== j) {
            const tmp = arr[i]
            arr[i] = arr[j]
            arr[j] = tmp
            swaps += 1
            record([high], [i, j])
          }
          i += 1
        }
      }
      if (i !== high) {
        const tmp = arr[i]
        arr[i] = arr[high]
        arr[high] = tmp
        swaps += 1
        record([], [i, high])
      }
      return i
    }

    const sortRange = (low, high) => {
      if (low >= high) return
      const pivotIndex = partition(low, high)
      sortRange(low, pivotIndex - 1)
      sortRange(pivotIndex + 1, high)
    }

    sortRange(0, arr.length - 1)
  }

  record([], [])

  return {
    steps,
    comparisons,
    swaps,
    sortedArray: arr,
  }
}
