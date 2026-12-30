import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkpoint, initMeta, key, read, reward, write } from '../src/engine/save'
import {
  bossRounds,
  job,
  jobs,
  journals,
  recipes,
  reviewsAt,
  starters,
  stats,
  weapons,
} from '../src/data/catalog'
import {
  bossIntros,
  combatProf,
  combatStudent,
  enemies,
  events,
  promotionLines,
  relics,
  rules,
} from '../src/data/contentDb'
import { Battle, weaponDamage } from '../src/engine/battle'
import { Grid, Pool, Unit } from '../src/engine/field'
import { changeText } from '../src/ui/feedback'
import {
  advance,
  bossIndex,
  buyOffer,
  buyRelic,
  canFuse,
  cap,
  discount,
  eventEffect,
  fuse,
  heal,
  healCost,
  income,
  luck,
  maxHP,
  newRun,
  offerCost,
  reroll,
  rerollCost,
  roll,
  shopOpen,
  statKeys,
  stock,
  take,
  valid,
  weapon,
  xp,
  xpGoal,
  type Run,
} from '../src/engine/run'

function run(round = 1, labs: number[] = []) {
  const r = newRun(71, 0, labs, 2)
  r.round = round
  return r
}

// Keep scripted units. Suppress unrelated waves and automatic shots for timing assertions.
function fixture(round: number, setup?: (r: Run) => void) {
  const r = run(round)
  setup?.(r)
  const messages: string[] = []
  const b = new Battle(r, (type, _x, _y, _n, text) => {
    if (type === 'stamp' || type === 'shot') messages.push(text ?? '')
  })
  b.units = b.units.filter((u) => u.kind >= 40 || u.kind === 36)
  b.sent = b.count
  b.cd.fill(5000)
  const journal = b.units.find((u) => u.kind >= 50)
  const tick = (frames: number) => {
    for (let i = 0; i < frames; i++) b.step()
  }
  // Test shield, immunity, loot and scripted phase transitions at known hit sizes.
  function hit(u: Unit, power = u.max * 30, gun = 4) {
    b.crit = 0
    b['damageUnit'](u, gun, power)
  }
  return { r, b, messages, journal, hit, tick }
}

describe('content and progression', () => {
  it('keeps every original enemy ID in order and gives each round both tiers', () => {
    expect(enemies.length).toBeGreaterThanOrEqual(34)
    enemies.forEach((e, i) => {
      const number = i < 16 ? i + 1 : i - 15
      expect(e.id).toBe((i < 16 ? 'es_' : 'ep_') + String(number).padStart(2, '0'))
      expect(e.from).toBeGreaterThanOrEqual(1)
      expect(e.to).toBeLessThanOrEqual(60)
      expect(e.flavor && e.mechanic && e.name).toBeTruthy()
    })
    for (let n = 1; n <= 60; n++) {
      const group = enemies.filter((e) => e.from <= n && e.to >= n)
      expect(new Set(group.map((e) => e.elite)).size).toBe(2)
    }
    expect(JSON.stringify([enemies, events, rules, relics])).not.toMatch(/타워|포탑|endless/)
    expect(combatProf.length).toBeGreaterThanOrEqual(16)
    expect(combatStudent.length).toBeGreaterThanOrEqual(16)
    expect(promotionLines).toHaveLength(jobs.length)
    expect(bossIntros).toHaveLength(8)
    for (const s of bossIntros) expect(s.split('{name}')).toHaveLength(2)
  })

  it('starts every difficulty, lab pair and starter as a level-one undergraduate', () => {
    for (const difficulty of [0, 1, 2])
      for (const starter of starters)
        for (let i = 0; i < rules.length; i++)
          for (let j = i + 1; j < rules.length; j++) {
            const r = newRun(71, difficulty, [i, j], starter)
            expect([r.round, r.level, jobs[job(r.round)]]).toEqual([1, 1, '학부연구생'])
          }
  })

  it('ties career changes to boss rounds and carries investments through the appointment', () => {
    const r = run(40)
    r.stats = [1, 2, 3, 4, 5]
    const gear = structuredClone(r.weapons)
    xp(r, xpGoal(r) * 50)
    expect(r.level).toBeGreaterThan(1)
    expect(job(r.round)).toBe(3)
    expect(jobs[job(r.round)]).toBe('포닥')
    advance(r)
    expect(r.round).toBe(41)
    expect(jobs[job(r.round)]).toBe('조교수')
    expect(r.stats).toEqual([1, 2, 3, 4, 5])
    expect(r.weapons).toEqual(gear)
    expect(statKeys).toHaveLength(5)
    expect(new Set(stats.map((s) => s[3])).size).toBe(5)
    for (const [before, after, line] of stats) {
      expect(before).not.toBe(after)
      expect(line).toBeTruthy()
    }
    bossRounds.forEach((n, i) => {
      expect(bossIndex(n)).toBe(i)
      expect(job(n)).toBe(i)
      expect(job(n + 1)).toBe(Math.min(7, i + 1))
    })
    expect(job(300)).toBe(7)
    expect(bossIndex(65)).toBe(7)
  })

  it('makes every core stat affect its combat and economy channels', () => {
    const base = new Battle(run())
    const plus = (i: number) => {
      const r = run()
      r.stats[i]++
      return new Battle(r)
    }
    const tech = plus(0),
      english = plus(1),
      mental = plus(2),
      net = plus(3),
      funding = plus(4)
    expect(tech.atk).toBeGreaterThan(base.atk)
    expect(tech.rate).toBeGreaterThan(base.rate)
    expect(english.range).toBeGreaterThan(base.range)
    expect(english.area).toBeGreaterThan(base.area)
    expect(mental.regen).toBeGreaterThan(base.regen)
    expect(mental.armor).toBeGreaterThan(base.armor)
    expect(maxHP(mental.r)).toBeGreaterThan(maxHP(base.r))
    expect(net.rate).toBeGreaterThan(base.rate)
    expect(net.slowAmp).toBeGreaterThan(base.slowAmp)
    expect(discount(net.r)).toBeGreaterThan(discount(base.r))
    expect(funding.crit).toBeGreaterThan(base.crit)
    expect(luck(funding.r)).toBeGreaterThan(luck(base.r))
    expect(income(funding.r, 100)).toBeGreaterThan(income(base.r, 100))
    expect(xp(funding.r, 100)).toBeGreaterThan(xp(base.r, 100))
  })

  it('scales all three difficulties and generates safe starting gifts', () => {
    expect(starters).toHaveLength(3)
    expect(starters).toContain(0)
    const battles = [0, 1, 2].map((i) => new Battle(newRun(9, i, [], 0)))
    for (const stat of ['speed', 'strength', 'count'] as const) {
      expect(battles[0][stat]).toBeLessThan(battles[1][stat])
      expect(battles[1][stat]).toBeLessThan(battles[2][stat])
    }
    expect(luck(battles[2].r)).toBe(2)
    for (const starter of starters) {
      const b = new Battle(newRun(9, 0, [2, 5], starter))
      for (let i = 0; i < 3600 && !b.won && !b.lost; i++) b.step()
      expect(b.won).toBe(true)
    }
  })
})

