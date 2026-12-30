import { afterEach, describe, expect, it, vi } from 'vitest'
import { events } from '../src/data/contentDb'
import { bossRounds, reviewsAt } from '../src/data/catalog'
import { newRun, maxHP } from '../src/engine/run'
import { checkpoint } from '../src/engine/save'
import { chooseEvent, drawEvent, hasEvent, storyEffect } from '../src/engine/story'

describe('two-choice stories', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('keeps opening waves and bosses, with a story before every journal', () => {
    const rounds = Array.from({ length: 60 }, (_, i) => i + 1)
    expect(rounds.filter(hasEvent)).toHaveLength(44)
    expect(rounds.filter((n) => !hasEvent(n))).toEqual([
      1, 10, 11, 20, 21, 30, 31, 40, 41, 45, 46, 50, 51, 55, 56, 60,
    ])
    expect(rounds.filter((n) => reviewsAt(n).length).every(hasEvent)).toBe(true)
    expect([61, 62, 63, 64, 65, 66].map(hasEvent)).toEqual([false, true, true, true, false, false])
  })
  it.each([0, 50, 1000])('always offers both choices at %i G and resolves only once', (gold) => {
    const r = newRun(71, 0, [0, 1], 0)
    for (r.round = 1; r.round <= 60; r.round++) {
      r.gold = gold
      const id = drawEvent(r)
      if (bossRounds.includes(r.round) || r.round === 1 || bossRounds.includes(r.round - 1)) {
        expect(id).toBe(-1)
        continue
      }
      const e = events[id]
      expect(e.phase).toBe(r.round > 40 ? 'prof' : 'student')
      expect(e.choices).toHaveLength(2)
      if (id === 6) expect(r.round >= 21 && r.round <= 30).toBe(true)
      if (id === 7) expect(r.round <= 45).toBe(true)
      expect(chooseEvent(r, id, 2)).toBe(false)
      for (const pick of [0, 1]) {
        const copy = structuredClone(r)
        expect(chooseEvent(copy, id, pick)).toBe(true)
        expect(copy.gold).toBeGreaterThanOrEqual(0)
        const after = structuredClone(copy)
        expect(drawEvent(copy)).toBe(-1)
        expect(chooseEvent(copy, id, 1 - pick)).toBe(false)
        expect(copy).toEqual(after)
      }
      expect(chooseEvent(r, id, r.round % 2)).toBe(true)
      expect(r.elite).toBe(false)
    }
  })
  it('prefers unseen events and excludes an expensive story for a player with 0 G', () => {
    const r = newRun(23, 0, [0, 1], 0)
    r.gold = 1000
    const seen = new Set<number>()
    for (r.round = 2; r.round <= 9; r.round++) {
      const id = drawEvent(r)
      expect(seen.has(id)).toBe(false)
      seen.add(id)
      expect(chooseEvent(r, id, 0)).toBe(true)
    }
    r.round = 12
    r.gold = 0
    expect(chooseEvent(r, 2, 1)).toBe(false)
  })
  it('converts positive overflow without overriding a relic or draining a stat below zero', () => {
    const r = newRun(1, 0, [], 0)
    r.stats = [4, 7, 5, 0, 0]
    const raw = { tech: 2, english: 1, network: -2, hp: -15 }
    expect(storyEffect(r, raw)).toEqual({ tech: 1, gold: 10, hp: -15 })
    expect(raw).toEqual({ tech: 2, english: 1, network: -2, hp: -15 })
    r.round = 3
    r.hp = maxHP(r)
    expect(chooseEvent(r, 0, 0)).toBe(true)
    expect(r.stats).toEqual([5, 7, 5, 0, 0])
    expect(r.hp).toBe(maxHP(r) - 15)
  })
  it('restores a story checkpoint, upgrades an older battle and rejects corrupt history', () => {
    const r = newRun(1, 0, [], 0)
    r.round = 12
    chooseEvent(r, 0, 0)
    const saved: Partial<typeof r> = { ...r }
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(saved) })
    const loaded = checkpoint()!
    expect(loaded).toEqual(r)
    expect(drawEvent(loaded)).toBe(-1)
    saved.recentEvents = [999]
    expect(checkpoint()).toBeNull()
    saved.recentEvents = [0, 0]
    expect(checkpoint()).toBeNull()
    delete saved.recentEvents
    delete saved.storyRound
    expect(checkpoint()).toMatchObject({ recentEvents: [], storyRound: 0 })
  })
})
