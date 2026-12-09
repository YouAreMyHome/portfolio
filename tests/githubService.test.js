import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { projects } from '../src/data/portfolio.js'
import {
  HEATMAP_WEEKS,
  HEATMAP_DAYS,
  extractGitHubUsername,
  parseGitHubRepoSlug,
  getDevPresence,
  formatRelativeCommitTime,
  buildFallbackGitHubActivity,
  getRepoStatsForProject,
} from '../src/services/githubService.js'

describe('githubService activity, repo parsing & real-time dev presence', () => {
  it('extracts GitHub usernames and parses repo slugs cleanly', () => {
    assert.equal(extractGitHubUsername('https://github.com/YouAreMyHome'), 'YouAreMyHome')
    assert.equal(extractGitHubUsername('@YouAreMyHome'), 'YouAreMyHome')
    assert.equal(extractGitHubUsername(''), 'YouAreMyHome')

    assert.equal(
      parseGitHubRepoSlug('https://github.com/Waito3007/SHNGear.git'),
      'waito3007/shngear'
    )
    assert.equal(
      parseGitHubRepoSlug('https://github.com/YouAreMyHome/portfolio-1/'),
      'youaremyhome/portfolio-1'
    )
    assert.equal(parseGitHubRepoSlug('https://gitlab.com/user/repo'), null)
    assert.equal(parseGitHubRepoSlug('not-a-url'), null)
  })

  it('builds deterministic 16x7 contribution matrix & fallback repo stats for all portfolio projects', () => {
    const fixedNow = new Date('2026-12-09T10:00:00Z').getTime()
    const activity = buildFallbackGitHubActivity('YouAreMyHome', fixedNow)

    assert.equal(activity.username, 'YouAreMyHome')
    assert.equal(activity.source, 'fallback')
    assert.equal(activity.cells.length, HEATMAP_WEEKS * HEATMAP_DAYS)
    assert.ok(activity.totalContributions > 0)
    assert.ok(activity.currentStreak >= 1)

    for (const cell of activity.cells) {
      assert.match(cell.date, /^\d{4}-\d{2}-\d{2}$/)
      assert.ok(Number.isInteger(cell.level) && cell.level >= 0 && cell.level <= 4)
    }

    for (const project of projects) {
      const stats = getRepoStatsForProject(activity, project)
      assert.ok(stats, `Expected fallback repo stats for project ${project.title}`)
      assert.ok(typeof stats.stars === 'number' && stats.stars > 0)
      assert.ok(typeof stats.language === 'string' && stats.language.length > 0)
    }
  })

  it('resolves Dev Presence badges accurately across all 6 local time windows', () => {
    const sampleDate = (hour, min) => new Date(2026, 11, 9, hour, min, 0)

    assert.equal(getDevPresence(sampleDate(2, 0)).id, 'night_owl')
    assert.equal(getDevPresence(sampleDate(7, 30)).id, 'morning_brew')
    assert.equal(getDevPresence(sampleDate(10, 0)).id, 'deep_focus')
    assert.equal(getDevPresence(sampleDate(12, 30)).id, 'lofi_break')
    assert.equal(getDevPresence(sampleDate(16, 0)).id, 'coding')
    assert.equal(getDevPresence(sampleDate(21, 30)).id, 'side_projects')
  })

  it('formats relative commit timestamps cleanly in both vi and en', () => {
    const nowIso = new Date().toISOString()
    const threeDaysAgoIso = new Date(Date.now() - 3 * 86400000).toISOString()

    assert.equal(formatRelativeCommitTime(nowIso, 'vi'), 'Hôm nay')
    assert.equal(formatRelativeCommitTime(nowIso, 'en'), 'Today')
    assert.equal(formatRelativeCommitTime(threeDaysAgoIso, 'vi'), '3 ngày trước')
    assert.equal(formatRelativeCommitTime(threeDaysAgoIso, 'en'), '3d ago')
    assert.equal(formatRelativeCommitTime('invalid', 'en'), '')
  })
})
