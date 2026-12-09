import { projects as defaultProjects } from '../data/portfolio'

export const GITHUB_CACHE_KEY = 'pixel_room_github_activity_v1'
export const GITHUB_CACHE_TTL_MS = 60 * 60 * 1000
export const HEATMAP_WEEKS = 16
export const HEATMAP_DAYS = 7

const HEATMAP_CELL_COUNT = HEATMAP_WEEKS * HEATMAP_DAYS
const FETCH_TIMEOUT_MS = 4500
const DEFAULT_USERNAME = 'YouAreMyHome'

let _inFlightPromise = null
let _inFlightKey = ''

/**
 * Extracts a GitHub username from a profile URL or raw handle.
 */
export function extractGitHubUsername(urlOrUsername = DEFAULT_USERNAME) {
  if (typeof urlOrUsername !== 'string') return DEFAULT_USERNAME
  const trimmed = urlOrUsername.trim()
  if (!trimmed) return DEFAULT_USERNAME

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed)
      if (!/github\.com$/i.test(url.hostname)) return DEFAULT_USERNAME
      const firstSegment = url.pathname.split('/').filter(Boolean)[0]
      return firstSegment || DEFAULT_USERNAME
    } catch {
      return DEFAULT_USERNAME
    }
  }

  return trimmed.replace(/^@/, '').split('/')[0] || DEFAULT_USERNAME
}

/**
 * Parses a GitHub repository URL into normalized lowercase "owner/repo".
 * Handles ".git" suffixes, trailing slashes, and subpaths cleanly.
 */
export function parseGitHubRepoSlug(url) {
  if (typeof url !== 'string' || !url.trim()) return null
  try {
    const parsed = new URL(url.trim())
    if (!/^(?:www\.)?github\.com$/i.test(parsed.hostname)) return null
    const parts = parsed.pathname.split('/').filter(Boolean)
    if (parts.length < 2) return null
    const owner = parts[0].trim()
    const repo = parts[1].replace(/\.git$/i, '').trim()
    if (!owner || !repo) return null
    return `${owner}/${repo}`.toLowerCase()
  } catch {
    return null
  }
}

/**
 * Deterministic real-time Developer Presence badge keyed by local hour (0..23).
 */
export function getDevPresence(dateOrMs = new Date()) {
  const date = dateOrMs instanceof Date ? dateOrMs : new Date(dateOrMs)
  const hour = Number.isNaN(date.getTime()) ? new Date().getHours() : date.getHours()

  if (hour >= 0 && hour <= 5) {
    return {
      id: 'night_owl',
      color: '#a855f7',
      dot: '#c084fc',
      labelKey: 'game.presence.night_owl',
      monitorTag: 'NIGHT OWL // LATE COMMITS',
    }
  }
  if (hour >= 6 && hour <= 8) {
    return {
      id: 'morning_brew',
      color: '#f59e0b',
      dot: '#fbbf24',
      labelKey: 'game.presence.morning_brew',
      monitorTag: 'MORNING BREW // PLANNING',
    }
  }
  if (hour >= 9 && hour <= 11) {
    return {
      id: 'deep_focus',
      color: '#38bdf8',
      dot: '#7dd3fc',
      labelKey: 'game.presence.deep_focus',
      monitorTag: 'DEEP FOCUS // BUILDING 3D',
    }
  }
  if (hour >= 12 && hour <= 13) {
    return {
      id: 'lofi_break',
      color: '#34d399',
      dot: '#6ee7b7',
      labelKey: 'game.presence.lofi_break',
      monitorTag: 'LO-FI BREAK // RECHARGING',
    }
  }
  if (hour >= 14 && hour <= 18) {
    return {
      id: 'coding',
      color: '#22c55e',
      dot: '#4ade80',
      labelKey: 'game.presence.coding',
      monitorTag: 'CODING // SHIPPING FEATURES',
    }
  }
  return {
    id: 'side_projects',
    color: '#6366f1',
    dot: '#818cf8',
    labelKey: 'game.presence.side_projects',
    monitorTag: 'SIDE PROJECTS // WEBGL LAB',
  }
}

