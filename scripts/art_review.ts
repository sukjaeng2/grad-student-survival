// Inspect the exact sprite sources used by the live game. No in-game QA API is required.
// npx tsx scripts/art_review.ts [http://127.0.0.1:4173/] [--sheets] [--baseline]
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, type Page, type Browser } from 'playwright-core'
import { build } from 'esbuild'
import { bossRounds, bosses, journals, reviewsAt } from '../src/data/catalog'
import { enemies } from '../src/data/contentDb'
import { Battle } from '../src/engine/battle'
import { maxHP, newRun } from '../src/engine/run'
import { key } from '../src/engine/save'

const args = process.argv.slice(2)
const baseline = args.includes('--baseline')
const out = resolve(
  'review_artifacts/6.5',
  baseline ? 'baseline' : '',
  args.includes('--sheets') ? 'sprites' : '',
)
const web = args.find((a) => /^https?:/.test(a)) ?? 'http://127.0.0.1:4173/'
const offline = pathToFileURL(resolve('대학원생 키우기.html')).href
const failures: string[] = []
const strips: string[] = []
const signatures = new Map<string, Set<string>>()
const tag = (kind: number, combined = false) => String(kind).padStart(2, '0') + (combined ? 'G' : '')
const kinds = [
  ...Array.from({ length: 37 }, (_, i) => i),
  ...bossRounds.map((_, i) => 40 + i),
  ...journals.map((_, i) => 50 + i),
  59,
  60,
  61,
].map((kind, i) => {
  const id = tag(kind, i >= 58)
  const name =
    kind < 34
      ? enemies[kind].name
      : kind < 40
        ? ['잡일', '긴급 연구비', '보충 그림'][kind - 34]
        : kind < 50
          ? bosses[kind - 40][0]
          : journals[kind - 50].name
  return { id, kind, name, gold: id.endsWith('G') }
})

interface Capture {
  id: string
  round: number
  expected: string[]
  saved: string
  matched: string[]
  poses: Record<string, number>
  arenaHash: string
  elapsed: number
  finalFrame: string[]
}
type ArtWindow = Window & {
  ArtSource: { enemySprite: (k: number, f: number, joint: boolean) => HTMLCanvasElement }
  artNextFrame: () => void
  artDraws: Set<HTMLCanvasElement>
  artLast: Set<HTMLCanvasElement>
}

