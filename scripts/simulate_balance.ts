import { fork } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { difficulties, journals as publications, reviewsAt } from '../src/data/catalog'
import { advance, bossIndex, healCost } from '../src/engine/run'
import { Battle } from '../src/engine/battle'
import { Player, strategies } from './strategy'

const journals = [...publications.map((j) => j.round), 57, 58, 59]
const lateBosses = [45, 50, 55, 60]
const relief = [11, 21, 31, 41]
const pressure = [8, 9, 18, 19, 28, 29, 38, 39, 57, 58, 59]
type Job = { seed: number; difficulty: number; strategy: number; noHeal: boolean }
type Round = {
  choice: number
  won: boolean
  elapsed: number
  level: number
  journalXP: number
  journalGold: number
  papers: number
  impact: number
  startGold: number
  gold: number
  healCost: number
  heals: number
  reviewSeconds: number
  min_enemy_dist_ratio: number
}

function simulate(job: Job) {
  // Spread sequential sample IDs across the full state space of the engine's 32-bit LCG.
  const player = new Player(Math.imul(job.seed, 0x9e3779b1) >>> 0, job.difficulty, job.strategy)
  const r = player.run
  const rounds: Round[] = []
  for (let i = 1; i <= 60; i++) {
    if (r.round !== i) throw new Error('Unexpected round ' + r.round)
    const choice = player.prepare()
    const expectedEvent = i > 1 && bossIndex(i) < 0 && bossIndex(i - 1) < 0
    if (choice >= 0 !== expectedEvent) throw new Error('돌발사건 일정 불일치 R' + i)
    const { gold, papers, if10, heals } = r
    const cost = healCost(r)
    const battle = new Battle(r)
    let ticks = 0,
      reviewSeconds = 0
    while (!battle.won && !battle.lost && ticks < 30 * 121) {
      const before = r.gold
      const reward = battle.journalXP
      battle.step()
      if (reward < battle.journalXP) reviewSeconds = battle.elapsed
      if (i === 60 && r.gold > before) throw new Error('60R 연구비 유입 ' + JSON.stringify(job))
      ticks++
      if (battle.lost) break
      if (r.pending > 0) player.levelUp()
      if (!battle.won && ticks % 6 === 0 && !(job.noHeal && i === 60)) player.rescue()
    }
    if (!Number.isFinite(r.hp + r.gold + r.level + battle.elapsed))
      throw new Error('Invalid run ' + JSON.stringify(job))
    rounds.push({
      choice,
      won: battle.won,
      elapsed: battle.elapsed,
      level: r.level,
      reviewSeconds,
      min_enemy_dist_ratio: battle.min_enemy_dist_ratio,
      journalXP: battle.journalXP,
      journalGold: battle.journalGold,
      papers: r.papers - papers,
      impact: (r.if10 - if10) / 10,
      startGold: gold,
      gold: r.gold,
      heals: r.heals - heals,
      healCost: cost,
    })
    if (!battle.won || i === 60) break
    advance(r)
  }
  return { ...job, rounds, fusion: player.firstFusion, legend: player.firstLegend }
}
type Trial = ReturnType<typeof simulate>

// Keep the same seeds, engine tick and decisions in serial and parallel execution.
function parallel(jobs: Job[], workers: number): Promise<Trial[]> {
  if (workers === 1) return Promise.resolve(jobs.map(simulate))
  const groups: Job[][] = Array.from({ length: workers }, () => [])
  jobs.forEach((job, i) => groups[i % workers].push(job))
  return Promise.all(
    groups.map(
      (batch) =>
        new Promise<Trial[]>((resolve, reject) => {
          const worker = fork(fileURLToPath(import.meta.url), ['--worker'], { execArgv: ['--import', 'tsx'] })
          let result: Trial[] | undefined
          worker.once('error', reject)
          worker.once('message', (value: Trial[]) => {
            result = value
          })
          worker.once('exit', (code) => {
            if (code !== 0 || !result) reject(new Error('시뮬레이션 프로세스 종료 ' + code))
            else resolve(result)
          })
          worker.send(batch)
        }),
    ),
  ).then((parts) => parts.flat())
}