/**
 * Lightweight relative commit timestamp formatter supporting 'vi' and 'en'.
 */
export function formatRelativeCommitTime(isoString, lang = 'vi') {
  if (!isoString) return ''
  const ts = new Date(isoString).getTime()
  if (!Number.isFinite(ts)) return ''

  const diffMs = Math.max(0, Date.now() - ts)
  const diffDays = Math.floor(diffMs / 86400000)
  const isEN = typeof lang === 'string' && lang.startsWith('en')

  if (diffDays === 0) return isEN ? 'Today' : 'Hôm nay'
  if (diffDays < 7) return isEN ? `${diffDays}d ago` : `${diffDays} ngày trước`

  const diffWeeks = Math.floor(diffDays / 7)
  if (diffWeeks < 5) return isEN ? `${diffWeeks}w ago` : `${diffWeeks} tuần trước`

  const diffMonths = Math.max(1, Math.floor(diffDays / 30))
  return isEN ? `${diffMonths}mo ago` : `${diffMonths} tháng trước`
}

function toIsoDateKey(ms) {
  const d = new Date(ms)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function countToLevel(count) {
  if (count <= 0) return 0
  if (count <= 2) return 1
  if (count <= 4) return 2
  if (count <= 7) return 3
  return 4
}

function computeTrailingStreak(cells) {
  let streak = 0
  for (let i = cells.length - 1; i >= 0; i -= 1) {
    if (cells[i].count > 0) {
      streak += 1
    } else if (i === cells.length - 1) {
      continue
    } else {
      break
    }
  }
  return Math.max(1, streak)
}

function buildFallbackReposMap(nowMs) {
  const daysAgo = (n) => new Date(nowMs - n * 86400000).toISOString()
  return {
    'waito3007/shngear': {
      slug: 'waito3007/shngear',
      stars: 14,
      forks: 4,
      language: 'JavaScript',
      pushedAt: daysAgo(18),
      htmlUrl: 'https://github.com/Waito3007/SHNGear',
      isLive: false,
    },
    'waito3007/web-dat-phong': {
      slug: 'waito3007/web-dat-phong',
      stars: 11,
      forks: 3,
      language: 'JavaScript',
      pushedAt: daysAgo(32),
      htmlUrl: 'https://github.com/Waito3007/WEB-DAT-PHONG',
      isLive: false,
    },
    'youaremyhome/portfolio-khai': {
      slug: 'youaremyhome/portfolio-khai',
      stars: 9,
      forks: 2,
      language: 'TypeScript',
      pushedAt: daysAgo(9),
      htmlUrl: 'https://github.com/YouAreMyHome/portfolio-Khai',
      isLive: false,
    },
    'youaremyhome/portfolio-1': {
      slug: 'youaremyhome/portfolio-1',
      stars: 28,
      forks: 6,
      language: 'JavaScript',
      pushedAt: daysAgo(0),
      htmlUrl: 'https://github.com/YouAreMyHome/portfolio-1',
      isLive: false,
    },
  }
}

/**
 * Generates deterministic 16x7 GitHub activity + curated repository metadata
 * so 3D monitors, the 3D wall board, and CV overlays look rich offline.
 */
export function buildFallbackGitHubActivity(username = DEFAULT_USERNAME, nowMs = Date.now()) {
  const user = extractGitHubUsername(username)
  const cells = []
  let totalContributions = 0

  for (let i = HEATMAP_CELL_COUNT - 1; i >= 0; i -= 1) {
    const dayMs = nowMs - i * 86400000
    const d = new Date(dayMs)
    const dow = d.getDay()
    const wave = ((i * 7 + dow * 3) % 11)
    let count = 0

    if (i < 5) {
      count = 3 + (i % 4)
    } else if (dow === 0 && wave > 6) {
      count = 0
    } else if (wave <= 2) {
      count = 1
    } else if (wave <= 5) {
      count = 3
    } else if (wave <= 8) {
      count = 5
    } else if (wave === 9) {
      count = 8
    }

    totalContributions += count
    cells.push({
      date: toIsoDateKey(dayMs),
      count,
      level: countToLevel(count),
    })
  }

  const reposBySlug = buildFallbackReposMap(nowMs)
  const totalStars = Object.values(reposBySlug).reduce((acc, r) => acc + (r.stars || 0), 0)

  return {
    username: user,
    source: 'fallback',
    fetchedAt: nowMs,
    publicRepos: 14,
    followers: 12,
    totalStars,
    totalContributions,
    currentStreak: computeTrailingStreak(cells),
    topLanguage: 'JavaScript',
    cells,
    reposBySlug,
  }
}

function readCachedActivity(expectedUsername) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null
    const raw = window.localStorage.getItem(GITHUB_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || parsed.username?.toLowerCase() !== expectedUsername.toLowerCase()) return null
    if (!Array.isArray(parsed.cells) || parsed.cells.length !== HEATMAP_CELL_COUNT) return null
    return parsed
  } catch {
    return null
  }
}

