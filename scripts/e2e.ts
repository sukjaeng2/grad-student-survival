import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium, type Page } from 'playwright-core'
import { checkUpdates } from './update_e2e'

const output = resolve('review_artifacts')
const target = new URL(process.argv[2] || 'http://127.0.0.1:4173/')
const qaURL = new URL(target)
qaURL.searchParams.set('qa', '1')
type Snapshot = {
  round: number
  hp: number
  units: number
  papers: number
  if10: number
  screen: string
  overlay: string
  ticks: number
  renderMs?: number
}
type QAWindow = Window & { qa: (scene: string) => Snapshot }
const scene = async (page: Page, name: string) =>
  page.evaluate((s) => (window as unknown as QAWindow).qa(s), name)

async function launch() {
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch({ channel, headless: true })
    } catch (error) {
      if (!channel) throw error
    }
  }
  throw new Error('Headless Chromium unavailable')
}

async function baseline(page: Page) {
  // Headless Chromium on some displays runs below 60 Hz even on a blank tab.
  const fps = await page.evaluate(async () => {
    const first = await new Promise<number>(requestAnimationFrame)
    let t = first,
      count = 0
    while (t - first < 2_500) {
      t = await new Promise<number>(requestAnimationFrame)
      count++
    }
    return Number(((1000 * count) / (t - first)).toFixed(2))
  })
  console.log('Blank-tab reference', fps, 'FPS')
  return fps
}

async function stress(page: Page, blankFPS: number) {
  await scene(page, 'stress')
  await page.waitForTimeout(1_000)
  await page.screenshot({ path: resolve(output, '20-stress-500.png') })
  const cdp = await page.context().newCDPSession(page)
  const sample = async () => {
    await cdp.send('HeapProfiler.collectGarbage')
    const { usedSize } = await cdp.send('Runtime.getHeapUsage')
    const { nodes } = await cdp.send('Memory.getDOMCounters')
    return { heapMiB: Number((usedSize / 1048576).toFixed(3)), nodes }
  }
  const before = await sample()
  const frames = await page.evaluate(async () => {
    const dt: number[] = []
    const counts: number[] = [],
      draws: number[] = []
    const first = await new Promise<number>(requestAnimationFrame)
    let previous = first
    while (previous - first < 10_000) {
      const t = await new Promise<number>(requestAnimationFrame)
      dt.push(t - previous)
      previous = t
      if (dt.length % 4 === 0) {
        const { units, renderMs } = (window as unknown as QAWindow).qa('state')
        counts.push(units)
        if (renderMs != null) draws.push(renderMs)
      }
    }
    const duration = previous - first
    dt.sort((a, b) => a - b)
    draws.sort((a, b) => a - b)
    return {
      seconds: duration / 1_000,
      frames: dt.length,
      fps: Number(((dt.length * 1000) / duration).toFixed(2)),
      p95ms: Number(dt[Math.floor(dt.length * 0.95)].toFixed(2)),
      worstMs: Number(dt.at(-1)!.toFixed(2)),
      over33ms: dt.filter((x) => x > 33.4).length,
      minUnits: Math.min(...counts),
      maxUnits: Math.max(...counts),
      renderP95ms: draws.length ? Number(draws[Math.floor(draws.length * 0.95)].toFixed(2)) : undefined,
    }
  })
  const after = await sample()
  await cdp.detach()
  const data = { blankFPS, ...frames, before, after }
  console.log('10-second stress sample', data)
  await writeFile(resolve(output, 'stress.json'), JSON.stringify(data, null, 2))
  assert.ok(frames.minUnits >= 500, 'fewer than 500 live units in stress scene')
  return data
}