const rounded = (n: number) => Math.round(n * 100) / 100
const pct = (a: number, b: number) => (b ? rounded((a * 100) / b) : null)
const avg = (values: number[]) =>
  values.length ? rounded(values.reduce((a, b) => a + b, 0) / values.length) : null
const median = (values: number[]) => {
  const v = [...values].sort((a, b) => a - b)
  return v.length ? rounded((v[Math.floor(v.length / 2)] + v[Math.ceil(v.length / 2) - 1]) / 2) : null
}
const clear = (t: Trial) => !!t.rounds[59]?.won
const at = (trials: Trial[], round: number) => trials.map((t) => t.rounds[round - 1]).filter(Boolean)

function summary(name: string, trials: Trial[]) {
  const won = trials.filter(clear)
  const last = at(trials, 60)
  const to40 = trials.filter((t) => t.rounds.length >= 40)
  const to55 = trials.filter((t) => t.rounds.length >= 55)
  return {
    name,
    games: trials.length,
    wins: won.length,
    winPct: pct(won.length, trials.length),
    firstDeaths: trials.filter((t) => t.rounds.length === 1).length,
    lvl: avg(won.map((t) => t.rounds[59].level)),
    fusionR: median(trials.map((t) => t.fusion).filter(Boolean)),
    pre40Pct: pct(to40.filter((t) => t.fusion > 0 && t.fusion < 40).length, to40.length),
    legendR: median(trials.map((t) => t.legend).filter(Boolean)),
    by55Pct: pct(to55.filter((t) => t.legend > 0 && t.legend <= 55).length, to55.length),
    legend50to55: trials.filter((t) => t.legend >= 50 && t.legend <= 55).length,
    final: last.length,
    healPct: pct(last.filter((r) => r.heals > 0).length, last.length),
    heals: avg(last.map((r) => r.heals)),
    cash55: avg(trials.filter((t) => t.rounds.length === 60).map((t) => t.rounds[54].gold)),
    cash60: avg(last.map((r) => r.startGold)),
    price60: avg(last.map((r) => r.healCost)),
  }
}

function reviewJournals(trials: Trial[]) {
  return journals.map((round) => {
    const rows = at(trials, round)
    const wins = rows.filter((r) => r.won)
    const expected = reviewsAt(round).reduce((sum, id) => sum + publications[id].score10, 0) / 10
    const papers = reviewsAt(round).filter((id) => publications[id].score10 > 0).length
    const end = Math.min(60, round + 5)
    const survivors = trials.filter((t) => t.rounds[end - 1]?.won)
    return {
      round,
      entered: rows.length,
      pass: wins.length,
      passPct: pct(wins.length, rows.length),
      xp: avg(wins.map((r) => r.journalXP)),
      gold: avg(wins.map((r) => r.journalGold)),
      papers: avg(wins.map((r) => r.papers)),
      impact: avg(wins.map((r) => r.impact)),
      ifMismatch: wins.filter((r) => r.impact !== expected || r.papers !== papers || !r.journalXP).length,
      reviewSecs: median(wins.map((r) => r.reviewSeconds)),
      ...(round === 14
        ? { deadlinePct: pct(wins.filter((r) => r.reviewSeconds < 5).length, wins.length) }
        : {}),
      until: end,
      survivePct: pct(survivors.length, wins.length),
      levels: avg(survivors.map((t) => t.rounds[end - 1].level - t.rounds[round - 1].level)),
      netGold: avg(survivors.map((t) => t.rounds[end - 1].gold - t.rounds[round - 1].gold)),
    }
  })
}

