import { describe, expect, it } from 'vitest'
import { enemies } from '../src/data/contentDb'
import { bosses, journals } from '../src/data/catalog'
import { templateFor } from '../src/render/bestiary'

describe('enemy pixel templates', () => {
  it('covers all ordinary monsters and the three summoned or bonus sprites', () => {
    const types = [...enemies.map((_, i) => templateFor(i)), ...[34, 35, 36].map(templateFor)]
    expect(new Set(types)).toEqual(new Set(['lab_object', 'ui_doc_golem', 'hooded_phantom']))
    expect([0, 4, 5, 10].every((id) => types[id] === 'lab_object')).toBe(true)
    expect([1, 18, 23].every((id) => types[id] === 'ui_doc_golem')).toBe(true)
    expect([8, 16, 17].every((id) => types[id] === 'hooded_phantom')).toBe(true)
  })
  it('uses flying manuscripts through the masters stage and book mimics thereafter', () => {
    journals.forEach((j, i) =>
      expect(templateFor(50 + i)).toBe(j.round <= 20 ? 'paper_bat' : 'journal_mimic_golem'),
    )
  })
  it('reserves the large portraits for the eight bosses and rejects unassigned IDs', () => {
    bosses.forEach((_, i) => expect(templateFor(40 + i)).toBe('boss_monolith'))
    for (const id of [-1, 37, 39, 48, 49, 50 + journals.length])
      expect(() => templateFor(id)).toThrow(RangeError)
  })
})