async function play(page: Page) {
  const shots: string[] = []
  const layout: { id: string; overflow: string[] }[] = []
  const act = (name: string, id?: number) =>
    page.locator('[data-act="' + name + '"]' + (id == null ? '' : '[data-id="' + id + '"]') + ':visible')
  const click = async (name: string, id?: number) => act(name, id).first().click()
  const shot = async (id: string) => {
    await page.evaluate(() => document.fonts.ready.then(() => true))
    // Re-rendered panels run a short entrance fade, including after a radio selection.
    await page.waitForTimeout(260)
    await page.screenshot({ path: resolve(output, id + '.png') })
    const overflow = await page.evaluate(() => {
      const warnings: string[] = []
      const root = document.documentElement
      if (root.scrollWidth > innerWidth + 1 || root.scrollHeight > innerHeight + 1) warnings.push('viewport')
      for (const el of document.querySelectorAll('button')) {
        if (!el.clientHeight || !el.clientWidth) continue
        if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2)
          warnings.push((el.dataset.act || el.className) + ' ' + el.innerText.slice(0, 25))
      }
      return warnings
    })
    if (overflow.length) {
      layout.push({ id, overflow })
      console.log('Check layout', id, overflow)
    }
    shots.push(id)
    console.log('Screen', id)
  }
  const freezeShot = async (name: string, id: string, delay = 95) => {
    await scene(page, name)
    await page.waitForTimeout(delay)
    await scene(page, 'freeze')
    await shot(id)
    await scene(page, 'unfreeze')
  }

  const blankFPS = await baseline(page)
  await page.goto(qaURL.href)
  await act('start').first().waitFor()
  await shot('01-title')
  await click('settings')
  const auto = page.locator('#autoUpdate')
  await auto.uncheck()
  await shot('01b-opt-out')
  await auto.check()
  await click('close')
  for (const [width, height] of [
    [1024, 576],
    [1536, 960],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(() => {
      const rect = document.getElementById('stage')!.getBoundingClientRect()
      return (
        rect.top >= -1 &&
        rect.left >= -1 &&
        rect.bottom <= innerHeight + 1 &&
        rect.right <= innerWidth + 1 &&
        (Math.abs(rect.width - innerWidth) < 1 || Math.abs(rect.height - innerHeight) < 1)
      )
    })
  }
  await click('start')
  for (const difficulty of [0, 1, 2, 0]) {
    await click('difficulty', difficulty)
    assert.equal(await page.locator('.portrait h2').innerText(), '학부연구생')
    assert.match(await page.locator('.portrait b').innerText(), /^1R\s*·\s*Lv\.1$/)
    assert.equal(await page.locator('[data-act=preview], .track, .portrait button').count(), 0)
    assert.doesNotMatch(await page.locator('.fields').innerText(), /학사|석사|박사|포닥|교수/)
  }
  await click('female', 0)
  await page.locator('#name').fill('한연구')
  await shot('02-create-male')
  await click('female', 1)
  await page.locator('#name').fill('박은하')
  await shot('03-create-female')
  await click('setup')
  await act('lab').first().waitFor()
  await act('lab').nth(0).click()
  await act('lab').nth(1).click()
  await shot('04-lab')
  await click('confirmLabs')
  await act('starter').first().click()
  await act('go').waitFor()
  await shot('05-shop')
  await click('go')
  assert.equal(await act('path').count(), 0)
  await page.locator('#arena').waitFor()
  await page.waitForTimeout(1_200)
  await shot('06-round-01')
  const first = await scene(page, 'state')
  assert.equal(first.round, 1)
  assert.equal(await page.locator('.who b').innerText(), '학부연구생')
  assert.ok(first.hp > 0)
  assert.ok((await page.locator('body').innerText()).includes('박은하'))
  await page.keyboard.press('Space')
  const paused = await scene(page, 'state')
  assert.equal(paused.overlay, 'pause')
  await page.waitForTimeout(120)
  assert.equal((await scene(page, 'state')).ticks, paused.ticks)
  await page.keyboard.press('Space')
  assert.equal((await scene(page, 'state')).overlay, '')
  await click('range')
  assert.ok((await act('range').innerText()).includes('OFF'))
  await click('range')
  await click('pause')
  await click('home')
  assert.ok((await act('continue').innerText()).includes('박은하'))
  await click('continue')
  await page.locator('#arena').waitFor()
  assert.equal((await scene(page, 'state')).round, 1)
  await click('guide')
  await click('tab', 2)
  assert.equal(await page.locator('#modal .entry').count(), 14)
  await shot('06b-journal-guide')
  await click('close')
  await click('speed', 3)
  const checkPaths = async () => {
    assert.deepEqual(await page.locator('[data-act=path]:enabled strong').allTextContents(), [
      '일반 전투',
      '고급 전투',
      '이벤트',
    ])
    assert.equal(await act('choice').count(), 0)
  }
  const waitForDecision = () =>
    page.locator('[data-act=pick]:visible,[data-act=path]:visible').first().waitFor({ timeout: 18_000 })
  // Lab rules can delay the first level until after the first route choice.
  for (let i = 0; i < 4; i++) {
    await waitForDecision()
    if (await act('pick').count()) break
    await checkPaths()
    await click('path', 0)
    assert.equal(await page.locator('.waveTitle b').innerText(), '일반 전투')
  }
  assert.equal(await act('pick').count(), 3)
  await shot('07-level-choice')
  await act('pick').first().click()
  for (let i = 0; i < 8; i++) {
    await waitForDecision()
    if (!(await act('pick').count())) break
    await act('pick').first().click()
  }
  await checkPaths()
  await shot('07b-paths')
  await click('fusion')
  await click('close')
  await checkPaths()
  await click('path', 1)
  await page.locator('#arena').waitFor()
  const highRound = (await scene(page, 'state')).round
  assert.equal(await page.locator('.waveTitle b').innerText(), '고급 전투')
  await page.reload()
  await click('continue')
  await page.locator('#arena').waitFor()
  assert.equal((await scene(page, 'state')).round, highRound)
  assert.equal(await page.locator('.waveTitle b').innerText(), '고급 전투')

  await scene(page, 'shop')
  await click('reroll')
  const stock = await act('relic').count()
  await act('relic').first().click()
  assert.equal(await act('relic').count(), stock - 1)
  await click('fusion')
  await act('fuse', 6).waitFor()
  await shot('08-fuse-ready')
  await click('fuse', 6)
  assert.equal(await act('fuse', 6).innerText(), '보유')
  await shot('09-fused')
  await click('close')
  await scene(page, 'path59')
  await checkPaths()
  assert.match(await page.locator('#root h2').innerText(), /CNS 합동 심사/)
  await shot('09b-cns-paths')
  await click('path', 2)
  assert.equal(await act('choice').count(), 2)
  assert.equal(await act('path').count(), 0)
  await shot('10-event')
  await page.locator('[data-act=choice]:enabled').first().click()
  await act('next').waitFor()
  assert.ok((await page.locator('blockquote').innerText()).length)
  assert.equal(await act('choice').count(), 0)
  assert.equal(await page.locator('#arena').count(), 0)
  await shot('11-event-result')
  await click('next')
  await page.locator('#arena').waitFor()
  assert.equal((await scene(page, 'state')).round, 59)
  assert.match(await page.locator('.waveTitle b').innerText(), /CNS/)
  await scene(page, 'event')
  assert.match(await act('choice', 1).innerText(), /HP 가득 참/)
  await scene(page, 'shop')
  await click('go')
  await checkPaths()
  await click('path', 0)
  await page.locator('#arena').waitFor()
  assert.equal(await page.locator('.waveTitle b').innerText(), '일반 전투')
  await scene(page, 'promotion')
  await act('promote').waitFor()
  await page.waitForTimeout(2_700)
  await shot('12-promotion')
  await click('promote')
  assert.equal((await scene(page, 'state')).round, 41)
  if (await act('go').isVisible()) await click('go')
  await page.locator('#arena').waitFor()
  assert.equal(await page.locator('.stat.prof small').count(), 5)
  await shot('13-professor')

  await freezeShot('lv1', '14-lv1')
  await freezeShot('lv5', '15-lv5')
  await freezeShot('legend', '16-legend')
  await freezeShot('journal', '17-journal', 250)
  await freezeShot('shield', '18-shield-break', 110)
  await scene(page, 'journal')
  await freezeShot('orb', '19-orbs', 200)
  const measured = await stress(page, blankFPS)

  await scene(page, 'journal')
  const before = await scene(page, 'state')
  await scene(page, 'stamp')
  await page.locator('#stamp').filter({ hasText: 'ACCEPTED!' }).waitFor()
  await page.waitForTimeout(220)
  await shot('21-accepted')
  const after = await scene(page, 'state')
  assert.equal(after.papers, before.papers + 1)
  assert.equal(after.if10 - before.if10, 505)
  assert.ok((await page.locator('#papers').innerText()).includes('IF'))
  await page.locator('#stamp > div').first().waitFor({ state: 'detached' })
  for (const round of [55, 60]) {
    await scene(page, 'boss' + round)
    await page.waitForTimeout(1_350)
    const s = await scene(page, 'state')
    assert.equal(s.round, round)
    assert.equal(await page.locator('.stat.prof[title*="효과 100% 계승"]').count(), 5)
    await shot(round === 55 ? '22-boss-55' : '23-boss-60')
    if (round === 60) {
      const funds = await page.locator('#gold .fbValue').innerText()
      await page.locator('[data-act=heal]:enabled').waitFor({ timeout: 6_000 })
      const hurt = await scene(page, 'state')
      assert.equal(await page.locator('#gold .fbValue').innerText(), funds)
      await click('heal')
      assert.ok((await scene(page, 'state')).hp > hurt.hp)
    }
  }
  await scene(page, 'win')
  await act('answer').waitFor()
  await shot('24-phone')
  await click('answer')
  await act('png').waitFor()
  await shot('25-nobel')
  const waiting = page.waitForEvent('download')
  await click('png')
  const download = await waiting
  const path = resolve(output, '26-certificate.png')
  await download.saveAs(path)
  const png = await readFile(path)
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.ok(png.readUInt32BE(16) >= 600)
  assert.ok(png.readUInt32BE(20) >= 400)
  await click('endless')
  assert.ok((await scene(page, 'state')).round > 60)
  if (await act('go').isVisible()) await click('go')
  await shot('27-endless')
  return { shots, layout, stress: measured, certificate: [png.readUInt32BE(16), png.readUInt32BE(20)] }
}

