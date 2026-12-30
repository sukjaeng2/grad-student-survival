import { difficulties, journals, perks, stats, weapons } from '../data/catalog'
import { enemies, events, relics, rules } from '../data/contentDb'
import { cap, type Run } from './run'

export type Meta = { fame: number; unlocks: number[]; best: number; wins: number }
export const initMeta = (): Meta => ({ fame: 0, unlocks: [], best: 0, wins: 0 })
export const key = 'grad-lab.v1.'

const integer = (n: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= min && n <= max
const ids = (items: number[], count = Infinity) =>
  Array.isArray(items) && items.every((i) => integer(i, 0, count - 1))
const unique = (items: number[]) => new Set(items).size === items.length

export function read<T>(id: string, initial: T): T {
  try {
    const json = localStorage.getItem(key + id)
    const data = json ? JSON.parse(json) : null
    if (
      id === 'meta' &&
      (!data || !integer(data.fame) || !integer(data.best) || !integer(data.wins) || !ids(data.unlocks))
    )
      return initial
    return data ?? initial
  } catch {
    return initial
  }
}

export function write(id: string, data: unknown) {
  try {
    if (data === null) localStorage.removeItem(key + id)
    else localStorage.setItem(key + id, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

/** Validate the whole snapshot before using saved array indices in combat or in the HUD. */
export function checkpoint(): Run | null {
  const r = read<Run | null>('run', null)
  if (
    !r ||
    typeof r.name !== 'string' ||
    !r.name.trim() ||
    ![r.female, r.elite, r.revived, r.penalty, r.endless].every((v) => typeof v === 'boolean')
  )
    return null
  if (
    !integer(r.seed, 0, 0xffffffff) ||
    !integer(r.difficulty, 0, difficulties.length - 1) ||
    !integer(r.round, 1) ||
    !integer(r.level, 1) ||
    !Number.isFinite(r.hp) ||
    r.hp <= 0 ||
    ![r.xp, r.elapsed, r.maxDPS].every((v) => Number.isFinite(v) && v >= 0)
  )
    return null
  if (
    ![
      r.gold,
      r.heals,
      r.power,
      r.life,
      r.pending,
      r.kills,
      r.papers,
      r.if10,
      r.haste,
      r.review,
      r.promotion,
      r.rerolls,
      r.banked,
    ].every((n) => integer(n))
  )
    return null
  if (
    !integer(r.extra, -1, enemies.length - 1) ||
    !integer(r.blocked, -1, relics.length - 1) ||
    !ids(r.rules, rules.length) ||
    !unique(r.rules) ||
    !ids(r.relics, relics.length) ||
    !unique(r.relics) ||
    !ids(r.unlocks) ||
    !ids(r.accepted, journals.length)
  )
    return null
  // Pre-1.2 checkpoints were saved in combat and have no story history.
  if (r.recentEvents === undefined) r.recentEvents = []
  if (r.storyRound === undefined) r.storyRound = 0
  if (
    !ids(r.recentEvents, events.length) ||
    !unique(r.recentEvents) ||
    !integer(r.storyRound, 0, r.round) ||
    (r.storyRound > 0 && !r.recentEvents.length)
  )
    return null
  // Older runs and relics may pass the ordinary stat cap.
  if (!ids(r.stats) || r.stats.length !== stats.length || !ids(r.perks, 6) || r.perks.length !== perks.length)
    return null
  if (
    !Array.isArray(r.weapons) ||
    r.weapons.length > 6 ||
    !r.weapons.every((w) => w && integer(w.id, 0, weapons.length - 1) && integer(w.level, 1, cap(w.id))) ||
    !unique(r.weapons.map((w) => w.id))
  )
    return null
  return r
}

export function reward(r: Run, m: Meta, victory: boolean) {
  const firstWin = victory && r.round === 60 && !r.endless && r.banked === 0
  // Endless play carries the completed game's 35 points in r.banked.
  const bonus = firstWin || (r.endless && r.round >= 60) ? 15 : 0
  const earned = Math.max(0, Math.ceil(r.round / 3) + bonus - r.banked)
  r.banked += earned
  m.fame += earned
  m.best = Math.max(m.best, r.round)
  if (firstWin) m.wins++
  return earned
}