function reviewBosses(trials: Trial[]) {
  return lateBosses.map((round) => {
    const rows = at(trials, round)
    const times = rows.filter((r) => r.won).map((r) => r.elapsed)
    return {
      round,
      reached: rows.length,
      wins: times.length,
      passPct: pct(times.length, rows.length),
      min: times.length ? rounded(Math.min(...times)) : null,
      median: median(times),
      max: times.length ? rounded(Math.max(...times)) : null,
      tooFast: times.filter((t) => t <= 5).length,
      timeout: rows.filter((r) => !r.won && r.elapsed >= 120).length,
    }
  })
}

function report(trials: Trial[], ds: number[], ss: number[]) {
  const results = ds.map((d) => {
    const games = trials.filter((t) => t.difficulty === d)
    const builds = ss.map((s) =>
      summary(
        strategies[s],
        games.filter((t) => t.strategy === s),
      ),
    )
    const planned = games.filter((t) => t.strategy !== 3)
    if (planned.length) builds.push(summary('계획형 합산', planned))
    const drops = [],
      distances = []
    for (let round = 1; round <= 60; round++) {
      const rows = at(games, round)
      const deaths = rows.filter((r) => !r.won).length
      const ratios = rows.map((r) => r.min_enemy_dist_ratio)
      const ratio = ratios.length
        ? Math.round((ratios.reduce((a, b) => a + b, 0) * 10000) / ratios.length) / 10000
        : null
      const target = relief.includes(round) ? [0.7, 1] : pressure.includes(round) ? [0.2, 0.55] : null
      distances.push({
        round,
        entered: rows.length,
        deaths,
        min_enemy_dist_ratio: ratio,
        median: median(ratios),
        targetMet: target && ratio !== null ? ratio >= target[0] && ratio <= target[1] : null,
      })
      if (rows.length >= 20 && deaths / rows.length >= 0.15)
        drops.push({
          round,
          type: bossIndex(round) >= 0 ? '보스' : journals.includes(round) ? '심사' : '일반',
          entered: rows.length,
          deaths,
          deathPct: pct(deaths, rows.length),
        })
    }
    return {
      difficulty: difficulties[d],
      builds,
      journals: reviewJournals(games),
      bosses: reviewBosses(games),
      drops,
      distances,
    }
  })
  const normal = trials.filter((t) => t.difficulty === 0 && t.strategy < 3)
  const cc = trials.filter((t) => t.difficulty === 2 && t.strategy === 0)
  const checks = {
    decisions: trials.reduce((sum, t) => sum + t.rounds.filter((r) => r.choice >= 0).length, 0),
    eventMismatches: trials.filter(
      (t) => t.rounds.length === 60 && t.rounds.filter((r) => r.choice >= 0).length !== 44,
    ).length,
    firstDeaths: trials.filter((t) => !t.rounds[0].won).length,
    normalWinPct: pct(normal.filter(clear).length, normal.length),
    impossibleCCPct: pct(cc.filter(clear).length, cc.length),
    pre40Pct: summary(
      '',
      trials.filter((t) => t.strategy < 3),
    ).pre40Pct,
    by55Pct: summary(
      '',
      trials.filter((t) => t.strategy < 3),
    ).by55Pct,
    ifMismatch: reviewJournals(trials).reduce((a, b) => a + b.ifMismatch, 0),
    distanceMisses: results.flatMap((r) => r.distances).filter((d) => d.targetMet === false).length,
    tooFast: reviewBosses(trials).reduce((a, b) => a + b.tooFast, 0),
    timeout: trials.flatMap((t) => t.rounds).filter((r) => !r.won && r.elapsed >= 120).length,
  }
  const timeouts = trials
    .filter((t) => t.rounds.some((r) => !r.won && r.elapsed >= 120))
    .map(({ seed, difficulty, strategy, rounds }) => ({ seed, difficulty, strategy, round: rounds.length }))
  return { checks, results, timeouts }
}