function writeCachedActivity(payload) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    window.localStorage.setItem(GITHUB_CACHE_KEY, JSON.stringify(payload))
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

async function fetchJsonWithTimeout(url, timeoutMs = FETCH_TIMEOUT_MS) {
  if (typeof fetch !== 'function') {
    throw new Error('Fetch API unavailable')
  }
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller?.signal,
    })
    if (!res.ok) {
      throw new Error(`GitHub HTTP ${res.status}`)
    }
    return await res.json()
  } finally {
    if (timer) clearTimeout(timer)
  }
}

function normalizeRepoRecord(repo) {
  if (!repo || !repo.full_name) return null
  const slug = String(repo.full_name).toLowerCase()
  return {
    slug,
    stars: Number(repo.stargazers_count) || 0,
    forks: Number(repo.forks_count) || 0,
    language: repo.language || 'JavaScript',
    pushedAt: repo.pushed_at || repo.updated_at || null,
    htmlUrl: repo.html_url || `https://github.com/${repo.full_name}`,
    isLive: true,
  }
}

/**
 * Fetches live GitHub profile, repository stats, and recent public commit activity
 * with 1-hour LocalStorage caching, in-flight promise deduplication, and offline fallback.
 */
export async function getGitHubActivity({
  username = DEFAULT_USERNAME,
  projectUrls = defaultProjects.map((p) => p.github),
  forceRefresh = false,
} = {}) {
  const user = extractGitHubUsername(username)
  const nowMs = Date.now()
  const cached = readCachedActivity(user)

  if (!forceRefresh && cached && nowMs - (cached.fetchedAt || 0) < GITHUB_CACHE_TTL_MS) {
    return { ...cached, source: 'cache' }
  }

  const dedupeKey = `${user.toLowerCase()}:${forceRefresh ? 'force' : 'normal'}`
  if (_inFlightPromise && _inFlightKey === dedupeKey) {
    return _inFlightPromise
  }

  _inFlightKey = dedupeKey
  _inFlightPromise = (async () => {
    try {
      const externalSlugs = Array.from(
        new Set(
          (projectUrls || [])
            .map(parseGitHubRepoSlug)
            .filter((slug) => slug && !slug.startsWith(`${user.toLowerCase()}/`))
        )
      )

      const requests = [
        fetchJsonWithTimeout(`https://api.github.com/users/${encodeURIComponent(user)}`),
        fetchJsonWithTimeout(
          `https://api.github.com/users/${encodeURIComponent(user)}/repos?sort=updated&per_page=30`
        ),
        fetchJsonWithTimeout(
          `https://api.github.com/users/${encodeURIComponent(user)}/events/public?per_page=100`
        ),
        ...externalSlugs.map((slug) =>
          fetchJsonWithTimeout(`https://api.github.com/repos/${slug}`)
        ),
      ]

      const settled = await Promise.allSettled(requests)
      const [userRes, reposRes, eventsRes, ...externalRepoResults] = settled

      const hasAnySuccess =
        userRes.status === 'fulfilled' ||
        reposRes.status === 'fulfilled' ||
        eventsRes.status === 'fulfilled' ||
        externalRepoResults.some((r) => r.status === 'fulfilled')

      if (!hasAnySuccess) {
        return cached ? { ...cached, source: 'cache' } : buildFallbackGitHubActivity(user, nowMs)
      }

      const base = buildFallbackGitHubActivity(user, nowMs)
      const reposBySlug = { ...base.reposBySlug }
      const langCounts = new Map()
      let liveStarsTotal = 0

      if (reposRes.status === 'fulfilled' && Array.isArray(reposRes.value)) {
        for (const rawRepo of reposRes.value) {
          const normalized = normalizeRepoRecord(rawRepo)
          if (!normalized) continue
          reposBySlug[normalized.slug] = normalized
          liveStarsTotal += normalized.stars
          if (normalized.language) {
            langCounts.set(normalized.language, (langCounts.get(normalized.language) || 0) + 1)
          }
        }
      }

      for (const ext of externalRepoResults) {
        if (ext.status === 'fulfilled') {
          const normalized = normalizeRepoRecord(ext.value)
          if (normalized) {
            reposBySlug[normalized.slug] = normalized
          }
        }
      }

      // Overlay live public commit / PR events onto the 112-day matrix
      const liveCountsByDate = new Map()
      if (eventsRes.status === 'fulfilled' && Array.isArray(eventsRes.value)) {
        for (const ev of eventsRes.value) {
          if (!ev?.created_at) continue
          const dateKey = toIsoDateKey(new Date(ev.created_at).getTime())
          let increment = 0
          if (ev.type === 'PushEvent') {
            const commitLen = Array.isArray(ev.payload?.commits) ? ev.payload.commits.length : 1
            increment = Math.max(1, commitLen)
          } else if (
            ev.type === 'PullRequestEvent' ||
            ev.type === 'CreateEvent' ||
            ev.type === 'IssuesEvent'
          ) {
            increment = 1
          }
          if (increment > 0) {
            liveCountsByDate.set(dateKey, (liveCountsByDate.get(dateKey) || 0) + increment)
          }
        }
      }

      const mergedCells = base.cells.map((cell) => {
        const liveDelta = liveCountsByDate.get(cell.date) || 0
        if (liveDelta <= 0) return cell
        const mergedCount = Math.max(cell.count, liveDelta)
        return {
          ...cell,
          count: mergedCount,
          level: countToLevel(mergedCount),
        }
      })

      const topLangEntry = Array.from(langCounts.entries()).sort((a, b) => b[1] - a[1])[0]
      const userJson = userRes.status === 'fulfilled' ? userRes.value : null
      const mergedStars =
        liveStarsTotal > 0
          ? liveStarsTotal
          : Object.values(reposBySlug).reduce((acc, r) => acc + (r.stars || 0), 0)

      const payload = {
        username: userJson?.login || user,
        source: 'live',
        fetchedAt: nowMs,
        publicRepos: Number(userJson?.public_repos) || base.publicRepos,
        followers: Number.isFinite(userJson?.followers) ? Number(userJson.followers) : base.followers,
        totalStars: mergedStars,
        totalContributions: mergedCells.reduce((acc, c) => acc + c.count, 0),
        currentStreak: computeTrailingStreak(mergedCells),
        topLanguage: topLangEntry?.[0] || base.topLanguage,
        cells: mergedCells,
        reposBySlug,
      }

      writeCachedActivity(payload)
      return payload
    } catch {
      return cached ? { ...cached, source: 'cache' } : buildFallbackGitHubActivity(user, nowMs)
    } finally {
      _inFlightPromise = null
      _inFlightKey = ''
    }
  })()

  return _inFlightPromise
}

/**
 * Looks up cached/live GitHub repository stats matching a portfolio project.
 */
export function getRepoStatsForProject(githubData, project) {
  if (!githubData?.reposBySlug || !project?.github) return null
  const slug = parseGitHubRepoSlug(project.github)
  if (!slug) return null
  return githubData.reposBySlug[slug] || null
}
