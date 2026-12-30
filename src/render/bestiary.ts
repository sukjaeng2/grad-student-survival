import { journals } from '../data/catalog'
import { gold, ink, pixels, white } from './ink'
import { halo, lift } from './monsters'
import { coverPalette, journal_mimic_golem, paper_bat } from './journalArt'
import { lab_object } from './labObjects'
import { ui_doc_golem } from './paperwork'
import { hooded_phantom } from './phantoms'
import { boss_monolith, bossPalettes } from './monoliths'

const templates = { paper_bat, journal_mimic_golem, lab_object, ui_doc_golem, hooded_phantom, boss_monolith }
export type Template = keyof typeof templates

// IDs are shared with the battle engine, including chores, funds and supplement summons.
const ordinary: Template[] = [
  'lab_object',
  'ui_doc_golem',
  'lab_object',
  'ui_doc_golem',
  'lab_object',
  'lab_object',
  'lab_object',
  'ui_doc_golem',
  'hooded_phantom',
  'hooded_phantom',
  'lab_object',
  'lab_object',
  'ui_doc_golem',
  'ui_doc_golem',
  'ui_doc_golem',
  'ui_doc_golem',
  'hooded_phantom',
  'hooded_phantom',
  'ui_doc_golem',
  'lab_object',
  'ui_doc_golem',
  'ui_doc_golem',
  'lab_object',
  'ui_doc_golem',
  'hooded_phantom',
  'hooded_phantom',
  'lab_object',
  'hooded_phantom',
  'lab_object',
  'ui_doc_golem',
  'hooded_phantom',
  'lab_object',
  'ui_doc_golem',
  'hooded_phantom',
  'ui_doc_golem',
  'lab_object',
  'ui_doc_golem',
]
export function templateFor(kind: number): Template {
  if (ordinary[kind]) return ordinary[kind]
  if (kind >= 40 && kind < 40 + bossPalettes.length) return 'boss_monolith'
  if (kind >= 50 && kind < 50 + journals.length) return kind < 53 ? 'paper_bat' : 'journal_mimic_golem'
  throw new RangeError('No monster art for unit ' + kind)
}

const creatures = new Map<number, HTMLCanvasElement>()
const outline = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
]
export function enemySprite(kind: number, frame: number, combined = false) {
  const f = frame & 7,
    joint = combined && kind >= 59 && kind <= 61
  const key = (kind * 8 + f) * 2 + Number(joint)
  const cached = creatures.get(key)
  if (cached) return cached
  const template = templateFor(kind)
  const boss = template === 'boss_monolith'
  const n = boss ? 80 : kind >= 50 ? 64 : 40
  const art = pixels(n, n),
    result = pixels(n, n)
  templates[template](art, kind, f, joint)
  // Keep the edge around the body and its accessories, inside the aura.
  const g = result.c
  for (const [x, y] of outline) g.drawImage(art.canvas, x, y)
  g.globalCompositeOperation = 'source-in'
  result.box(0, 0, n, n, ink)
  g.globalCompositeOperation = 'source-over'
  g.drawImage(art.canvas, 0, 0)
  if (kind === 16) {
    g.globalCompositeOperation = 'destination-in'
    g.globalAlpha = 0.76 + 0.08 * lift[f]
    result.box(0, 0, n, n, white)
    g.globalAlpha = 1
  }
  g.globalCompositeOperation = 'destination-over'
  if (boss) halo(result, bossPalettes[kind - 40], f, 36, 5)
  if (kind >= 50) {
    const rank = joint ? 5 : Math.min(5, 1 + Math.floor((kind - 50) / 3))
    halo(result, joint ? gold : coverPalette(kind), f, 20 + 2 * rank, rank)
  }
  g.globalCompositeOperation = 'source-over'
  creatures.set(key, result.canvas)
  return result.canvas
}