async function main() {
  const { values } = parseArgs({
    options: {
      runs: { type: 'string', default: '50' },
      seed: { type: 'string', default: '1' },
      workers: { type: 'string', default: String(Math.min(8, availableParallelism())) },
      difficulty: { type: 'string' },
      strategy: { type: 'string' },
      'no-heal': { type: 'boolean' },
      json: { type: 'boolean' },
      strict: { type: 'boolean' },
      save: { type: 'boolean' },
    },
  })
  const runs = Number(values.runs),
    seed = Number(values.seed),
    workers = Number(values.workers)
  if (![runs, workers, seed].every(Number.isSafeInteger) || runs < 1 || workers < 1 || seed < 1)
    throw new Error('--runs, --workers, --seed 값은 1 이상의 정수입니다.')
  const ds = difficulties
    .map((_, i) => i)
    .filter((i) => values.difficulty === undefined || values.difficulty === String(i))
  const ss = strategies
    .map((_, i) => i)
    .filter((i) => values.strategy === undefined || values.strategy === String(i))
  if (!ds.length || !ss.length) throw new Error('--difficulty 0~2, --strategy 0~3')
  const jobs: Job[] = []
  for (let i = 0; i < runs; i++)
    for (const difficulty of ds)
      for (const strategy of ss)
        jobs.push({ seed: seed + i, difficulty, strategy, noHeal: !!values['no-heal'] })
  const trials = await parallel(jobs, Math.min(workers, jobs.length))
  trials.sort((a, b) => a.difficulty - b.difficulty || a.strategy - b.strategy || a.seed - b.seed)
  const { results, checks, timeouts } = report(trials, ds, ss)
  const options = { runs, seed, games: trials.length, noHealR60: !!values['no-heal'] }
  if (values.save) {
    mkdirSync('review_artifacts', { recursive: true })
    const file = 'review_artifacts/balance-' + (values['no-heal'] ? 'noheal' : 'final')
    writeFileSync(file + '.json', JSON.stringify({ options, checks, results, timeouts }, null, 2) + '\n')
    const header = [
      'difficulty',
      'strategy',
      'sample',
      ...Array.from({ length: 60 }, (_, i) => 'R' + (i + 1)),
    ]
    const rows = trials.map((t) => [
      t.difficulty,
      t.strategy,
      t.seed,
      ...t.rounds.map((r) => r.min_enemy_dist_ratio.toFixed(5)),
      ...Array(60 - t.rounds.length).fill(''),
    ])
    writeFileSync(
      file + '-min_enemy_dist_ratio.csv',
      [header, ...rows].map((r) => r.join(',')).join('\n') + '\n',
    )
  }
  if (values.json) console.log(JSON.stringify({ options, checks, results, timeouts }))
  else {
    console.log(options)
    console.log('합성률은 40R 진입자, 전설률은 55R 진입자, 회복률은 60R 진입자 기준입니다.')
    console.log('심사 보상은 통과자 평균입니다. 이후 최대 5R의 레벨·잔액 변화는 해당 구간 생존자 평균입니다.')
    for (const result of results) {
      console.log(result.difficulty)
      console.table(result.builds)
      console.table(result.journals)
      console.table(result.bosses)
      console.table(result.distances)
      console.log('진입 20판 이상에서 사망률 15% 이상인 라운드', result.drops)
    }
    console.log(checks)
    if (timeouts.length) console.table(timeouts)
  }
  if (
    values.strict &&
    (runs < 50 ||
      ds.length < 3 ||
      ss.length < 4 ||
      values['no-heal'] ||
      checks.firstDeaths ||
      checks.eventMismatches ||
      checks.tooFast ||
      checks.timeout ||
      checks.ifMismatch ||
      checks.distanceMisses ||
      checks.normalWinPct === null ||
      checks.normalWinPct < 45 ||
      checks.normalWinPct > 75 ||
      checks.impossibleCCPct === null ||
      checks.impossibleCCPct < 10 ||
      checks.impossibleCCPct > 35 ||
      (checks.pre40Pct ?? 0) < 80 ||
      !checks.by55Pct)
  )
    process.exitCode = 1
}

if (process.argv.includes('--worker')) {
  process.once('message', (batch: Job[]) => process.send!(batch.map(simulate), () => process.disconnect()))
} else await main()
