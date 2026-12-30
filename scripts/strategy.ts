import { recipes, starters } from '../src/data/catalog'
import { events } from '../src/data/contentDb'
import { chooseEvent, drawEvent, storyEffect } from '../src/engine/story'
import {
  type Offer,
  type Run,
  buyOffer,
  buyRelic,
  fuse,
  heal,
  healCost,
  maxHP,
  newRun,
  offerCost,
  relicCost,
  reroll,
  rerollCost,
  roll,
  shopOpen,
  stock,
  take,
  weapon,
} from '../src/engine/run'

export const strategies = ['광역·CC', '관통', '탱킹', '무작위']
const builds = [
  { starter: 0, target: 12, stats: [36, 30, 28, 31, 25], labs: [0, 4, 5, 1, 2, 3] },
  { starter: 2, target: 13, stats: [36, 28, 27, 33, 26], labs: [0, 3, 4, 5, 1, 2] },
  { starter: 3, target: 14, stats: [32, 29, 37, 28, 25], labs: [2, 3, 4, 0, 5, 1] },
]

// Only public actions are available to the bot. Its random choices never consume the combat RNG.
export class Player {
  readonly run: Run
  firstFusion = 0
  firstLegend = 0
  private state: number
  private readonly build: (typeof builds)[number] | undefined

  constructor(seed: number, difficulty: number, strategy: number) {
    this.state = seed ^ 0x7951c02d
    this.build = builds[strategy]
    const pool = [0, 1, 2, 3, 4, 5]
    const labs = Array.from({ length: 4 }, () => pool.splice(Math.floor(this.random() * pool.length), 1)[0])
    const priorities = this.build?.labs
    if (priorities) labs.sort((a, b) => priorities.indexOf(a) - priorities.indexOf(b))
    const starter = this.build?.starter ?? starters[Math.floor(this.random() * starters.length)]
    this.run = newRun(seed, difficulty, labs.slice(0, 2), starter)
  }

  private random() {
    this.state = (Math.imul(this.state, 1664525) + 1013904223) >>> 0
    return this.state / 2 ** 32
  }

  // Re-evaluate the tree after each fusion. Two recipes require reacquiring a consumed ingredient.
  private targets() {
    if (!this.build) return []
    const legendary = [this.build.target, 12, 13, 14].find((id) => !weapon(this.run, id))
    if (!legendary) return []
    return [legendary, ...recipes[legendary].filter((id) => !weapon(this.run, id))]
  }

  private combine() {
    for (;;) {
      const targets = this.targets()
      const order = targets.length ? targets : [12, 13, 14, 6, 7, 8, 9, 10, 11]
      const id = order.find((id) => fuse(this.run, id))
      if (id === undefined) return
      this.firstFusion ||= this.run.round
      if (id >= 12) this.firstLegend ||= this.run.round
    }
  }

  private score(o: Offer) {
    if (!this.build) return this.random() * 50
    const r = this.run
    if (o.kind === 'stat') {
      // Keep base accuracy, health and damage growing while building towards the next pair.
      const target = this.build.stats[o.id] >= 32 ? 5 : 3
      const behind = r.stats[o.id] < Math.min(target, Math.ceil(r.round / 8))
      return this.build.stats[o.id] + (behind ? 23 : 0) + (o.id === 4 && r.round < 20 ? 9 : 0)
    }
    if (o.kind === 'perk')
      return o.id === 1 && r.round > 24 && r.perks[1] < 3 ? 54 : ([28, 29, 30][o.id] ?? 25)
    if (o.kind !== 'weapon') return o.kind === 'power' ? 39 : 35
    const w = weapon(this.run, o.id)
    if (o.id >= 12) return 66
    const targets = this.targets()
    const parts = targets.flatMap((id) => recipes[id])
    if (parts.includes(o.id)) return (o.id >= 6 ? 54 : 47) + (w?.level ?? 0)
    return w ? 32 + w.level : 10
  }

  private choice(offers: Offer[]) {
    return offers.map((o) => ({ o, score: this.score(o) })).sort((a, b) => b.score - a.score)[0]
  }

  private reserve() {
    const r = this.run
    return r.round >= 55 ? healCost(r) * 2.5 : r.round >= 20 ? healCost(r) : 0
  }

  levelUp() {
    const r = this.run
    while (r.pending > 0) {
      let pick = this.choice(roll(r))
      if (this.build && pick.score < 32 && r.gold >= this.reserve() + rerollCost(r) && reroll(r))
        pick = this.choice(roll(r))
      const pending = r.pending
      take(r, pick.o)
      if (r.pending >= pending) throw new Error('증강 선택 실패 ' + JSON.stringify(pick.o))
      this.combine()
    }
  }

  prepare() {
    const r = this.run
    this.levelUp()
    if (shopOpen(r.round)) {
      const items = stock(r)
      const pick = this.choice(roll(r))
      const budget = () => r.gold - this.reserve()
      const rank = [9, 11, 10, 5, 1, 0, 2, 7, 3, 4, 6, 8]
      if (this.build) items.sort((a, b) => rank.indexOf(a) - rank.indexOf(b))
      const item = items.find((id) => relicCost(r, id) <= budget() && !r.relics.includes(id))
      if (item !== undefined) buyRelic(r, item)
      if (pick && offerCost(r, pick.o) <= budget() && (!this.build || pick.score >= 28)) buyOffer(r, pick.o)
      this.combine()
    }
    const id = drawEvent(r)
    if (id < 0) return -1
    const [left, right] = events[id].choices.map((c) => storyEffect(r, c.effect))
    const healthDelta = (right.hp ?? 0) - (left.hp ?? 0)
    const goldDelta = (right.gold ?? 0) - (left.gold ?? 0)
    // Choose more funding unless hurt, then prefer healing. Break ties to the left.
    let choice = this.build
      ? Number((r.hp < maxHP(r) * 0.5 && healthDelta ? healthDelta : goldDelta) > 0)
      : Number(this.random() < 0.5)
    if (!chooseEvent(r, id, choice)) {
      choice = 1 - choice
      if (!chooseEvent(r, id, choice)) throw new Error('돌발사건 선택 실패 R' + r.round + ' #' + id)
    }
    return choice
  }

  rescue() {
    const r = this.run
    if (r.hp > 0 && r.hp <= maxHP(r) * (r.round >= 55 ? 0.5 : 0.32) && r.gold >= healCost(r)) heal(r)
  }
}