describe('equipment, events and spending', () => {
  it('previews weapon damage and effect milestones without touching live state', () => {
    const r = run()
    const format = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 })
    for (let id = 0; id < weapons.length; id++) {
      for (let level = 0; level < cap(id); level++) {
        r.weapons = level ? [{ id, level }] : []
        const before = structuredClone(r)
        const text = changeText(r, { kind: 'weapon', id })
        expect(text).toContain('→ ' + format.format(weaponDamage(id, level + 1)))
        expect(text.includes('UP ★')).toBe([3, 5, 6, 10].includes(level + 1))
        if (level === 2 && (id === 2 || id === 7)) expect(text).toContain('투사체 2발 → 3발')
        if (level === 4 && (id === 2 || id === 7)) expect(text).toContain('투사체 3발 → 4발')
        if (id === 13 && (level === 2 || level === 4)) expect(text).toContain('추가 표적')
        expect(text.split('\n').length).toBeLessThanOrEqual(2)
        expect(r).toEqual(before)
      }
    }
  })

  it.each([2, 7])('matches actual projectile milestones for weapon %i', (id) => {
    for (const level of [1, 2, 3, 4, 5]) {
      const { b, tick } = fixture(1, (r) => {
        r.weapons = [{ id, level }]
      })
      b.spawn(1, 150)
      b.cd[id] = 0
      tick(1)
      expect(b.missiles).toHaveLength(level < 3 ? 2 : level < 5 ? 3 : 4)
    }
  })

  it('previews actual HP after mental investment and transcendence', () => {
    const r = run(41)
    r.relics = [0]
    r.pending = 2
    r.life = 2
    for (const o of [
      { kind: 'stat', id: 2 },
      { kind: 'life', id: 0 },
    ] as const) {
      const before = maxHP(r)
      const text = changeText(r, o)
      expect(take(r, o)).toBe(true)
      expect(text).toContain('최대 체력 ' + before + ' → ' + maxHP(r))
    }
  })

  it.each([12, 13, 14])('builds legendary weapon %i and lets the player reacquire shared parts', (id) => {
    const r = run()
    r.weapons = []
    r.pending = 500
    const upgrade = (part: number) => take(r, { kind: 'weapon', id: part })
    for (const intermediate of recipes[id]) {
      for (const ingredient of recipes[intermediate]) {
        for (let i = 0; i < 4; i++) expect(upgrade(ingredient)).toBe(true)
        expect(canFuse(r, intermediate)).toBe(false)
        expect(upgrade(ingredient)).toBe(true)
        expect(upgrade(ingredient)).toBe(false)
      }
      expect(fuse(r, intermediate)).toBe(true)
      expect(weapon(r, intermediate)?.level).toBe(1)
      expect(fuse(r, id)).toBe(false)
      for (let i = 1; i < 5; i++) expect(upgrade(intermediate)).toBe(true)
    }
    expect(fuse(r, id)).toBe(true)
    expect(r.weapons).toEqual([{ id, level: 1 }])
    for (let i = 1; i < 10; i++) expect(upgrade(id)).toBe(true)
    expect(upgrade(id)).toBe(false)
    expect(cap(id)).toBe(10)
  })

  it('excludes mastered items and offers three legal choices even with six full slots', () => {
    const r = run()
    r.stats.fill(5)
    r.perks.fill(5)
    r.weapons = [0, 1, 2, 3, 4, 6].map((id) => ({ id, level: 5 }))
    expect(valid(r, { kind: 'weapon', id: 5 })).toBe(false)
    expect(weapons).toHaveLength(15)
    for (let i = 0; i < 20; i++) {
      const offers = roll(r)
      expect(new Set(offers.map((o) => o.kind + o.id)).size).toBe(3)
      expect(offers.every((o) => valid(r, o) && ['power', 'life'].includes(o.kind))).toBe(true)
    }
    expect(take(r, { kind: 'life', id: 0 })).toBe(false)
    const hp = maxHP(r)
    r.pending = 2
    expect(take(r, { kind: 'life', id: 0 })).toBe(true)
    expect(maxHP(r)).toBeGreaterThan(hp)
    expect(take(r, { kind: 'power', id: 0 })).toBe(true)
    expect(r.power).toBe(1)
  })

  it('honors shop dates, stock, unlocks and price checks', () => {
    const dates = Array.from({ length: 60 }, (_, i) => i + 1).filter(shopOpen)
    expect(dates).toEqual([1, 6, 11, 16, 21, 26, 31, 36, 41, 46, 51, 54, 56, 59])
    const r = run(25)
    const o = { kind: 'stat', id: 0 } as const
    r.gold = offerCost(r, o) - 1
    expect(buyOffer(r, o)).toBe(false)
    r.gold++
    expect(buyOffer(r, o)).toBe(true)
    expect(r.gold).toBe(0)
    expect(r.stats[0]).toBe(1)
    expect(reroll(r)).toBe(false)
    const first = rerollCost(r)
    r.gold = first
    expect(reroll(r)).toBe(true)
    expect(r.gold).toBe(0)
    expect(rerollCost(r)).toBeGreaterThan(first)
    r.gold = 100000
    expect(buyRelic(r, 12)).toBe(false)
    for (let id = 0; id < 12; id++) {
      expect(stock(r).every((item) => item < 12 && !r.relics.includes(item))).toBe(true)
      expect(buyRelic(r, id)).toBe(true)
      expect(buyRelic(r, id)).toBe(false)
    }
    expect(stock(r)).toEqual([])
    r.unlocks = [12, 13]
    expect(stock(r).sort()).toEqual([12, 13])
    expect(buyRelic(r, 12)).toBe(true)
    expect(healCost(r)).toBeLessThan(healCost(run()))
  })

  it('applies each event choice, then clears one-wave effects without dropping the promotion bonus', () => {
    expect(events.length).toBeGreaterThanOrEqual(16)
    for (const e of events) {
      expect(e.choices.some((c) => (c.effect.gold ?? 0) >= 0)).toBe(true)
      for (const { effect } of e.choices) {
        const r = run(e.phase === 'student' ? 11 : 46)
        r.gold = 500
        r.hp = 80
        r.stats.fill(2)
        const before = maxHP(r)
        eventEffect(r, effect)
        expect(r.hp).toBe(80 + (effect.hp ?? 0) + maxHP(r) - before)
        expect(r.extra).toBe(effect.extra ?? -1)
        expect(r.haste).toBe(effect.haste ?? 0)
        expect(r.review).toBe(effect.review ?? 0)
        expect(r.promotion).toBe(effect.promotion ?? 0)
        if (effect.gold) expect(Math.sign(r.gold - 500)).toBe(Math.sign(effect.gold))
        if (r.extra !== -1) {
          const b = new Battle(r)
          expect(b.units.filter((u) => u.kind === r.extra).length).toBeGreaterThanOrEqual(2)
        }
        advance(r)
        expect(r.haste).toBe(0)
        expect(r.extra).toBe(-1)
        expect(r.promotion).toBe(effect.promotion ?? 0)
      }
    }
  })

  it('pays the elite bonus once and consumes a promised reward on promotion', () => {
    const r = run(10)
    r.elite = true
    eventEffect(r, { promotion: 120 })
    const start = r.gold
    advance(r)
    expect(r.gold - start).toBeGreaterThanOrEqual(120)
    expect(r.promotion).toBe(0)
    expect(r.elite).toBe(false)
    expect(r.pending).toBe(1)
    advance(r)
    expect(r.pending).toBe(1)
  })

  it('permits emergency spending on R60 while blocking every source of income', () => {
    const { r, b, hit } = fixture(60, (r) => {
      r.gold = 4000
      r.rules = [1, 7]
      r.relics = [4, 8, 10]
      r.stats[4] = 5
      r.elite = true
      r.promotion = 120
    })
    expect(heal(r)).toBe(false)
    r.hp = 1
    const price = healCost(r)
    expect(heal(r)).toBe(true)
    expect(r.hp).toBeCloseTo(1 + maxHP(r) * 0.4)
    expect(healCost(r)).toBeGreaterThan(price)
    expect(r.gold).toBe(4000 - price)
    const remaining = r.gold
    expect(income(r, 500)).toBe(0)
    eventEffect(r, { gold: 100 })
    for (const kind of [1, 31, 35, 13]) {
      const u = b.spawn(kind, 150)
      u.paid = 100
      hit(u, u.hp * 100, 13)
      expect(u.dead).toBe(true)
      expect(r.gold).toBe(remaining)
    }
    b.boss!.age = 2400
    hit(b.boss!)
    expect(b.won).toBe(true)
    advance(r)
    expect(r.gold).toBe(remaining)
    expect(r.round).toBe(61)
    expect(income(r, 100)).toBeGreaterThan(0)
  })
})