async function sheets(browser: Browser) {
  const source = await build({
    ...(baseline
      ? {
          stdin: {
            contents: execFileSync('git', ['show', '84f72069:src/render/lab.ts'], { encoding: 'utf8' }),
            loader: 'ts' as const,
            resolveDir: resolve('src/render'),
          },
        }
      : { entryPoints: ['src/render/lab.ts'] }),
    bundle: true,
    format: 'iife',
    globalName: 'ArtSource',
    write: false,
  })
  const page = await browser.newPage()
  await page.setContent('<meta charset="utf-8">')
  await page.addScriptTag({ content: source.outputFiles[0].text })
  const metrics = []
  // Limit each review sheet to 13 rows to keep details legible at ordinary zoom levels.
  for (const [first, last] of [
    [0, 12],
    [12, 24],
    [24, 37],
    [37, 45],
    [45, 53],
    [53, 61],
  ]) {
    const group = kinds.slice(first, last)
    const file = 'frames-' + group[0].id + '-' + group.at(-1)!.id + '.png'
    const data = await page.evaluate((rows) => {
      const { enemySprite } = (window as unknown as ArtWindow).ArtSource
      const canvas = document.createElement('canvas')
      canvas.width = 1664
      canvas.height = 90 + rows.length * 174
      const g = canvas.getContext('2d')!
      g.imageSmoothingEnabled = false
      g.fillStyle = '#15132a'
      g.fillRect(0, 0, canvas.width, canvas.height)
      g.fillStyle = '#ffca76'
      g.font = 'bold 23px "Malgun Gothic",sans-serif'
      g.fillText('도트 원본 검수  ·  6.5', 24, 42)
      for (let i = 0; i < 8; i++) g.fillText('F' + i, 364 + i * 170, 42)
      const metrics = rows.map(({ kind, name, id, gold }, i) => {
        const y = 69 + i * 174
        const frames = Array.from({ length: 8 }, (_, f) => enemySprite(kind, f, gold))
        const n = frames[0].width,
          scale = Math.max(1, Math.floor(160 / n)),
          extent = n * scale
        const png = frames.map((a) => a.toDataURL())
        const strip = document.createElement('canvas')
        strip.width = n * 8
        strip.height = n
        const line = strip.getContext('2d')!
        frames.forEach((sprite, frame) => line.drawImage(sprite, n * frame, 0))
        g.fillStyle = '#262441'
        g.fillRect(18, y, 1628, 166)
        g.fillStyle = gold ? '#ffcb78' : '#80e7de'
        g.font = 'bold 21px "Malgun Gothic",sans-serif'
        g.fillText(id + (gold ? '  합동 심사' : ''), 34, y + 46)
        g.fillStyle = '#fff2de'
        g.font = 'bold 17px "Malgun Gothic",sans-serif'
        g.fillText(name, 34, y + 85, 228)
        g.fillStyle = '#bdc1e1'
        g.font = '16px "Malgun Gothic",sans-serif'
        g.fillText(n + ' × ' + n + ' px   ·   ' + scale + '배', 34, y + 121)
        for (let f = 0; f < 8; f++)
          g.drawImage(
            frames[f],
            292 + 170 * f + Math.floor((160 - extent) / 2),
            y + Math.floor((166 - extent) / 2),
            extent,
            extent,
          )
        return {
          id,
          kind,
          name,
          size: n,
          unique: new Set(png).size,
          strip: strip.toDataURL(),
          frames: png,
          cached: frames.every((a, f) => a.width === n && a.height === n && a === enemySprite(kind, f, gold)),
        }
      })
      return { metrics, sheet: canvas.toDataURL() }
    }, group)
    await writeFile(resolve(out, file), Buffer.from(data.sheet.split(',')[1], 'base64'))
    for (const { frames, strip, ...row } of data.metrics) {
      const size = row.size * Math.floor(160 / row.size)
      strips.push(
        `<figure><i style="width:${size}px;height:${size}px;background-image:url(${strip})"></i><figcaption><b>${row.id}</b> ${row.name}</figcaption></figure>`,
      )
      for (const png of frames) {
        if (!signatures.has(png)) signatures.set(png, new Set())
        signatures.get(png)!.add(row.id)
      }
      if (!baseline && (row.kind < 40 ? row.size < 32 || row.size > 64 : row.size < 64))
        failures.push('size ' + row.id)
      if (row.unique < (baseline ? 4 : 8) || !row.cached) failures.push('frame ' + row.id)
      metrics.push({ ...row, file })
    }
  }
  await page.close()
  await writeFile(resolve(out, 'frames.json'), JSON.stringify(metrics, null, 2))
  console.log(
    'Sprite variants',
    metrics.length,
    'sizes',
    Array.from(new Set(metrics.map((r) => r.size))),
    'minimum unique frames',
    Math.min(...metrics.map((r) => r.unique)),
  )
  return Array.from(new Set(metrics.map((m) => m.file)))
}

// For ordinary enemies choose two legal enemies of the same career band, one from
// the event add-on and another from the normal round generator. Give them room.
const pairs = new Map<number, number[]>([
  [3, [0, 1]],
  [6, [3, 2]],
  [12, [4, 5]],
  [16, [7, 6]],
  [23, [10, 8]],
  [32, [12, 13]],
  [41, [19, 18]],
  [44, [16, 17]],
  [46, [25, 24]],
  [49, [20, 23]],
  [51, [27, 28]],
  [54, [26, 33]],
  [56, [31, 30]],
])
const rounds = [1, ...pairs.keys(), ...bossRounds, ...journals.map((j) => j.round), 57, 58, 59].sort(
  (a, b) => a - b,
)
function scenario(round: number) {
  const pair = pairs.get(round)
  const expected = [...(pair ?? []), ...reviewsAt(round).map((i) => i + 50)]
  if (round === 1) expected.push(35)
  if (bossRounds.includes(round)) expected.push(40 + bossRounds.indexOf(round))
  for (let i = 1; i <= 2000; i++) {
    const r = newRun(Math.imul(i, 2654435761), 0, [1, 2], 2)
    r.round = round
    r.level = Math.ceil(round * 1.35)
    r.stats[2] = Math.min(5, Math.floor(round / 8))
    r.hp = maxHP(r)
    r.female = round % 2 === 1
    r.gold = 100 + round * 9
    if (pair) r.extra = pair[0]
    const b = new Battle(structuredClone(r))
    if (!expected.every((k) => b.units.some((u) => u.kind === k))) continue
    if (
      pair &&
      b.units.some(
        (u, j) =>
          Math.abs(u.y) > 214 || b.units.slice(j + 1).some((v) => Math.hypot(u.x - v.x, u.y - v.y) < 120),
      )
    )
      continue
    if (round === 38) expected.push(34)
    if (round === 47) expected.push(36)
    const frames =
      ({ 14: 14, 38: 55, 42: 4, 48: 18 } as Record<number, number>)[round] ??
      (bossRounds.includes(round) ? 29 : 24)
    return { r, expected: expected.map((k) => tag(k, round >= 57 && k >= 50)), frames }
  }
  throw new Error('No matching seed for ' + round + 'R')
}