async function gallery(report: Awaited<ReturnType<typeof play>>, version: string) {
  const s = report.stress
  const captions = [
    '타이틀',
    '캐릭터 생성 · 남성',
    '캐릭터 생성 · 여성',
    '연구실 선택',
    '1R 상점',
    '1R 전투',
    '레벨업 선택지',
    '조합 준비',
    '조합 결과',
    '이벤트 · 두 가지 선택',
    '이벤트 결과',
    '41R 임용',
    '조교수 능력치',
    '기본 무기 Lv.1',
    '기본 무기 Lv.5',
    '전설 무기',
    '저널의 심사 실드',
    '실드 파괴와 체력 잔상',
    '경험치와 연구비 오브',
    '500개체 부하 테스트',
    '저널 게재 승인',
    '55R 나카소네상',
    '60R 노벨위원회',
    '스톡홀름에서 온 전화',
    '노벨상 결과 카드',
    '저장한 PNG 원본',
    '보너스 무한 모드',
  ]
  const group = (heading: string, ids: number[]) =>
    '<h2>' +
    heading +
    '</h2><section>' +
    ids
      .map((i) => {
        const source =
          i === 26
            ? '26-certificate.png'
            : report.shots.find((s) => s.startsWith(String(i).padStart(2, '0') + '-')) + '.png'
        return (
          '<a href="' +
          source +
          '"><img loading="lazy" src="' +
          source +
          '" alt="' +
          captions[i - 1] +
          '">' +
          captions[i - 1] +
          '</a>'
        )
      })
      .join('') +
    '</section>'
  const doc = `<!doctype html><html lang="ko"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>대학원생 키우기 · 브라우저 플레이 검증</title>
  <style>
    body{font:16px/1.6 system-ui,sans-serif;margin:4vw auto;padding:0 3vw;max-width:1550px;background:#15132a;color:#f3eedb;word-break:keep-all}
    h1{font-size:clamp(1.4rem,4vw,2.7rem);margin:.2em 0}h2{font-size:1.25em;margin:2em 0 .75em;color:#ffce79}
    header{color:#6be4c5;font-weight:650}p{color:#cbc5e3;max-width:72em}section{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
    a{color:#f3eedb;text-decoration:none;font-size:.93rem}a:hover{color:#6be4c5}
    img{width:100%;display:block;margin-bottom:.45rem;image-rendering:pixelated;outline:1px solid #423d60}
    a:hover img{outline:2px solid #6be4c5}@media(max-width:900px){section{grid-template-columns:1fr}}
  </style>
  <header>Chromium ${version} · 1280 × 720 · 콘솔 오류 0건</header>
  <h1>대학원생 키우기 플레이 검증</h1>
  <p>각 화면을 누르면 원본 이미지를 볼 수 있습니다. 브라우저에서 첫 레벨업까지 자동으로 플레이한 뒤 테스트 장면으로 이동해 후반 전투와 엔딩을 확인했습니다.</p>
  ${group('강화 단계별 공격 연출', [14, 15, 16])}
  ${group('심사와 전투 보상', [17, 18, 19, 21])}
  <h2>500개체 부하 측정</h2>
  <p>${s.seconds.toFixed(2)}초 동안 ${s.minUnits}~${s.maxUnits}개체를 유지했습니다. 전투 평균은 ${s.fps} FPS, 같은 브라우저의 빈 탭은 ${s.blankFPS} FPS였습니다. 프레임 간격의 95%가 ${s.p95ms}ms 이내였습니다. 가비지 수집 뒤 JavaScript 힙 사용량은 시작 시 ${s.before.heapMiB} MiB, 종료 시 ${s.after.heapMiB} MiB였습니다.</p>
  <a href="20-stress-500.png"><img style="max-width:960px" src="20-stress-500.png" alt="500개체 부하 장면"></a>
  ${group('캐릭터 생성과 첫 연구', [1, 2, 3, 4, 5, 6])}
  <p><a href="01b-opt-out.png">자동 업데이트를 끈 상태 보기 ↗</a>　<a href="06b-journal-guide.png">저널별 심사 조건과 보상 보기 ↗</a></p>
  ${group('강화와 조합, 이벤트', [7, 8, 9, 10, 11])}
  <p><a href="07b-paths.png">세 가지 선택지 보기 ↗</a>　<a href="09b-cns-paths.png">59R 합동 심사 직전 보기 ↗</a></p>
  ${group('교수 임용과 최종 심사', [12, 13, 22, 23, 24, 25])}
  ${group('수상 인증서와 다음 라운드', [26, 27])}
  </html>`
  await writeFile(resolve(output, 'index.html'), doc)
}

async function main() {
  await mkdir(output, { recursive: true })
  const browser = await launch()
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, acceptDownloads: true })
  page.setDefaultTimeout(8_000)
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.stack || e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  try {
    await checkUpdates(browser, target.href)
    const report = await play(page)
    assert.deepEqual(errors, [], 'Browser exceptions or console errors')
    await gallery(report, browser.version())
    await writeFile(
      resolve(output, 'e2e.json'),
      JSON.stringify(
        {
          browser: browser.version(),
          date: new Date().toISOString(),
          updates: 'passed',
          errors,
          ...report,
        },
        null,
        2,
      ),
    )
    console.log('Chromium E2E passed', report.shots.length, 'screens, certificate', report.certificate)
  } catch (error) {
    if (errors.length) console.error(errors)
    console.error(
      'Active screen:',
      await page
        .locator('body')
        .innerText()
        .catch(() => 'unavailable'),
    )
    await page.screenshot({ path: resolve(output, 'failure.png') }).catch(() => {})
    throw error
  } finally {
    await browser.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
