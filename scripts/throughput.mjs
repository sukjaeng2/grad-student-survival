// Capacity test only. The default browser's observed presentation rate is measured by npm run e2e.
import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('http://127.0.0.1:4173/?qa=1')
  await page.evaluate(() => window.qa('stress'))
  await page.waitForTimeout(1000)
  const timings = await page.evaluate(async () => {
    const times = []
    let fewest = Infinity
    const first = await new Promise(requestAnimationFrame)
    let prev = first
    while (prev - first < 10000) {
      const t = await new Promise(requestAnimationFrame)
      times.push(t - prev)
      prev = t
      fewest = Math.min(fewest, window.qa('state').units)
    }
    times.sort((a, b) => a - b)
    return {
      mode: 'headless, vsync off',
      seconds: (prev - first) / 1000,
      frames: times.length,
      fps: (1000 * times.length) / (prev - first),
      frameP95: times[Math.floor(0.95 * times.length)],
      fewest,
    }
  })
  console.log(timings)
  assert.deepEqual(errors, [])
  assert.ok(timings.fewest >= 500)
  await mkdir('review_artifacts', { recursive: true })
  await writeFile('review_artifacts/throughput.json', JSON.stringify(timings, null, 2))
} finally {
  await browser.close()
}