describe('journal revisions', () => {
  const issues: Record<number, number[]> = {
    7: [0],
    14: [1],
    18: [2],
    24: [3],
    28: [4],
    34: [5],
    38: [6],
    42: [7],
    43: [8],
    47: [9],
    48: [10],
    52: [11],
    53: [12],
    57: [9],
    58: [10, 11],
    59: [9, 10, 11],
  }

  it('spawns only scheduled journals with a shield and both reviewer tags', () => {
    for (let n = 1; n <= 60; n++) {
      const ids = issues[n] ?? []
      expect(reviewsAt(n)).toEqual(ids)
      const b = new Battle(run(n))
      const reviews = b.units.filter((u) => u.kind >= 50)
      expect(reviews.map((u) => u.kind - 50)).toEqual(ids)
      for (const u of reviews) {
        expect(u.shield).toBeGreaterThan(0)
        expect(journals[u.kind - 50].tags).toEqual(expect.arrayContaining(['reviewer', 'journal']))
      }
    }
  })

  it.each([7, 14, 18, 24, 28, 34, 38, 42, 43, 47, 48, 52, 53, 57, 58, 59])(
    'credits each manuscript exactly once at R%i even when hit again after defeat',
    (round) => {
      const { r, b, messages, hit } = fixture(round)
      for (const u of b.units.filter((u) => u.kind >= 50)) {
        // PNAS must cross both scripted thresholds before it can be defeated.
        for (let i = 0; i < 4; i++) hit(u)
        if (round === 43) {
          expect(r.papers).toBe(0)
          const children = b.units.filter((child) => child.kind === 58 && child.child)
          expect(children).toHaveLength(2)
          hit(children[0])
          hit(children[0])
          expect(r.papers).toBe(0)
          expect(messages).toHaveLength(0)
          hit(children[1])
          hit(children[1])
        }
      }
      const credited = issues[round].filter((i) => i !== 7)
      expect(r.papers).toBe(credited.length)
      expect(r.accepted).toEqual(credited)
      expect(r.if10).toBe(credited.reduce((sum, id) => sum + journals[id].score10, 0))
      expect(b.journalGold).toBeGreaterThan(0)
      expect(b.journalXP).toBeGreaterThan(0)
      expect(messages.filter((s) => s.includes('ACCEPTED!'))).toHaveLength(issues[round].length)
    },
  )

  it('allows a repeat review on a later round without awarding twice for one encounter', () => {
    const r = run(47)
    for (const round of [47, 57, 59]) {
      r.round = round
      const battle = new Battle(r)
      const cell = battle.units.find((u) => u.kind === 59)!
      for (let i = 0; i < 2; i++) battle['damageUnit'](cell, 0, 50 * cell.max)
    }
    expect(r.accepted).toEqual([9, 9, 9])
    expect(r.if10).toBe(journals[9].score10 * 3)
    expect(r.papers).toBe(3)
  })

  it('raises shield damage with English, rebuttal, authorship and the piercing counterattack', () => {
    function shieldDamage(english = 0, gear: number[] = [], gun = 4) {
      const { journal, hit } = fixture(18, (r) => {
        r.stats[1] = english
        r.relics = gear
      })
      const u = journal!
      const before = u.shield
      hit(u, before * 0.01, gun)
      expect(u.hp).toBe(u.max)
      return before - u.shield
    }
    const base = shieldDamage()
    expect(shieldDamage(2)).toBeGreaterThan(base)
    expect(shieldDamage(0, [5])).toBeGreaterThan(base)
    expect(shieldDamage(0, [8])).toBeGreaterThan(base)
    expect(shieldDamage(0, [], 10)).toBeCloseTo(base * 3)
    const { journal, hit } = fixture(18)
    const shield = journal!.shield
    hit(journal!, shield * 1.5)
    expect(journal!.shield).toBe(0)
    expect(journal!.max - journal!.hp).toBeCloseTo(shield * 0.5)
  })

  it('KCI slows attacks, MDPI enforces its deadline and PLOS repairs the shield', () => {
    const kci = fixture(7)
    const rate = kci.b.rate
    kci.tick(34)
    expect(kci.b.rate).toBeLessThan(rate)
    const mdpi = fixture(14)
    mdpi.tick(149)
    expect(mdpi.messages).not.toContain('마감 초과')
    mdpi.tick(1)
    expect(mdpi.messages).toContain('마감 초과')
    const plos = fixture(18)
    plos.journal!.shield = 0
    plos.tick(120)
    expect(plos.journal!.shield).toBeGreaterThan(0)
  })

  it('PNAS raises two new shields and sends two volleys across its HP boundaries', () => {
    const { journal, messages, hit } = fixture(24)
    const u = journal!
    for (let phase = 1; phase <= 2; phase++) {
      u.shield = 0
      hit(u, u.max * 0.35)
      expect(u.shield).toBeGreaterThan(0)
      expect(messages.filter((label) => label === '추가 질문')).toHaveLength(phase)
    }
    hit(u, 1)
    expect(messages.filter((label) => label === '추가 질문')).toHaveLength(2)
  })

  it('charges publication fees, rewards extra XP and clears the automation jam on acceptance', () => {
    const comm = fixture(28)
    const start = comm.r.gold
    comm.tick(30)
    expect(comm.r.gold).toBeLessThan(start)
    comm.hit(comm.journal!)
    const ref = fixture(34)
    expect(ref.b.jammed).toBe(2)
    ref.hit(ref.journal!)
    expect(ref.b.jammed).toBe(-1)
    expect(comm.b.journalXP).toBeGreaterThan(ref.b.journalXP)
  })

  it('summons extra experiments, deploys Cell escorts and restores range after Science', () => {
    const medicine = fixture(38)
    medicine.tick(120)
    expect(medicine.b.units.filter((u) => u.kind === 34)).toHaveLength(2)
    const cell = fixture(47)
    expect(cell.b.units.filter((u) => u.kind === 36)).toHaveLength(15)
    const science = fixture(48)
    science.tick(1)
    const initial = science.b.range
    science.tick(151)
    expect(science.b.range).toBeGreaterThan(initial)
  })

  it('Nature regenerates shields and seals an equipped weapon, while NEJM resists control', () => {
    const nature = fixture(52)
    nature.journal!.shield = 0
    nature.tick(nature.journal!.pulse)
    expect(nature.journal!.shield).toBeGreaterThan(0)
    expect(nature.b.seals[2] - nature.b.ticks).toBe(90)
    const nejm = fixture(53)
    nejm.hit(nejm.journal!, 1, 1)
    nature.hit(nature.journal!, 1, 1)
    expect(nejm.journal!.slow).toBeGreaterThan(0)
    expect(nejm.journal!.slow).toBeLessThan(nature.journal!.slow)
  })
})

