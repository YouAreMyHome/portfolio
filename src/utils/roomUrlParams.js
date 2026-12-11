/**
 * Pure URL parameter parser & builder for Recruiter Fast-Track and Shareable Room Moods.
 */

const VALID_PRESETS = new Set(['morning', 'sunset', 'rainy', 'night', 'aurora'])
const VALID_WALLS = new Set(['cream', 'sage', 'midnight', 'sakura'])
const VALID_RUGS = new Set(['terracotta', 'matcha', 'indigo'])
const VALID_LEDS = new Set(['indigo', 'cyan', 'amber', 'rose', 'emerald'])
const VALID_CATS = new Set(['tuxedo', 'ginger', 'calico', 'snow'])
const VALID_SPACES = new Set(['room', 'balcony'])

export function parseRoomUrlParams(search = '', pathname = '/') {
  const result = {
    openCV: false,
    openAdmin: false,
    startRecruiterTour: false,
    moodOverrides: {},
  }

  try {
    const cleanSearch = String(search || '').startsWith('?')
      ? String(search || '')
      : `?${String(search || '')}`
    const params = new URLSearchParams(cleanSearch)

    const cvFlag = params.get('cv') || params.get('mode')
    if (cvFlag === '1' || cvFlag === 'cv' || cvFlag === 'true') {
      result.openCV = true
    }

    const isAdminEntry =
      String(pathname || '').startsWith('/admin') ||
      params.get('admin') === '1' ||
      params.get('mode') === 'admin'
    if (isAdminEntry) {
      result.openAdmin = true
    }

    const recruiterFlag = params.get('recruiter') || params.get('tour')
    if (recruiterFlag === '1' || recruiterFlag === 'true') {
      result.startRecruiterTour = true
    }

    const preset = params.get('preset')
    if (preset && VALID_PRESETS.has(preset)) {
      result.moodOverrides.lightingPreset = preset
    }

    const wall = params.get('wall')
    if (wall && VALID_WALLS.has(wall)) {
      result.moodOverrides.wallTheme = wall
    }

    const rug = params.get('rug')
    if (rug && VALID_RUGS.has(rug)) {
      result.moodOverrides.rugTheme = rug
    }

    const led = params.get('led')
    if (led && VALID_LEDS.has(led)) {
      result.moodOverrides.deskLedTheme = led
    }

    const cat = params.get('cat')
    if (cat && VALID_CATS.has(cat)) {
      result.moodOverrides.catTheme = cat
    }

    const space = params.get('space')
    if (space && VALID_SPACES.has(space)) {
      result.moodOverrides.activeSpace = space
    }
  } catch {
    // Ignore malformed query string safely
  }

  return result
}

export function buildRoomShareUrl(origin = '', pathname = '/', storeState = {}) {
  const baseOrigin = origin || 'https://www.nghiaroom.cv'
  const url = new URL(`${baseOrigin}${pathname || '/'}`)

  const activePreset = storeState.isNightMode
    ? 'night'
    : storeState.lightingPreset || 'morning'

  if (VALID_PRESETS.has(activePreset)) {
    url.searchParams.set('preset', activePreset)
  }
  if (storeState.wallTheme && VALID_WALLS.has(storeState.wallTheme)) {
    url.searchParams.set('wall', storeState.wallTheme)
  }
  if (storeState.rugTheme && VALID_RUGS.has(storeState.rugTheme)) {
    url.searchParams.set('rug', storeState.rugTheme)
  }
  if (storeState.deskLedTheme && VALID_LEDS.has(storeState.deskLedTheme)) {
    url.searchParams.set('led', storeState.deskLedTheme)
  }
  if (storeState.catTheme && VALID_CATS.has(storeState.catTheme)) {
    url.searchParams.set('cat', storeState.catTheme)
  }
  if (storeState.activeSpace && VALID_SPACES.has(storeState.activeSpace)) {
    url.searchParams.set('space', storeState.activeSpace)
  }

  return url.toString()
}
