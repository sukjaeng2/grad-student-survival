// Replay the offline UI using repeatable lab draws, a fixed starting seed and an accelerated clock.
// No debug hooks, saved states, synthetic combat results or skipped rounds.
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { resolve } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { weapons, stats, perks, jobs, job, bossRounds } from '../src/data/catalog'
import { rules, relics } from '../src/data/contentDb'
import assert from 'node:assert/strict'

async function run() {
  mkdirSync('review_artifacts', { recursive: true })
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    // Sample reference poses outside the game. A spawn can inflict damage
    // immediately, so the very first frame may already be a hit pose.
    const reference = await browser.newPage({ viewport: { width: 1200, height: 402 } })
    const bundle = await build({
      entryPoints: ['src/render/pixelSprites.ts'],
      bundle: true,
      write: false,
      format: 'iife',
      globalName: 'sprites',
    })
    await reference.addScriptTag({ content: bundle.outputFiles[0].text })
    const art = await reference.evaluate((jobs) => {
      const { character } = (
        window as unknown as {
          sprites: {
            character: (female: boolean, rank: number, frame: number, pose: string) => HTMLCanvasElement
          }
        }
      ).sprites
      return [false, true].map((female) =>
        jobs.map((_, i) => ({
          idle: character(female, i, 0, 'idle').toDataURL(),
          hit: character(female, i, 0, 'hit').toDataURL(),
        })),
      )
    }, jobs)
    const female = !process.argv.includes('--male')
    const file = 'review_artifacts/offline-run' + (female ? '' : '-male')
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    const errors: string[] = [],
      remote: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) remote.push(r.url())
    })
    // tsx wraps named functions in its __name helper, outside the browser's scope.
    await page.addInitScript({
      content: 'window.__name=(fn,name)=>Object.defineProperty(fn,"name",{value:name,configurable:true})',
    })
    await page.addInitScript(
      (seed) => {
        // Set the two initial random inputs inside this isolated game page only.
        let ix = 0
        const realRandom = Math.random
        Math.random = () => [0.01, 0.69, 0.17, 0.6][ix++] ?? realRandom()
        const native = crypto.getRandomValues.bind(crypto)
        Object.defineProperty(crypto, 'getRandomValues', {
          value: (a: Uint32Array) => {
            if (a instanceof Uint32Array && a.length === 1) {
              a[0] = seed
              return a
            }
            return native(a)
          },
        })
        // The HUD can recreate its canvas mid-wave. Record only the entry pose.
        const draw = CanvasRenderingContext2D.prototype.drawImage
        let wave = ''
        CanvasRenderingContext2D.prototype.drawImage = function (
          this: CanvasRenderingContext2D,
          source: CanvasImageSource,
          ...args: number[]
        ) {
          if (
            this.canvas.id === 'arena' &&
            source instanceof HTMLCanvasElement &&
            source.width === 64 &&
            args[0] === -64 &&
            args[1] === -74 &&
            args[2] === 128
          ) {
            const round = document.querySelector('.round strong')!.textContent!
            if (wave !== round) {
              wave = round
              Object.assign(window, { avatar: source.toDataURL() })
            }
          }
          return Reflect.apply(draw, this, [source, ...args])
        }
        let callback: FrameRequestCallback,
          now = performance.now()
        window.requestAnimationFrame = (f) => {
          callback = f
          return 1
        }
        Object.assign(window, { nextFrame: () => callback((now += 100)) })
      },
      Number(process.argv.slice(2).find((x) => !x.startsWith('--')) ?? 1),
    )
    const url = pathToFileURL(resolve('대학원생 키우기.html')).href
    await page.goto(url)
    await page.evaluate(() => document.fonts.ready)
    const result = await page.evaluate(
      async ({ priority, choices, relic, female, expected }) => {
        const one = (key: string) =>
          document.querySelector<HTMLButtonElement>('button[data-act="' + key + '"]')
        const all = (key: string) =>
          Array.from(document.querySelectorAll<HTMLButtonElement>('button[data-act="' + key + '"]:enabled'))
        const hit = (key: string) => {
          const el = one(key)
          if (!el) throw Error(key + ' missing')
          el.click()
        }
        const frame = () => (window as unknown as { nextFrame: () => void }).nextFrame()
        const names = (el: HTMLButtonElement) => el.querySelector('strong')?.textContent ?? ''
        const choose = (arr: HTMLButtonElement[], list: string[]) =>
          arr.sort((a, b) => {
            const score = (e: HTMLButtonElement) => list.findIndex((s) => e.innerText.includes(s))
            return (score(a) < 0 ? 100 : score(a)) - (score(b) < 0 ? 100 : score(b))
          })[0]
        const log: number[] = [],
          legends: number[] = []
        const build = () => {
          // Choose a second legendary pair after CNS. Reacquire the pipette for both parent recipes.
          const next = priority.slice(7)
          if (!legends.includes(12)) return priority
          const patents = ['원천특허 기술이전', '초고속 대량 스크리닝', '리버틀 반격포']
          if (!legends.includes(8)) patents.push('파이펫 고속 분주', '자동화 파이프라인')
          if (!legends.includes(10)) patents.push('선배의 족보', '파이펫 고속 분주')
          return [priority[0], ...next.slice(0, 6), ...patents, ...next]
        }
        const snapshots: string[] = []
        const ranks: string[] = [],
          stories: number[] = [],
          promotions: number[] = []
        const portraits = new Map<string, string>()
        const hitOnEntry: number[] = []
        let nextPortrait = ''
        hit('sound')
        hit('settings')
        const off = (document.getElementById('autoUpdate') as HTMLInputElement).disabled
        hit('close')
        hit('start')
        all('female')[Number(female)].click()
        if (document.querySelector('.portrait h2')?.textContent !== '학부연구생' || one('preview'))
          throw Error('Invalid new-game career')
        hit('setup')
        choose(all('lab'), choices).click()
        choose(
          all('lab').filter((e) => !e.classList.contains('selected')),
          choices,
        ).click()
        hit('confirmLabs')
        one('starter')!.click()
        let last = 0,
          picks = 0,
          frames = 0,
          shop = false,
          checkFusion = false
        for (; frames < 12000; frames++) {
          frame()
          if (frames % 100 === 0) await new Promise((resolve) => setTimeout(resolve, 0))
          if (one('png') || document.body.innerText.includes('RESEARCH ENDED')) break
          if (one('answer')) {
            hit('answer')
            continue
          }
          if (one('promote')) {
            nextPortrait = document.querySelector<HTMLImageElement>('.promotion .center img')!.src
            promotions.push(last + 1)
            hit('promote')
            continue
          }
          if (one('fuse')) {
            const allowed = all('fuse').find((e) =>
              (legends.includes(12) ? ['8', '10', '13'] : ['12', '6', '7']).includes(e.dataset.id!),
            )
            if (allowed) {
              legends.push(Number(allowed.dataset.id))
              allowed.click()
            } else {
              hit('close')
              checkFusion = false
            }
            continue
          }
          if (one('pick')) {
            picks++
            choose(all('pick'), build()).click()
            checkFusion = true
            continue
          }
          if (checkFusion && one('fusion')?.classList.contains('ready')) {
            hit('fusion')
            continue
          }
          if (one('go')) {
            if (!shop) {
              shop = true
              const candidate = last <= 47 ? choose(all('relic'), relic) : undefined
              if (candidate && relic.some((s) => candidate.innerText.includes(s))) candidate.click()
              const offer = choose(all('buy'), build())
              if (last < 45 && offer && build().slice(0, 9).includes(names(offer))) offer.click()
              checkFusion = true
              continue
            }
            shop = false
            hit('go')
            continue
          }
          if (one('path')) throw Error('Unexpected battle mode picker')
          if (one('choice')) {
            const options = all('choice')
            if (options.length !== 2 || document.querySelectorAll('[data-act=choice]').length !== 2)
              throw Error('Expected two available story options')
            const [, hp, max] = document
              .querySelector('.storyFunds')!
              .textContent!.match(/HP (\d+) \/ (\d+)/)!
            const score = (el: HTMLButtonElement) => {
              const gold = Number(el.innerText.match(/([+-]\d+)G/)?.[1] ?? 0)
              const heal = Number(el.innerText.match(/HP ([+-]\d+)/)?.[1] ?? 0)
              return gold + (+hp * 2 < +max ? 1000 * heal : 0)
            }
            stories.push(last + 1)
            options[Number(score(options[1]) > score(options[0]))].click()
            if (!one('speed') || one('next') || one('choice'))
              throw Error('Story did not directly start combat')
            continue
          }
          if (one('fight')) {
            hit('fight')
            continue
          }
          if (one('speed')) {
            const round = Number(document.querySelector('.round strong')?.textContent?.split('/')[0])
            if (last !== round) {
              if (round % 5 === 0)
                snapshots.push(
                  round +
                    'R ' +
                    document.getElementById('hpText')!.innerText +
                    ' ' +
                    document.getElementById('gold')!.innerText +
                    ' ' +
                    Array.from(document.querySelectorAll('.slot:not(.empty)'))
                      .map((e) => e.id + ' ' + e.textContent)
                      .join(' '),
                )
              log.push(round)
              const rank = document.querySelector('.who b')!.textContent!
              ranks.push(rank)
              const portrait = document.querySelector<HTMLImageElement>('.who img')!.src
              const actual = (window as unknown as { avatar: string }).avatar
              const pose = expected[round - 1]
              if (portrait !== pose.idle) throw Error('Profile art mismatch R' + round)
              if (actual === pose.hit) hitOnEntry.push(round)
              else if (actual !== portrait) throw Error('Unexpected combat sprite R' + round)
              if (nextPortrait && nextPortrait !== portrait) throw Error('Promotion art mismatch R' + round)
              if (portraits.has(rank) && portraits.get(rank) !== portrait)
                throw Error('Rank changed within stage R' + round)
              portraits.set(rank, portrait)
              nextPortrait = ''
              last = round
              all('speed')[2].click()
              checkFusion = true
            }
            const [hp, max] = document.getElementById('hpText')!.innerText.slice(3).split(' / ').map(Number)
            if (hp / max < (round >= 55 ? 0.59 : 0.32) && all('heal').length) {
              snapshots.push('heal ' + round + ': ' + hp + ' hp, ' + one('heal')!.innerText)
              hit('heal')
            }
          }
        }
        return {
          log,
          ranks,
          stories,
          promotions,
          distinctSprites: new Set(portraits.values()).size,
          hitOnEntry,
          off,
          frames,
          picks,
          legends,
          snapshots,
          award: !!one('png'),
          text: document.body.innerText.slice(0, 260),
        }
      },
      {
        female,
        expected: Array.from({ length: 60 }, (_, i) => art[Number(female)][job(i + 1)]),
        priority: [12, 6, 7, 0, 1, 2, 3]
          .map((i) => weapons[i][0])
          .concat(
            [0, 3, 2, 4, 1].flatMap((i) => stats[i].slice(0, 2)),
            ['초월 · 화력', '초월 · 생명'],
            perks.map((row) => row[0]),
            [5, 11, 9, 14].map((i) => weapons[i][0]),
          ),
        choices: [0, 4, 5, 1, 3, 2].map((i) => rules[i].name),
        relic: [9, 11, 10, 5, 1, 0, 2, 7].map((i) => relics[i].name),
      },
    )
    await page.waitForTimeout(350)
    await page.screenshot({ path: file + '.png' })
    console.log(result, { remote, errors })
    writeFileSync(file + '.json', JSON.stringify({ result, remote, errors }, null, 2))
    assert.equal(result.off, true)
    assert.deepEqual(remote, [])
    assert.deepEqual(errors, [])
    assert.deepEqual(
      result.log,
      Array.from({ length: 60 }, (_, i) => i + 1),
    )
    assert.equal(result.award, true)
    assert.equal(result.distinctSprites, 8)
    assert.deepEqual(result.promotions, [11, 21, 31, 41, 46, 51, 56])
    assert.deepEqual(
      result.stories,
      result.log.filter((n) => ![1, 10, 11, 20, 21, 30, 31, 40, 41, 45, 46, 50, 51, 55, 56, 60].includes(n)),
    )
    assert.deepEqual(
      result.ranks,
      result.log.map((round) => jobs[job(round)]),
    )
    assert.equal(await page.locator('#stamp div').count(), 0)
    if (female) {
      await reference.setContent(`<style>
      body{margin:0;background:#13132b;display:flex;gap:10px;padding:21px;font:bold 19px "Malgun Gothic",sans-serif;color:#fff4db;text-align:center}
      div{flex:1;background:#252342;border:2px solid #47416b;padding:10px 0}
      b{display:block;color:#80e6dc;margin:2px 0 6px;font: bold 16px monospace}
      img{display:block;width:128px;height:128px;image-rendering:pixelated;margin:7px auto}
      </style>${jobs.map((title, i) => `<div><b>${i ? bossRounds[i - 1] + 1 : 1}R</b>${title}${art.map((row) => `<img src="${row[i].idle}">`).join('')}</div>`).join('')}`)
      await reference.screenshot({ path: 'review_artifacts/career-sprites.png' })
    }
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
