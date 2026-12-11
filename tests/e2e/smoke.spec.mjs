/**
 * Multi-viewport Playwright E2E smoke suite for Góc Nhỏ Của Nghĩa.
 * Run against local build/preview:
 *   BASE_URL=http://127.0.0.1:4173 npm run test:e2e
 * Exits 0 cleanly with guidance if `playwright` is not installed in node_modules.
 */
import assert from 'node:assert/strict'

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:4173'
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile-portrait', width: 390, height: 844 },
  { name: 'mobile-landscape', width: 844, height: 390 },
]

async function run() {
  let playwright
  try {
    playwright = await import('playwright')
  } catch {
    console.log(
      '[E2E] Playwright is not installed locally. Install with `npm i -D playwright` to execute live browser checks.'
    )
    process.exit(0)
  }

  const browser = await playwright.chromium.launch({ headless: true })
  try {
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } })
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', (err) => errors.push(String(err)))
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text())
      })

      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 })
      await page.waitForSelector('canvas', { timeout: 15000 })

      // Verify Quick-CV direct entry renders A4 CV sheet cleanly
      await page.goto(`${BASE_URL}/?cv=1`, { waitUntil: 'domcontentloaded', timeout: 30000 })
      await page.waitForSelector('[role="dialog"]', { timeout: 10000 })

      // Verify shareable mood + space query parameters
      await page.goto(`${BASE_URL}/?preset=rainy&wall=sage&space=balcony`, {
        waitUntil: 'domcontentloaded',
        timeout: 30000,
      })
      await page.waitForSelector('canvas', { timeout: 15000 })

      assert.deepEqual(
        errors.filter((e) => !/Failed to load resource/.test(e)),
        [],
        `Console/page errors on ${vp.name}: ${errors.join(' | ')}`
      )
      await context.close()
      console.log(`[E2E] Passed ${vp.name} (${vp.width}x${vp.height})`)
    }
  } finally {
    await browser.close()
  }
}

run().catch((err) => {
  console.error('[E2E] Failed:', err)
  process.exit(1)
})