describe('boss phases and battlefield objects', () => {
  it('uses a percentage hit and charge at R10, then seals two different weapons for 4s at R20', () => {
    const first = fixture(10)
    const at = first.b.boss!.pulse
    const start = first.b.boss!.dist
    first.tick(at)
    expect(first.r.hp).toBeCloseTo(maxHP(first.r) * 0.92)
    expect(first.b.boss!.dist).toBeLessThan(start / 2)

    const second = fixture(20, (r) => {
      r.weapons = [0, 1, 2].map((id) => ({ id, level: 1 }))
    })
    second.tick(second.b.boss!.pulse)
    expect([...second.b.seals].filter((t) => t - second.b.ticks === 120)).toHaveLength(2)
    expect(second.b.seals[15]).toBe(0)
    const saved = fixture(20, (r) => {
      r.weapons = [0, 1, 2].map((id) => ({ id, level: 1 }))
      r.relics = [3]
    })
    saved.tick(saved.b.boss!.pulse)
    expect([...saved.b.seals].filter((t) => t > saved.b.ticks)).toHaveLength(1)
  })

  it('blocks R30 regeneration with sterilization but keeps its invulnerable phase', () => {
    for (const burning of [true, false]) {
      const { b, tick, hit } = fixture(30)
      const boss = b.boss!
      boss.hp = boss.max * 0.5
      if (burning) boss.burn = boss.pulse + 1
      tick(boss.pulse - 1)
      const initial = boss.hp
      tick(1)
      expect(boss.hp > initial).toBe(!burning)
      expect(boss.guard).toBeGreaterThan(boss.age)
      const after = boss.hp
      hit(boss)
      expect(boss.hp).toBe(after)
    }
  })

  it('suppresses regeneration and summons extra experiments on R40', () => {
    const { b, tick } = fixture(40, (r) => {
      r.stats[2] = 5
    })
    expect(b.regen).toBe(0)
    tick(b.boss!.pulse)
    expect(b.units.filter((e) => e.kind === 8)).toHaveLength(2)
  })

  it('audits the highest-level weapon and reduces armor in the reputation zone', () => {
    const audit = fixture(45, (r) => {
      r.weapons.push({ id: 4, level: 5 })
    })
    const cash = audit.r.gold
    audit.tick(audit.b.boss!.pulse)
    expect(audit.r.gold).toBeLessThan(cash)
    expect(audit.b.seals[4]).toBeGreaterThan(audit.b.ticks)
    const committee = fixture(50, (r) => {
      r.stats[2] = 3
    })
    const armor = committee.b.armor
    committee.tick(committee.b.boss!.pulse + 3)
    expect(committee.b.armor).toBeLessThan(armor)
    committee.tick(74)
    expect(committee.b.armor).toBeCloseTo(armor)
  })

  it('uses recent weapon damage to adapt at R55, then seals and summons on R60', () => {
    const judge = fixture(55, (r) => {
      r.weapons.push({ id: 4, level: 5 })
    })
    judge.b.damageBy[2] = 100
    judge.tick(judge.b.boss!.pulse)
    const boss = judge.b.boss!
    expect(boss.resist).toBe(2)
    const hp = boss.hp
    judge.hit(boss, 10, 2)
    const resisted = hp - boss.hp
    judge.hit(boss, 10, 4)
    expect(hp - boss.hp - resisted).toBeCloseTo(resisted * 2)
    const nobel = fixture(60)
    nobel.tick(nobel.b.boss!.pulse)
    expect(nobel.b.seals[2]).toBeGreaterThan(nobel.b.ticks)
    expect(nobel.b.units.filter((e) => e.kind === 31)).toHaveLength(3)
  })

  it.each([45, 50, 55, 60])('prevents immediate boss kills and caps battle time on R%i', (round) => {
    const { b, hit } = fixture(round)
    b.boss!.age = 150
    hit(b.boss!)
    expect(b.boss!.dead).toBe(false)
    b.ticks = 3599
    b.step()
    expect(b.lost).toBe(true)
    expect(b.won).toBe(false)
  })

  it('gates outer funding objects on range and ignores them for victory', () => {
    const short = fixture(1)
    const distance = short.b.range + 10
    const crystal = short.b.spawn(35, distance)
    short.b.cd.fill(0)
    short.tick(1)
    expect(crystal.hp).toBe(crystal.max)
    expect(short.b.won).toBe(true)
    const long = fixture(1, (r) => {
      r.stats[1] = 5
    })
    const extra = long.b.spawn(35, distance)
    const start = long.r.gold
    long.b.cd.fill(0)
    long.tick(1)
    expect(extra.hp).toBeLessThan(extra.max)
    if (!extra.dead) long.hit(extra)
    expect(long.r.gold).toBeGreaterThan(start)
    expect(long.r.xp + long.r.pending).toBeGreaterThan(0)
  })

  it('clears status, shield and orientation fields when a pooled enemy returns', () => {
    const pool = new Pool(() => new Unit())
    const grid = new Grid()
    const original = pool.get().init(1, 58, 0, 64, 100, 5, true)
    original.child = true
    original.dead = true
    original.shield = 50
    original.chill = 45
    original.weak = 12
    original.resist = 3
    pool.put(original)
    const reused = pool.get().init(2, 1, Math.PI, 64, 100, 5, false)
    expect(reused).toBe(original)
    expect(reused).toMatchObject({
      child: false,
      dead: false,
      shield: 0,
      chill: 0,
      weak: 0,
      resist: -1,
      x: -64,
    })
    grid.add(reused)
    const found: Unit[] = []
    grid.near(-64, 0, 2, (u) => found.push(u))
    grid.clear()
    grid.near(-64, 0, 2, (u) => found.push(u))
    expect(found).toEqual([reused])
  })

  it('keeps attack speed finite after repeated networking bonuses', () => {
    const r = run(59)
    r.stats[3] = 5
    for (let i = 0; i < 12; i++) {
      eventEffect(r, { network: 2 })
      const rate = new Battle(r).rate
      expect(Number.isFinite(rate) && rate > 0).toBe(true)
    }
  })

  it('caps factory-lab interest even when gold bonuses stack', () => {
    const a = run(51, [1]),
      b = run(51)
    for (const r of [a, b]) {
      r.gold = 500
      r.stats[4] = 5
      r.elite = true
      advance(r)
    }
    expect(a.gold - b.gold).toBeGreaterThan(0)
    expect(a.gold - b.gold).toBeLessThanOrEqual(25)
  })
})