// The isolated browser's clock advances at 50 ms per frame. Read-only draw
// logging records source images without changing any image, draw call or pose.
const observe = `
  let t=performance.now(),callback
  // Match random particle trajectories in the two captures.
  let seed=921
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  window.requestAnimationFrame=fn=>{callback=fn;return 1}
  window.artDraws=new Set()
  window.artLast=new Set()
  window.artNextFrame=()=>{
    window.artLast.clear()
    callback(t+=50)
  }
  const original=CanvasRenderingContext2D.prototype.drawImage
  CanvasRenderingContext2D.prototype.drawImage=function(img,...rest){
    if(this.canvas.id==='arena'&&img instanceof HTMLCanvasElement&&img.width===img.height){
      window.artDraws.add(img)
      window.artLast.add(img)
    }
    return original.call(this,img,...rest)
  }
  localStorage.setItem('grad-survival:auto-update','off')
  localStorage.setItem('${key}prefs',JSON.stringify({mute:true,volume:0,music:false,numbers:true,reduced:false,range:true}))
`
function decode(images: string[]) {
  return Array.from(new Set(images.flatMap((png) => [...(signatures.get(png) ?? [])]))).sort()
}
async function inspectRound(
  page: Page,
  url: string,
  id: string,
  fixture: ReturnType<typeof scenario>,
): Promise<Capture> {
  const {
    r: { round },
    expected,
    frames,
  } = fixture
  const target = new URL(url)
  target.searchParams.set('artRound', String(round))
  await page.goto(target.href)
  await page.locator('[data-act=continue]').waitFor()
  const actual = await page.evaluate(async (count) => {
    const w = window as unknown as ArtWindow
    await document.fonts.ready
    w.artNextFrame()
    document.querySelector<HTMLButtonElement>('[data-act=continue]')!.click()
    for (let i = 0; i < count; i++) w.artNextFrame()
    const canvas = document.querySelector<HTMLCanvasElement>('#arena')!
    return {
      round: Number(document.querySelector('.round strong')?.textContent?.split('/')[0]),
      size: [canvas.width, canvas.height],
      smoothing: canvas.getContext('2d')!.imageSmoothingEnabled,
      painted: Array.from(w.artDraws, (a) => a.toDataURL()),
      last: Array.from(w.artLast, (a) => a.toDataURL()),
    }
  }, frames)
  assert.equal(actual.round, round)
  assert.deepEqual(actual.size, [960, 600])
  assert.equal(actual.smoothing, false)
  const saved = id + '-' + String(round).padStart(2, '0') + 'R.png'
  const matched = decode(actual.painted)
  let finalFrame = decode(actual.last),
    extra = 0
  // An enemy can briefly be replaced by a white hit silhouette. Advance real
  // frames until the coloured sprite itself is visible in the saved screenshot.
  while (extra < 5 && expected.some((k) => !finalFrame.includes(k))) {
    finalFrame = decode(
      await page.evaluate(() => {
        const w = window as unknown as ArtWindow
        w.artNextFrame()
        return Array.from(w.artLast, (a) => a.toDataURL())
      }),
    )
    extra++
  }
  await page.screenshot({ path: resolve(out, saved), animations: 'disabled' })
  const arenaHash = createHash('sha256')
    .update(await page.evaluate(() => document.querySelector<HTMLCanvasElement>('#arena')!.toDataURL()))
    .digest('hex')
  const poses: Record<string, number> = {}
  for (const png of new Set(actual.painted))
    for (const sprite of signatures.get(png) ?? []) poses[sprite] = (poses[sprite] ?? 0) + 1
  if (round >= 58)
    for (const kind of expected)
      if ((poses[kind] ?? 0) < 4) failures.push(saved + ' · ' + kind + ' fewer than four in-game poses')
  for (const kind of expected)
    if (!finalFrame.includes(kind)) failures.push(saved + ' · ' + kind + ' missing')
  return {
    id,
    round,
    expected,
    saved,
    matched,
    finalFrame,
    poses,
    arenaHash,
    elapsed: (frames + extra) * 0.05,
  }
}
async function capture(browser: Browser, url: string, id: string) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(8000)
  page.on('pageerror', (err) => failures.push(id + ' ' + err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') failures.push(id + ' ' + msg.text())
  })
  page.on('request', (req) => {
    if (id === 'offline' && /^https?:/.test(req.url())) failures.push('offline request')
  })
  try {
    // Seed each document before the game reads its checkpoint. In particular,
    // file: navigation may give a new renderer a different local storage area.
    const fixtures = rounds.map(scenario)
    const snapshots = Object.fromEntries(fixtures.map(({ r }) => [r.round, JSON.stringify(r)]))
    await page.addInitScript({ content: observe })
    await page.addInitScript(
      ({ storageKey, snapshots }) => {
        const round = new URL(location.href).searchParams.get('artRound')
        if (round && snapshots[round]) localStorage.setItem(storageKey, snapshots[round])
      },
      { storageKey: key + 'run', snapshots },
    )
    const shots: Capture[] = []
    for (const fixture of fixtures) {
      const entry = await inspectRound(page, url, id, fixture)
      shots.push(entry)
      console.log(entry.saved, 'expected', entry.expected.join(','), 'captured', entry.finalFrame.join(','))
    }
    const seen = new Set(shots.flatMap((shot) => shot.finalFrame))
    for (const sprite of kinds) if (!seen.has(sprite.id)) failures.push(id + ' missing ' + sprite.id)
    console.log(id, seen.size, 'sprite variants visible on the final frames')
    return shots
  } finally {
    await page.close()
  }
}

