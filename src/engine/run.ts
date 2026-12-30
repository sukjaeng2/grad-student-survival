import { bossRounds, recipes } from '../data/catalog'
import { relics, type Effect } from '../data/contentDb'
export type Offer = { kind: 'weapon' | 'stat' | 'perk' | 'power' | 'life'; id: number }
export const statKeys = ['tech', 'english', 'mental', 'network', 'funding'] as const
export type Run = ReturnType<typeof newRun>
export function newRun(seed: number, difficulty: number, rules: number[], starter: number) {
  const has = (i: number) => rules.includes(i)
  return {
    name: '김연구',
    female: false,
    seed: seed >>> 0,
    difficulty,
    rules,
    round: 1,
    hp: 150 - (has(1) ? 15 : 0) - (has(6) ? 15 : 0),
    stats: [has(0) ? 2 : 0, 0, 0, 0, 0],
    perks: [0, 0, 0],
    power: 0,
    life: 0,
    gold: Math.round((100 + (has(1) ? 120 : 0)) * (has(0) ? 0.7 : 1)),
    heals: 0,
    weapons: [{ id: starter, level: has(6) ? 2 : 1 }],
    relics: [] as number[],
    unlocks: [] as number[],
    pending: 0,
    level: 1,
    xp: 0,
    kills: 0,
    elapsed: 0,
    maxDPS: 0,
    elite: false,
    recentEvents: [] as number[],
    storyRound: 0,
    revived: false,
    papers: 0,
    if10: 0,
    accepted: [] as number[],
    haste: 0,
    extra: -1,
    review: 0,
    promotion: 0,
    penalty: false,
    blocked: -1,
    endless: false,
    rerolls: 0,
    banked: 0,
  }
}
export function random(r: Run) {
  r.seed = (Math.imul(1664525, r.seed) + 1013904223) >>> 0
  return r.seed / 4294967296
}
export function pick<T>(r: Run, a: T[]): T {
  return a[Math.floor(random(r) * a.length)]
}
export const has = (r: Run, id: number) => r.blocked !== id && r.relics.includes(id)
export const bossIndex = (n: number) => (n > 60 && n % 5 === 0 ? 7 : bossRounds.indexOf(n))
export const shopOpen = (n: number) => n % 5 === 1 || n === 54 || n === 59
export const maxHP = (r: Run) =>
  Math.round((150 + r.stats[2] * 24 + (has(r, 0) ? 10 : 0)) * (1 + 0.15 * r.life))
export const healCost = (r: Run) =>
  Math.round((100 + 70 * r.heals + 10 * r.heals * r.heals) * (has(r, 12) ? 0.75 : 1))
export const luck = (r: Run) => r.stats[4] + (r.difficulty === 2 ? 2 : 0)
export const xpGoal = (r: Run) => 32 + Math.min(80, r.level) * 2
export const cap = (id: number) => (id >= 12 ? 10 : 5)
export const weapon = (r: Run, id: number) => r.weapons.find((w) => w.id === id)
export function heal(r: Run) {
  const cost = healCost(r)
  if (r.gold < cost || r.hp <= 0 || r.hp >= maxHP(r)) return false
  r.gold -= cost
  r.heals++
  r.hp = Math.min(maxHP(r), r.hp + maxHP(r) * 0.4)
  return true
}
export function incomeAmount(r: Run, value: number) {
  if (r.round === 60) return 0
  return Math.round(value * (1 + r.stats[4] * 0.06 + (has(r, 4) ? 0.12 : 0)) * (r.elite ? 1.6 : 1))
}
export function income(r: Run, value: number) {
  const gain = incomeAmount(r, value)
  r.gold += gain
  return gain
}
export function xp(r: Run, value: number) {
  const gain =
    value *
    (1 +
      r.stats[4] * 0.05 +
      (has(r, 10) ? 0.4 : 0) +
      (r.rules.includes(0) ? 0.2 : 0) -
      (r.rules.includes(2) ? 0.15 : 0))
  r.xp += gain
  while (r.xp >= xpGoal(r)) {
    r.xp -= xpGoal(r)
    r.level++
    r.pending++
  }
  return gain
}
export function canFuse(r: Run, id: number) {
  return id >= 6 && !!recipes[id] && !weapon(r, id) && recipes[id].every((i) => weapon(r, i)?.level === 5)
}
export function fuse(r: Run, id: number) {
  if (!canFuse(r, id)) return false
  r.weapons = r.weapons.filter((w) => !recipes[id].includes(w.id))
  r.weapons.push({ id, level: 1 })
  return true
}
export function roll(r: Run) {
  const pool: { o: Offer; weight: number }[] = []
  const add = (kind: Offer['kind'], id: number, weight: number) => pool.push({ o: { kind, id }, weight })
  for (let id = 0; id < 15; id++) {
    const w = weapon(r, id)
    if (w && w.level < cap(id)) add('weapon', id, id >= 6 ? 4 + luck(r) * 0.35 : 3.5)
    if (!w && id < 6 && r.weapons.length < 6) add('weapon', id, 1.3)
  }
  r.stats.forEach((n, i) => {
    if (n < 5) add('stat', i, 1.3)
  })
  r.perks.forEach((n, i) => {
    if (n < 5) add('perk', i, 0.55 + luck(r) * 0.09)
  })
  const out: Offer[] = []
  if (
    (r.weapons.length === 6 && r.weapons.filter((w) => w.level === cap(w.id)).length >= 2) ||
    pool.length < 3
  ) {
    add('power', 0, 1)
    add('life', 0, 1)
  }
  while (pool.length && out.length < 3) {
    let m = random(r) * pool.reduce((s, item) => s + item.weight, 0)
    const index = pool.findIndex((x) => (m -= x.weight) <= 0)
    out.push(pool.splice(index, 1)[0].o)
  }
  if (out.length < 3) out.push({ kind: 'power', id: 1 })
  return out
}
export function valid(r: Run, o: Offer) {
  if (o.kind === 'weapon') {
    const w = weapon(r, o.id)
    return w ? w.level < cap(o.id) : o.id < 6 && r.weapons.length < 6
  }
  if (o.kind === 'stat') return r.stats[o.id] < 5
  if (o.kind === 'perk') return r.perks[o.id] < 5
  return true
}
function grant(r: Run, o: Offer) {
  const hp = maxHP(r)
  if (o.kind === 'weapon') {
    const w = weapon(r, o.id)
    if (w) w.level++
    else r.weapons.push({ id: o.id, level: 1 })
  } else if (o.kind === 'stat') r.stats[o.id]++
  else if (o.kind === 'perk') r.perks[o.id]++
  else if (o.kind === 'power' && o.id === 1) {
    r.hp = Math.min(maxHP(r), r.hp + hp * 0.4)
  } else r[o.kind]++
  r.hp += maxHP(r) - hp
}
export function take(r: Run, o: Offer) {
  if (r.pending <= 0 || !valid(r, o)) return false
  grant(r, o)
  r.pending--
  return true
}
export const discount = (r: Run) =>
  r.rules.includes(0)
    ? 0
    : Math.min(0.55, r.stats[3] * 0.04 + (r.rules.includes(5) ? 0.2 : 0) + (has(r, 10) ? 0.2 : 0))