describe('enemy effects and relic counters', () => {
  it('slows the attack cycle on dispatch errors and splits senior work into two jobs', () => {
    const { b, hit, tick } = fixture(1)
    const speed = b.rate
    const senior = b.spawn(3)
    const normalSpeed = senior.speed
    hit(senior)
    expect(b.units.filter((u) => u.kind === 34)).toHaveLength(2)
    hit(b.spawn(0))
    tick(2)
    expect(b.rate).toBeLessThan(speed)
    const rush = b.spawn(1, 35)
    expect(rush.speed).toBeGreaterThan(normalSpeed)
    tick(1)
    expect(b.cd[15]).toBeLessThan(100)
  })

  it('guards equipment reservations, delays dry-lab weapons and retreats at half HP', () => {
    const { b, hit } = fixture(11)
    const reserved = b.spawn(2)
    hit(reserved, 0.01)
    expect(reserved.guard).toBeGreaterThan(reserved.age)
    const hp = reserved.hp
    hit(reserved)
    expect(reserved.hp).toBe(hp)
    b.spawn(5)
    expect(b.seals[2]).toBeGreaterThan(b.ticks)
    const hypothesis = b.spawn(6, 100)
    hypothesis.shield = 0
    hit(hypothesis, hypothesis.max * 0.6)
    expect(hypothesis.dist).toBeGreaterThan(100)
    expect(b.spawn(7).shield).toBeGreaterThan(0)
  })

  it('stops contamination healing on burned targets and reduces nearby damage', () => {
    const { b, tick } = fixture(11)
    const original = b.atk
    const source = b.spawn(4, 100, 0)
    const patient = b.spawn(1, 105, 0)
    const burned = b.spawn(1, 108, 0)
    for (const unit of [source, patient, burned]) unit.speed = 0
    patient.hp = patient.max / 2
    burned.hp = burned.max / 2
    burned.burn = 120
    tick(60)
    expect(patient.hp).toBeGreaterThan(patient.max / 2)
    expect(burned.hp).toBeLessThanOrEqual(burned.max / 2)
    expect(b.atk).toBeLessThan(original)
  })

  it('allows a reviewer to seal an equipped weapon and chills nearby attacks', () => {
    const { b, tick } = fixture(21)
    const initial = b.rate
    const reviewer = b.spawn(8)
    reviewer.shield = 0
    b.spawn(10, 130).speed = 0
    tick(120)
    expect(b.rate).toBeLessThan(initial)
    expect(reviewer.shield).toBeGreaterThan(0)
    expect(b.seals[2]).toBeGreaterThan(b.ticks)
  })

  it('extends a postdoc wave only once, delays healing and refunds part of the drain', () => {
    const { b, r, tick, hit } = fixture(31)
    const duration = b.duration
    const regen = b.regen
    b.spawn(12)
    const extended = b.duration
    b.spawn(12)
    expect(b.duration).toBe(extended)
    expect(extended).toBeGreaterThan(duration)
    const before = r.gold
    const collector = b.spawn(13)
    tick(60)
    expect(b.regen).toBeLessThan(regen)
    expect(r.gold).toBeLessThan(before)
    const after = r.gold
    hit(collector)
    expect(r.gold).toBeGreaterThan(after)
  })

  it('reveals cloaked targets with the SSH key and steals funds when a student teleports', () => {
    const { b, r, tick } = fixture(41)
    b.ticks = Math.ceil(b.duration / 2)
    const ghost = b.spawn(16, 100)
    tick(1)
    expect(ghost.hidden).toBeGreaterThan(ghost.age)
    expect(b['target'](15)).toBeUndefined()
    r.relics.push(7)
    expect(b['target'](15)).toBe(ghost)
    const student = b.spawn(17, 45)
    const before = r.gold
    tick(25)
    expect(student.hidden).toBeGreaterThan(student.age)
    expect(r.gold).toBeLessThan(before)
  })

  it('suppresses regeneration on contact and reduces audience range and attack rate', () => {
    const { b, tick } = fixture(46)
    const range = b.range,
      rate = b.rate
    b.spawn(18, 100)
    b.spawn(21, 35)
    tick(4)
    expect(b.range).toBeLessThan(range)
    expect(b.rate).toBeLessThan(rate)
    expect(b.regen).toBe(0)
  })

  it('intercepts one power outage and ignores crowd control on the external auditor', () => {
    const { b, r, hit } = fixture(1, (r) => {
      r.relics = [6]
    })
    const health = r.hp
    b.spawn(26)
    expect(r.hp).toBe(health)
    expect(b.ice).toBe(true)
    const audit = b.spawn(27)
    expect(r.blocked).toBe(6)
    hit(audit, 0.01, 6)
    expect(audit.chill).toBe(0)
    expect(audit.slow).toBe(0)
  })

  it('distinguishes the six global enemies by speed, debuffs, split, defense and resistance', () => {
    const { b, tick, hit } = fixture(56)
    const speed = b.spawn(28).speed
    const tank = b.spawn(31)
    expect(speed).toBeGreaterThan(tank.speed)
    const range = b.range,
      rate = b.rate,
      crit = b.crit
    b.spawn(29, 120)
    b.spawn(32)
    tick(34)
    expect(b.range).toBeLessThan(range)
    expect(b.rate).toBeLessThan(rate)
    expect(b.crit).toBeLessThan(crit)
    const split = b.spawn(30)
    expect(split.hp).toBeLessThan(tank.max)
    hit(split)
    expect(b.units.filter((u) => u.kind === 34)).toHaveLength(3)
    expect(b.spawn(33).resist).toBe(2)
  })
})