async function gallery(files: string[], shots: Capture[]) {
  const tiles = rounds
    .map((round) => {
      const records = shots.filter((s) => s.round === round)
      if (!records.length) return ''
      const title =
        (round === 1
          ? '긴급 연구비'
          : pairs
              .get(round)
              ?.map((i) => enemies[i].name)
              .join(' · ')) ||
        bosses[bossRounds.indexOf(round)]?.[0] ||
        reviewsAt(round)
          .map((i) => journals[i].name)
          .join(' · ')
      return (
        '<h3>' +
        round +
        'R　' +
        title +
        '</h3><section>' +
        records
          .map(
            (s) =>
              '<a href="' +
              s.saved +
              '"><img loading="lazy" src="' +
              s.saved +
              '" alt="' +
              s.id +
              ' ' +
              round +
              'R">' +
              (s.id === 'web' ? '웹' : '오프라인') +
              '　' +
              s.elapsed.toFixed(2) +
              '초　·　대상 ' +
              s.expected.join(' / ') +
              '</a>',
          )
          .join('') +
        '</section>'
      )
    })
    .join('')
  const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>대학원생 키우기 · 6.5 아트 검수</title>
  <style>body{max-width:1700px;margin:32px auto;padding:0 4%;background:#15132a;color:#fff0d6;font:16px/1.7 system-ui}
  h2,h3{margin-top:2em;color:#ffce79}section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
  a{color:#8ff0e0;text-decoration:none}a:hover{text-decoration:underline}img{width:100%;display:block}p{color:#cdcbea;max-width:72em}nav a{display:inline-block;padding:.3em .8em;margin:4px;background:#2d2850}
  @media(max-width:850px){section{grid-template-columns:1fr}}
  details{background:#201f39;margin:1em 0}summary{cursor:pointer;padding:12px;color:#ffce79}
  .poses{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:5px;padding:5px}
  figure{display:flex;flex-direction:column;align-items:center;justify-content:center;margin:0;background:#292649;padding:10px}
  figure i{display:block;image-rendering:pixelated;background-position-x:calc(var(--pose,0) * 100% / 7);background-size:800% 100%}
  figcaption{text-align:center;font-size:14px;word-break:keep-all}figcaption b{color:#7ce6d0}
  .controls{position:sticky;top:0;padding:10px;background:#15132a;z-index:1}
  button{padding:6px 12px;font:inherit;border:1px solid #605e85;color:inherit;background:#272544;cursor:pointer;margin-right:10px}
  </style>
  <h1>대학원생 키우기 · 6.5 아트 검수</h1>
  <p>${shots.length ? '웹과 오프라인 배포본에서 같은 테스트 저장 기록을 이어 플레이했습니다. 각 화면을 누르면 실제 크기로 열립니다. ' + [...pairs.keys()].join('·') + 'R은 일반 적을 비교하기 위해 해당 구간의 추가 적을 지정했습니다.' : '원본 프레임만 추출한 예비 시트입니다.'}</p>
  <h2>스프라이트 원본과 프레임</h2>
  <details id="sequences"><summary>61종 애니메이션을 재생하거나 한 프레임씩 보기</summary>
  <div class="controls"><button id="toggle">재생</button><button id="step">다음 프레임</button><output>F0</output></div>
  <div class="poses">${strips.join('')}</div></details>
  <script>
  const sequences=document.querySelector('#sequences'), toggle=document.querySelector('#toggle')
  let frame=0, timer
  function step(){ frame=(frame+1)%8; sequences.style.setProperty('--pose', frame);document.querySelector('output').value='F'+frame }
  function play(on){clearInterval(timer);timer=on?setInterval(step,100):null; toggle.textContent=on?'일시정지':'재생'}
  sequences.ontoggle=()=>play(sequences.open && !matchMedia('(prefers-reduced-motion: reduce)').matches)
  toggle.onclick=()=>play(!timer)
  document.querySelector('#step').onclick=()=>{play(false);step()}
  </script>
  <p>각 시트는 원본 크기와 정수 배율을 표시합니다. G는 금빛 합동 심사입니다.</p>
  <nav>${files.map((file) => '<a href="' + file + '">' + file.slice(7, -4).replace('-', ' ~ ') + '</a>').join('')}</nav>
  ${tiles ? '<h2>실제 전투 화면</h2>' + tiles : ''}</html>`
  await writeFile(resolve(out, 'index.html'), html)
}
async function run() {
  await mkdir(out, { recursive: true })
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const files = await sheets(browser)
    const shots: Capture[] = []
    if (!args.includes('--sheets')) {
      shots.push(...(await capture(browser, web, 'web')))
      shots.push(...(await capture(browser, offline, 'offline')))
      for (const shot of shots.filter((s) => s.id === 'web'))
        if (shot.arenaHash !== shots.find((s) => s.id === 'offline' && s.round === shot.round)?.arenaHash)
          failures.push(shot.round + 'R · arena mismatch')
    }
    await gallery(files, shots)
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL(resolve(out, 'index.html')).href)
    await page.locator('summary').click()
    assert.equal(await page.locator('.poses figure').count(), kinds.length)
    await page.locator('#step').click()
    assert.equal(await page.locator('output').textContent(), 'F1')
    await page.locator('#toggle').click()
    await page.waitForFunction(() => document.querySelector('output')!.textContent !== 'F1')
    await page.locator('#toggle').click()
    await page
      .locator('.poses figure')
      .first()
      .screenshot({ path: resolve(out, 'preview.png') })
    await page.close()
    await writeFile(
      resolve(out, 'report.json'),
      JSON.stringify({ browser: browser.version(), shots, failures }, null, 2),
    )
    assert.deepEqual(failures, [])
    console.log(
      'Captured',
      shots.length,
      'screens and',
      files.length,
      'sheets. Automated flags',
      failures.length,
    )
  } finally {
    await browser.close()
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