export const price = (r: Run, n: number) => Math.round(n * (1 - discount(r)))
export const rerollCost = (r: Run) => price(r, (30 + Math.min(8, r.rerolls) * 12) * (r.penalty ? 2 : 1))
export function reroll(r: Run) {
  const cost = rerollCost(r)
  if (r.gold < cost) return false
  r.gold -= cost
  r.rerolls++
  return true
}
export const offerCost = (r: Run, o: Offer) =>
  price(r, (105 + r.round * 2) * (r.rules.includes(2) && o.kind === 'stat' && !o.id ? 1.1 : 1))
export function buyOffer(r: Run, o: Offer) {
  const cost = offerCost(r, o)
  if (!valid(r, o) || r.gold < cost) return false
  r.gold -= cost
  grant(r, o)
  return true
}
export const relicCost = (r: Run, id: number) =>
  price(r, { common: 155, rare: 260, legendary: 460 }[relics[id].rarity])
export function stock(r: Run) {
  const pool = relics
    .map((_, i) => i)
    .filter((i) => (i < 12 || r.unlocks.includes(i)) && !r.relics.includes(i))
  const items: number[] = []
  while (items.length < 3 && pool.length) {
    const chance = random(r) - luck(r) * 0.015
    const options = pool.filter(
      (i) => relics[i].rarity === (chance < 0.14 ? 'legendary' : chance < 0.52 ? 'rare' : 'common'),
    )
    const id = pick(r, options.length ? options : pool)
    items.push(id)
    pool.splice(pool.indexOf(id), 1)
  }
  return items
}
function obtain(r: Run, id: number) {
  const before = maxHP(r)
  r.relics.push(id)
  if (id === 1) r.stats[0]++
  if (id === 5) r.stats[1] += 2
  if (id === 10) r.stats[4] += 3
  r.hp += maxHP(r) - before
}
export function buyRelic(r: Run, id: number) {
  const cost = relicCost(r, id)
  if (r.gold < cost || r.relics.includes(id) || (id >= 12 && !r.unlocks.includes(id))) return false
  r.gold -= cost
  obtain(r, id)
  return true
}
export function eventEffect(r: Run, e: Effect) {
  const before = maxHP(r)
  statKeys.forEach((k, i) => (r.stats[i] = Math.min(15, Math.max(0, r.stats[i] + (e[k] ?? 0)))))
  r.hp = Math.min(maxHP(r), Math.max(1, r.hp + (e.hp ?? 0) + maxHP(r) - before))
  if (e.gold) {
    if (e.gold > 0) income(r, e.gold)
    else r.gold = Math.max(0, r.gold + e.gold)
  }
  r.review += e.review ?? 0
  r.extra = e.extra ?? -1
  r.haste = e.haste ?? 0
  r.promotion += e.promotion ?? 0
  if (e.rare && random(r) * 100 < e.rare) {
    const rare =
      stock(r).find((i) => relics[i].rarity === 'rare') ??
      relics.findIndex((item, i) => i < 12 && item.rarity === 'rare' && !r.relics.includes(i))
    if (rare >= 0) obtain(r, rare)
  }
}
export function advance(r: Run) {
  const boss = bossIndex(r.round) >= 0
  income(r, 12 + Math.floor(r.round * 0.25) + (boss ? 40 + r.promotion : 0) + (r.rules.includes(7) ? 10 : 0))
  if (r.rules.includes(1) && !r.penalty && r.round !== 60) r.gold += Math.min(25, Math.floor(r.gold * 0.15))
  if (r.elite) r.pending++
  r.blocked = -1
  r.hp = Math.min(maxHP(r), r.hp + (r.rules.includes(2) ? 5 : 0) + (boss ? maxHP(r) * 0.28 : 4))
  if (boss) r.promotion = 0
  r.round++
  r.elite = false
  r.haste = 0
  r.extra = -1
}