describe('checkpoint data and prestige', () => {
  afterEach(() => vi.unstubAllGlobals())
  function memory() {
    const values = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => values.get(k) ?? null,
      setItem: (k: string, v: string) => values.set(k, v),
      removeItem: (k: string) => values.delete(k),
    })
    return values
  }

  it('round trips the player, journal history, gear, pending offers and random state', () => {
    memory()
    const r = run(55, [2, 5])
    r.name = '홍연구'
    r.female = true
    r.accepted = [9, 11]
    r.papers = 2
    r.if10 = journals[9].score10 + journals[11].score10
    r.weapons = [
      { id: 12, level: 8 },
      { id: 3, level: 1 },
    ]
    r.relics = [1, 2]
    r.pending = 3
    expect(write('run', r)).toBe(true)
    const restored = checkpoint()
    expect(restored).toEqual(r)
    expect(roll(restored!)).toEqual(roll(r))
    expect(write('run', null)).toBe(true)
    expect(checkpoint()).toBeNull()
  })

  it('resumes a 1.2.0 event checkpoint with its rewards already applied', () => {
    memory()
    const r = run(14, [0, 1])
    eventEffect(r, events[0].choices[0].effect)
    expect(write('run', { ...r, storyRound: 14, recentEvents: [5, 0] })).toBe(true)
    const saved = checkpoint()!
    expect(saved).toMatchObject({ round: 14, gold: r.gold, stats: r.stats, hp: r.hp, elite: false })
    advance(saved)
    expect(saved.round).toBe(15)
    expect(saved.pending).toBe(0)
  })

  it('rejects malformed JSON, an incomplete record, invalid weapon IDs and missing storage', () => {
    const values = memory()
    values.set(key + 'run', '{')
    expect(checkpoint()).toBeNull()
    write('run', { round: 15 })
    expect(checkpoint()).toBeNull()
    write('run', { ...run(), weapons: [{ id: 99, level: 1 }] })
    expect(checkpoint()).toBeNull()
    vi.stubGlobal('localStorage', undefined)
    expect(write('run', run())).toBe(false)
    expect(checkpoint()).toBeNull()
  })

  it('awards prestige for the completed run once and banks only the extra endless rounds', () => {
    const r = run(60)
    const m = initMeta()
    const earned = reward(r, m, true)
    expect(earned).toBeGreaterThan(0)
    expect(m.wins).toBe(1)
    expect(m.best).toBe(60)
    expect(reward(r, m, true)).toBe(0)
    expect(m.wins).toBe(1)
    r.endless = true
    expect(reward(r, m, false)).toBe(0)
    r.round = 70
    const extra = reward(r, m, false)
    expect(extra).toBeGreaterThan(0)
    expect(extra).toBeLessThan(earned)
    expect(m.fame).toBe(earned + extra)
    expect(reward(r, m, false)).toBe(0)
  })

  it('rejects malformed arrays and indices before loading them into the next battle', () => {
    memory()
    for (const invalid of [
      { rules: null },
      { rules: [0, 99] },
      { stats: [0, 0, 0, null, 0] },
      { perks: [0, 1] },
      { difficulty: 5 },
      { accepted: [999] },
      { relics: [-1] },
      { extra: 50 },
      { gold: '1G' },
      { pending: -1 },
      { weapons: [{ id: 0, level: 10 }] },
      {
        weapons: [
          { id: 2, level: 2 },
          { id: 2, level: 3 },
        ],
      },
    ]) {
      write('run', { ...run(), ...invalid })
      expect(checkpoint(), JSON.stringify(invalid)).toBeNull()
    }
  })

  it('loads valid metaprogression and falls back when unlock data is damaged', () => {
    memory()
    const meta = { fame: 17, wins: 1, best: 61, unlocks: [6, 12] }
    write('meta', meta)
    expect(read('meta', initMeta())).toEqual(meta)
    for (const invalid of [{ ...meta, unlocks: null }, false, 0]) {
      write('meta', invalid)
      expect(read('meta', initMeta())).toEqual(initMeta())
    }
  })
})
