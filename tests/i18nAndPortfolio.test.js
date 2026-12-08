import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {
  personalInfo,
  aboutMe,
  skills,
  projects,
  experience,
  education,
  awards,
} from '../src/data/portfolio.js'
import { askPortfolioCompanion, isEdgeAIConfigured } from '../src/services/aiCompanionService.js'

function flattenKeys(obj, prefix = '') {
  const keys = []
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, next))
    } else {
      keys.push([next, v])
    }
  }
  return keys
}

describe('VI / EN i18n parity & portfolio integrity', () => {
  it('maintains 100% key parity and non-empty strings between vi and en locales', () => {
    const viJson = JSON.parse(
      fs.readFileSync(path.resolve('src/i18n/locales/vi/common.json'), 'utf8')
    )
    const enJson = JSON.parse(
      fs.readFileSync(path.resolve('src/i18n/locales/en/common.json'), 'utf8')
    )

    const viEntries = flattenKeys(viJson)
    const enEntries = flattenKeys(enJson)
    const viMap = new Map(viEntries)
    const enMap = new Map(enEntries)

    const missingInEn = [...viMap.keys()].filter((k) => !enMap.has(k))
    const missingInVi = [...enMap.keys()].filter((k) => !viMap.has(k))

    assert.deepEqual(missingInEn, [], `Keys missing in EN: ${missingInEn.join(', ')}`)
    assert.deepEqual(missingInVi, [], `Keys missing in VI: ${missingInVi.join(', ')}`)

    const isValidLeaf = (v) =>
      (typeof v === 'string' && v.trim().length > 0) ||
      (Array.isArray(v) &&
        v.length > 0 &&
        v.every((item) => typeof item === 'string' && item.trim().length > 0))

    for (const [k, v] of viEntries) {
      assert.ok(isValidLeaf(v), `Empty VI value for key: ${k}`)
    }
    for (const [k, v] of enEntries) {
      assert.ok(isValidLeaf(v), `Empty EN value for key: ${k}`)
    }
  })

  it('exposes complete recruiter-ready portfolio data (profile, skills, projects, timeline)', () => {
    assert.match(personalInfo.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/)
    assert.ok(personalInfo.github.startsWith('https://'))
    assert.ok(personalInfo.linkedin.startsWith('https://'))
    assert.ok(aboutMe.intro.length > 10 && aboutMe.introEn.length > 10)

    assert.ok(projects.length >= 4)
    for (const proj of projects) {
      assert.ok(proj.title && proj.description && proj.descriptionEn)
      assert.ok(Array.isArray(proj.tags) && proj.tags.length > 0)
    }

    for (const group of ['frontend', 'backend', 'tools']) {
      assert.ok(Array.isArray(skills[group]) && skills[group].length >= 3)
      for (const s of skills[group]) {
        assert.ok(s.name && s.level >= 0 && s.level <= 100)
      }
    }

    assert.ok(experience.length >= 1 && education.length >= 1 && awards.length >= 1)
  })

  it('produces localized AI Companion local replies with expected action pills', async () => {
    assert.equal(isEdgeAIConfigured(), false)

    const cvRes = await askPortfolioCompanion({ message: 'cv recruiter', lang: 'en' })
    assert.equal(cvRes.mode, 'local')
    assert.ok(cvRes.reply.length > 20)
    assert.ok(cvRes.actions.some((a) => a.type === 'quickcv'))

    const projRes = await askPortfolioCompanion({ message: 'dự án nổi bật', lang: 'vi' })
    assert.equal(projRes.mode, 'local')
    assert.ok(projRes.actions.some((a) => a.type === 'panel' && a.target === 'projects'))

    const secretRes = await askPortfolioCompanion({ message: 'NOVA42 secret', lang: 'en' })
    assert.equal(secretRes.mode, 'local')
    assert.ok(secretRes.actions.some((a) => a.type === 'laser'))
  })
})
