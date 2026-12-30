import assert from 'node:assert/strict'
import type { Browser } from 'playwright-core'

/** Exercise both sides of the opt-out in an isolated browser profile. */
export async function checkUpdates(browser: Browser, url: string) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(8_000)
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (line) => {
      if (line.type() === 'error') errors.push(line.text())
    })
    const action = (name: string) =>
      page
        .locator('[data-act="' + name + '"]:visible')
        .first()
        .click()
    const status = (part: string) => page.locator('#updateStatus').filter({ hasText: part }).waitFor()
    const toggle = page.locator('#autoUpdate')
    const manifest = new URL('./version.json', url)
    const response = await context.request.get(manifest.toString())
    assert.equal(response.status(), 200)
    const current: string = (await response.json()).build
    const next = '1.0.1-' + (Date.now() + 86_400_000).toString(36)
    let build = current
    let requests = 0
    let visits = 0
    page.on('request', (req) => {
      if (req.isNavigationRequest()) visits++
    })
    await page.route(manifest.toString(), async (route) => {
      requests++
      await route.fulfill({ json: { build } })
    })

    await page.goto(url)
    await action('settings')
    await status('최신')
    assert.equal(requests, 1)
    assert.equal(await toggle.isChecked(), true)
    await toggle.uncheck()
    await page.reload()
    await action('settings')
    assert.equal(await toggle.isChecked(), false)
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await status('꺼짐')
    assert.equal(requests, 1, 'opt-out must survive reload and tab return')

    build = 'invalid!'
    await action('check')
    await status('실패')
    assert.equal(requests, 2)
    build = current
    await action('check')
    await status('최신')
    assert.equal(await toggle.isChecked(), false)
    assert.equal(requests, 3)

    await action('close')
    await action('start')
    await action('settings')
    build = next
    await toggle.check()
    await status('타이틀')
    assert.equal(visits, 2, 'do not interrupt character creation')
    await toggle.uncheck()
    await action('close')
    await action('home')
    await action('settings')
    await status('꺼짐')
    assert.equal(visits, 2, 'opt-out cancels a queued release')
    assert.equal(requests, 4)

    await toggle.check()
    await status('타이틀')
    const navigation = page.waitForEvent('load')
    await action('close')
    await navigation
    await action('settings')
    await status('배포 반영 중')
    assert.equal(visits, 3, 'reload only once for a given release')
    assert.equal(requests, 6)
    assert.deepEqual(errors, [])
    console.log('Updates OK · opt-out persists, manual check, defer, cancel, reload guard')
  } finally {
    await context.close()
  }
}
