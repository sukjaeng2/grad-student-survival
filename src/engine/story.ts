import { events, type Effect } from '../data/contentDb'
import { bossIndex, eventEffect, pick, statKeys, type Run } from './run'

// Replace only the old route picker. Opening waves and boss introductions
// keep their own timing. The same rule covers the endless epilogue.
export function hasEvent(round: number) {
  return round > 1 && bossIndex(round) < 0 && bossIndex(round - 1) < 0
}

function available(r: Run, id: number) {
  const e = events[id]
  return (
    !!e &&
    e.phase === (r.round > 40 ? 'prof' : 'student') &&
    (id !== 6 || (r.round >= 21 && r.round <= 30)) &&
    (id !== 7 || r.round <= 45) &&
    e.choices.every((c) => r.gold + (c.effect.gold ?? 0) >= 0)
  )
}

export function drawEvent(r: Run): number {
  if (!hasEvent(r.round) || r.storyRound === r.round) return -1
  const options = events.map((_, i) => i).filter((i) => available(r, i))
  // Draw from the least recently seen stories first. If the budget changes
  // between waves, newly affordable stories return to the pool immediately.
  const unseen = options.filter((i) => !r.recentEvents.includes(i))
  if (unseen.length) return pick(r, unseen)
  return r.recentEvents.find((i) => options.includes(i))!
}

export function storyEffect(r: Run, raw: Effect): Effect {
  const effect = { ...raw }
  // Mandatory stories must not stack the five core stats indefinitely.
  // Keep any surplus acquired through a relic or a previous release.
  for (const [i, key] of statKeys.entries()) {
    const delta = raw[key]
    if (!delta) continue
    const actual = Math.max(-r.stats[i], Math.min(delta, Math.max(0, 5 - r.stats[i])))
    if (actual) effect[key] = actual
    else delete effect[key]
    if (delta > actual) effect.gold = (effect.gold ?? 0) + (delta - actual) * 5
  }
  return effect
}

export function chooseEvent(r: Run, id: number, choice: number): boolean {
  if (!hasEvent(r.round) || r.storyRound === r.round || !available(r, id) || !(choice === 0 || choice === 1))
    return false
  eventEffect(r, storyEffect(r, events[id].choices[choice].effect))
  r.storyRound = r.round
  r.recentEvents = r.recentEvents.filter((i) => i !== id)
  r.recentEvents.push(id)
  return true
}
