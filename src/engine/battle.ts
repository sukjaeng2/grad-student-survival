import { enemies } from '../data/contentDb'
import { journals, reviewsAt } from '../data/catalog'
import { Grid, Missile, Pool, Unit, type Visual } from './field'
import { bossIndex, has, income, luck, maxHP, pick, random, xp, type Run } from './run'

const dry = [2, 7, 8, 12],
  wet = [4, 5, 8, 9, 10, 11, 13, 14]
const baseRange = 205
export const gunDelay = [42, 54, 38, 36, 16, 15, 54, 40, 24, 37, 23, 19, 42, 20, 39, 21, 27]
export const gunPower = [20, 12, 10, 15, 12, 6, 52, 22, 36, 45, 43, 21, 112, 76, 99, 13, 19]
export function weaponDamage(id: number, level: number) {
  return gunPower[id] * (1 + (level - 1) * (id >= 12 && id <= 14 ? 0.19 : 0.31))
}
const bossLife = [0, 720, 2100, 6300, 15500, 32500, 51000, 76000, 310000]
const minLife = [0, 5.5, 5.5, 6, 6, 6.5, 7, 7, 8]
const minionPool = new Pool(() => new Unit())
const missilePool = new Pool(() => new Missile())
const grid = new Grid()
const noop: Visual = () => {}
export class Battle {
  units: Unit[] = []
  missiles: Missile[] = []
  boss?: Unit
  bossId: number
  ticks = 0
  won = false
  lost = false
  journalXP = 0
  journalGold = 0
  count = 0
  sent = 0
  serial = 0
  damage = 0
  dps = 0
  maxDps = 0
  cash = 0
  crystals = 0
  range = baseRange
  area = 1
  rate = 1
  regen = 0
  armor = 0
  slowAmp = 1
  atk = 1
  crit = 0
  facing = 1
  attack = 0
  hit = 0
  endTick = 0
  strength: number
  difficulty: number
  speed: number
  cd = new Float32Array(17)
  seals = new Int32Array(17)
  damageBy = new Float64Array(17)
  normal: number[] = []
  elite: number[] = []
  timers = new Int32Array(40)
  blocked = false
  ice = false
  narrows = 0
  jammed = -1
  transfer = 0
  muteUntil = 0
  zone = 0
  patron = 0
  reduced = -1
  reduceTime = 0
  duration = 0
  extension = 0
  // A fixed arena radius lets different wave types be compared on the same scale.
  min_enemy_dist_ratio = 1
  pressure = 1
  approach = 1
  get elapsed() {
    return this.ticks / 30
  }
  constructor(
    public r: Run,
    public fx: Visual = noop,
  ) {
    const n = r.round,
      d = r.difficulty
    this.bossId = bossIndex(n)
    if (this.bossId < 0) {
      const phase = (n - 1) % 5
      const intensity = n < 6 ? 0.5 : n < 11 ? 1 : n <= 20 ? 1.75 : n <= 30 ? 2.5 : n <= 40 ? 3.5 : 2.6
      this.pressure = [0.4, 0.75, 1.28 * intensity, 1.9 * intensity, 2.05 * intensity][phase]
      this.approach = [0.57, 0.8, 0.95, 1, 1.03][phase]
    }
    this.difficulty = [1, 1.2, 1.43][d] * (n > 60 ? 1.065 ** (n - 60) : 1)
    this.strength = (1 + n * 0.068 + n * n * 0.0048) * this.difficulty * Math.min(1, 0.52 + n * 0.12)
    this.speed = (1 + d * 0.087) * (r.rules.includes(7) ? 1.05 : 1) * (1 + r.haste / 100)
    this.duration = Math.min(510, 255 + n * 4)
    this.count = Math.ceil((9 + n * 0.56) * (1 + d * 0.115))
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i]
      if (n > 60 || (e.from <= n && e.to >= n)) (e.elite ? this.elite : this.normal).push(i)
    }
    if (!this.elite.length) this.elite.push(n > 55 ? 33 : 8)
    if (!this.normal.length) this.normal.push(31)
    if (r.rules.includes(3)) this.drain(15)
    r.penalty = false
    this.compute()
    if (this.bossId !== -1) {
      this.boss = this.spawn(40 + this.bossId, 265, -Math.PI * 0.65)
      // The final committee also seals weapons and blocks income. Avoid multiplying all three pressures.
      const lifeScale = n === 60 ? 1 + (this.difficulty - 1) * 0.68 : this.difficulty
      this.boss.max = this.boss.hp = bossLife[this.bossId + 1] * lifeScale
      this.boss.speed = 36 * this.speed
      this.boss.pulse = 100
      this.count = Math.ceil(this.count * 0.48)
      this.duration = 600
    }
    for (const id of reviewsAt(n)) this.submit(id)
    if (r.extra >= 0) {
      this.spawn(r.extra)
      this.spawn(r.extra)
    }
    this.wave()
  }
  private drain(n: number) {
    const x = Math.min(this.r.gold, n)
    this.r.gold -= x
    return x
  }
  private strongest() {
    let best = -1,
      level = 0
    for (const w of this.r.weapons)
      if (w.level > level) {
        best = w.id
        level = w.level
      }
    return best
  }
  private mainWeapon() {
    let id = this.strongest()
    for (const w of this.r.weapons) if (this.damageBy[w.id] > (this.damageBy[id] ?? 0)) id = w.id
    return id
  }
  private seal(id: number, ticks: number) {
    if (id < 0) return
    if (!this.blocked && has(this.r, 3)) {
      this.blocked = true
      this.fx('note', 0, -72, 0, '자동 저장 · 봉인 방지')
      return
    }
    this.seals[id] = Math.max(this.ticks + ticks, this.seals[id])
    this.fx('note', 0, -70, id, '무기 봉인 ' + ticks / 30 + '초')
  }
  private debuff(i: number, time = 35) {
    this.timers[i] = this.ticks + time
  }
  private active(i: number) {
    return this.timers[i] > this.ticks
  }
  private compute() {
    const r = this.r,
      [tech, eng, mental, net] = r.stats
    const tenure = has(r, 9) && r.round > 40,
      assist = has(r, 11)
    this.range =
      (baseRange + eng * 16) *
      (has(r, 7) ? 1.15 : 1) *
      (this.narrows > this.ticks ? 0.8 : 1) *
      (this.active(26) ? 0.7 : this.active(18) ? 0.8 : this.active(7) || this.active(32) ? 0.9 : 1)
    this.area = (1 + eng * 0.09) * (r.rules.includes(4) ? 1.15 : 1)
    this.armor =
      (mental * 0.06 + (r.rules.includes(2) ? 0.15 : 0)) *
      (tenure ? 1.3 : 1.0) *
      (this.active(15) || this.zone > this.ticks ? 0.45 : 1)
    this.regen =
      this.bossId === 3 || this.active(21) ? 0 : (0.48 + mental * 0.36) * (this.active(12) ? 0.2 : 1)
    this.slowAmp = (1 + net * 0.06) * (r.rules.includes(5) ? 1.2 : 1)
    this.rate =
      (((1 + tech * 0.05) *
        (has(r, 0) ? 1.1 : 1) *
        (assist ? 1.18 / 0.82 : 1) *
        (r.rules.includes(4) ? 1.12 : 1)) /
        Math.max(0.35, 1 - 0.04 * net * (r.rules.includes(1) ? 0.9 : 1))) *
      (this.active(0) || this.active(10) ? 0.9 : 1) *
      (this.active(18) || this.active(29) ? 0.8 : 1) *
      (this.active(32) ? 0.85 : 1) *
      (this.active(36) ? 0.92 : 1)
    this.crit = Math.max(0, 0.05 + luck(r) * 0.025 + r.perks[0] * 0.05 - (this.active(29) ? 0.12 : 0))
    this.atk = (1 + tech * 0.1) * (tenure ? 1.3 : 1) * (this.active(4) ? 0.85 : 1) * (1 + 0.12 * r.power)
  }
  spawn(kind: number, dist = 280, angle = random(this.r) * Math.PI * 2, scale = 1) {
    const r = this.r,
      n = r.round
    const elite = !!enemies[kind]?.elite || kind >= 40
    const hp =
      this.strength *
      (elite ? 26 : 12) *
      scale *
      (kind === 31 ? 1.5 : kind === 27 ? 1.4 : 1) *
      (kind === 35 ? 1 : this.pressure)
    const speed =
      (42 + n * 0.57) *
      this.speed *
      this.approach *
      (kind === 1 || kind === 28 ? 1.7 : elite ? 0.86 : 1) *
      (kind === 31 ? 0.7 : 1)
    const u = minionPool.get().init(++this.serial, kind, angle, dist, hp, speed, elite)
    this.units.push(u)
    if (kind === 5 && !this.active(5)) {
      this.seal(r.weapons.find((w) => dry.includes(w.id))?.id ?? -1, 120)
      this.debuff(5, 210)
    }
    if (kind < 35) {
      if (n >= 46) {
        u.shield = hp * (elite ? 0.64 : 0.36)
        if (elite || u.id % 4 === 0) u.resist = this.strongest()
      } else if (n >= 26) {
        if (elite || u.id % 3 === 0) u.shield = hp * (elite ? 0.34 : 0.18)
      } else if (n >= 11 && elite) u.shield = hp * (kind === 7 ? 0.42 : 0.24)
    }
    if (kind === 12 && !this.extension) {
      this.extension = 150
      this.duration += 150
    }
    if (kind === 23) r.penalty = true
    if (kind === 26 && !this.active(26)) {
      this.debuff(26, 150)
      this.hurt(5, u)
    }
    if (kind === 27 && r.relics.length && r.blocked < 0) {
      r.blocked = pick(r, r.relics)
      this.muteUntil = this.ticks + 300
    }
    if (kind === 33) u.resist = this.strongest()
    if (kind === 35) {
      u.speed = 0
      this.crystals++
    }
    return u
  }
  private wave() {
    const r = this.r
    // A heavily armoured lead elite applies pressure at the end of each research cycle.
    const lead = this.sent === 0 && r.round >= 8 && this.pressure >= 1.2 && !reviewsAt(r.round).length
    const elite = (random(r) < (r.elite ? 0.41 : 0.073) + 0.045 * r.difficulty && r.round > 1) || lead
    const type =
      elite && r.rules.includes(5) && r.round > 20 && random(r) < 0.2
        ? 8
        : pick(r, elite ? this.elite : this.normal)
    this.spawn(
      type,
      Math.min(300, 268 + random(r) * 34),
      random(r) * Math.PI * 2,
      lead ? (r.round < 10 ? 11 : r.round < 20 ? 6.5 : 3.2) : 1,
    )
    this.sent++
    if (this.crystals < 3 && random(r) < 0.013) this.spawn(35, baseRange + 10 + random(r) * 37)
  }
  private submit(id: number) {
    const u = this.spawn(50 + id, id === 7 ? 195 : 262, -1.52 + (id - 10) * 0.72 + (id < 9 ? 1.4 : 0))
    const power = [38, 118, 300, 125, 395, 245, 610, 245, 335, 840, 605, 1120, 1260][id]
    u.max = u.hp = this.strength * power * (this.r.round === 57 ? 3.3 : this.r.round >= 58 ? 1.15 : 1)
    u.speed = this.speed * [30, 112, 50, 39, 50, 47, 50, 181, 46, 32, 98, 58, 41][id]
    u.shield = u.hp * 0.26
    u.pulse = id === 0 ? 24 : id === 11 ? 30 : id === 6 ? 65 : 120
    if (id === 5) this.jammed = this.r.weapons.find((w) => dry.includes(w.id))?.id ?? -1
    if (id === 10) this.narrows = this.ticks + 150
    if (id === 9) this.summon(u, 15, 36, 0.24)
  }
  private summon(u: Unit, n: number, kind = 34, scale = 0.55) {
    for (let i = 0; i < n; i++)
      this.spawn(
        kind,
        Math.max(55, u.dist - 12 + random(this.r) * 30),
        Math.atan2(u.dy, u.dx) + (i - (n - 1) / 2) * 0.18,
        scale,
      )
  }
  private hurt(n: number, u: Unit, pierce = 0) {
    const r = this.r,
      k = u.kind
    if (has(r, 6) && (k === 10 || k === 26) && !this.ice) {
      this.ice = true
      return
    }
    if (has(r, 2) && random(r) < 0.08) return
    if (k === 8 || k === 43 || k === 61) pierce += 0.4 + r.review / 100
    if (k === 24 || k === 60) pierce = 0.6
    n *= Math.max(0.25, 1 - Math.min(0.72, this.armor) * (1 - Math.min(1, pierce))) * (has(r, 2) ? 0.9 : 1)
    if ((k === 5 || k === 22 || k === 26) && r.rules.includes(4)) n *= 1.25
    if ((k === 44 || k === 20) && has(r, 4)) n *= 0.75
    r.hp -= n
    if (this.hit === 0 && n >= 2) {
      this.hit = 6
      this.fx('hurt', 0, -37, Math.ceil(n))
    }
    if (r.hp <= 0) {
      if (has(r, 9) && !r.revived) {
        r.revived = true
        r.hp = maxHP(r) * 0.4
        this.fx('note', 0, -65, 0, '테뉴어 · 부활')
      } else {
        this.lost = true
        r.hp = 0
      }
    }
  }
  private accept(id: number) {
    const r = this.r,
      j = journals[id]
    if (id === 7) {
      this.fx('stamp', 0, 0, id, 'ACCEPTED!   Nature 편집 심사 통과   (IF +0.0)')
      this.journalGold += income(r, 40)
      this.journalXP += xp(r, 36)
      return
    }
    r.papers++
    r.if10 += j.score10
    r.accepted.push(id)
    this.journalGold += income(r, 20 + Math.round(j.score10 / 20))
    this.journalXP += xp(r, (18 + r.round * 0.7) * (id === 4 ? 2 : 1))
    this.fx('stamp', 0, 0, id, 'ACCEPTED!   ' + j.name + '   (IF +' + (j.score10 / 10).toFixed(1) + ')')
  }
  private kill(u: Unit) {
    u.dead = true
    const k = u.kind,
      r = this.r
    this.fx('burst', u.x, u.y, k)
    if (k === 58 && !u.child) {
      this.transfer = 2
      for (const sign of [-1, 1]) {
        const child = this.spawn(58, Math.max(u.dist, 100), Math.atan2(u.dy, u.dx) + sign * 0.4)
        child.child = true
        child.max = child.hp = u.max * 0.28
        child.shield = child.max * 0.25
      }
      return
    }
    const beforeXP = this.journalXP,
      beforeGold = this.journalGold
    if (k >= 50 && (k !== 58 || --this.transfer === 0)) this.accept(k - 50)
    let awardedXP = this.journalXP - beforeXP,
      awardedGold = this.journalGold - beforeGold
    if (k === 55) this.jammed = -1
    if (k === 3 || k === 30) this.summon(u, k === 3 ? 2 : 3)
    if (k === 14 && random(r) < 0.35) this.spawn(34, u.dist, Math.atan2(u.dy, u.dx), 0.9).speed *= 1.25
    if (k === 0) {
      this.debuff(0, 65)
      this.drain(1)
    }
    if (k === 13) awardedGold += income(r, Math.floor(u.paid / 2))
    if (k === 35) {
      this.crystals--
      awardedGold += income(r, 60)
      awardedXP += xp(r, 22)
      this.fx('note', u.x, u.y, 0, r.round === 60 ? '경험치 보너스' : '긴급 연구비!')
    }
    if (k < 34) {
      const cut = has(r, 8) && u.elite ? 1 : (this.active(9) ? 0.5 : 1) * (this.active(20) ? 0.5 : 1)
      awardedGold += income(r, (u.elite ? (r.difficulty === 2 ? 6 : 3) : 1) * cut + (u.last === 13 ? 1 : 0))
      awardedXP += xp(r, ((22 + r.round * 1.9) / this.count) * (u.elite ? 1.45 : 1) * cut)
      if (r.rules.includes(3) && random(r) < 0.08) awardedXP += xp(r, 3)
    }
    if (k >= 40 && k < 48) {
      this.won = true
      awardedXP += xp(r, 35 + r.round)
    }
    if (awardedXP || awardedGold) this.fx('drop', u.x, u.y, awardedXP, String(awardedGold))
    r.kills++
    if (!this.lost) r.hp = Math.min(maxHP(r), r.hp + r.perks[2] * 0.14)
  }
  private damageUnit(u: Unit, gun: number, power: number) {
    if (u.dead || this.lost || (u.kind === 35 && u.dist > this.range)) return
    if (u.guard > u.age) {
      this.fx('blocked', u.x, u.y, 0, String(gun))
      return
    }
    const k = u.kind,
      r = this.r
    if (k === 11 && random(r) < 0.12) {
      if (!u.flag++) {
        this.summon(u, 1)
      }
      this.fx('blocked', u.x, u.y, 0, String(gun))
      return
    }
    const frozen = u.chill > u.age
    const crit =
      (gun === 10 && frozen) ||
      random(r) < this.crit + (has(r, 1) && [2, 4, 8, 10, 13, 15].includes(gun) ? 0.12 : 0)
    if (k === 22 && crit && !u.flag++) {
      this.fx('blocked', u.x, u.y, 0, String(gun))
      return
    }
    if (crit) power *= 2
    if (u.weak > u.age) power *= 1.18
    if (gun === 12 && frozen) power *= 2
    if (k < 35 && !(gun === 10 && frozen)) {
      const armor = r.round >= 46 ? 0.21 : r.round >= 26 ? 0.12 : 0
      power *= 1 - (u.elite ? armor + 0.05 : armor)
    }
    if (u.elite) {
      if (has(r, 5)) power *= 1.25
      if (gun === 13) power *= 1.65
    }
    if (k >= 40) {
      power *= 1 + r.perks[1] * 0.1
      if (k < 50) {
        if (k >= 44 && (gun < 12 || gun > 14)) power *= [0.8, 0.55, 0.32, 0.17][k - 44]
        if (has(r, 13)) power *= 1.25
        if (k === 45 && gun % 3 === Math.floor(u.age / 100) % 3) power *= 0.62
        // Keep one opening attack visible even when a build overperforms.
        if (u.age < minLife[k - 39] * 30)
          power = Math.min(power, u.hp - u.max * (1 - u.age / (30 * minLife[k - 39])))
      }
    }
    if (
      (u.resist === gun || (this.reduced === gun && this.reduceTime > this.ticks) || (k === 6 && u.flag)) &&
      !(gun === 10 && frozen)
    )
      power *= 0.5
    if (k === 25) {
      let link = 0
      grid.near(u.x, u.y, 128, (v) => {
        if (link < 2 && v.kind !== 25 && v.kind < 34) {
          link++
          this.damageUnit(v, gun, power * 0.22)
        }
      })
      power *= 1 - link * 0.22
    }
    if (k === 21 && u.age - u.paid >= 18) {
      u.paid = u.age
      this.hurt(0.65, u)
    }
    if (k === 62 && random(r) < 0.09) this.barrage(u, 2.5, '재분석 요청')
    if (u.shield > 0) {
      const tagged = k >= 50 && journals[k - 50].tags.includes('journal')
      const mult = tagged
        ? (1 + r.stats[1] * 0.25) * (has(r, 5) ? 1.6 : 1) * (has(r, 8) ? 1.5 : 1) * (gun === 10 ? 3 : 1)
        : 1
      const absorb = Math.min(power, u.shield / mult)
      u.shield = Math.max(0, u.shield - absorb * mult)
      power -= absorb
      if (u.shield < 1e-7) {
        u.shield = 0
        this.fx('break', u.x, u.y)
      }
    }
    if (gun === 14 && u.hp - power <= u.max * 0.15 && u.kind < 40) power = u.hp
    // Each supplementary question must be answered, even after a large critical hit.
    if (k === 53 && u.flag < 2) power = Math.min(power, u.hp - u.max * (u.flag ? 0.33 : 0.66))
    power = Math.max(0, Math.min(power, u.hp))
    this.damage += power
    this.damageBy[gun] += power
    u.hp -= power
    u.flash = 3
    u.last = gun
    this.fx(
      !power ? 'blocked' : gun === 14 && !u.hp ? 'execute' : crit ? 'crit' : 'dmg',
      u.x,
      u.y,
      Math.ceil(power),
      String(gun),
    )
    if (u.hp <= 0) {
      this.kill(u)
      return
    }
    if (k === 2 && !u.flag++) {
      u.guard = u.age + 24
      grid.near(u.x, u.y, 90, (v) => {
        v.chill = v.age + 48
        v.slow = 0.45
      })
    }
    if (k === 6 && u.hp <= u.max * 0.5 && !u.flag) {
      u.dist += 75
      u.flag = 1
    }
    if (k === 53 && u.flag < 2 && u.hp <= u.max * (u.flag ? 0.33 : 0.66) + 1e-7) {
      u.flag++
      u.shield += u.max * 0.14
      this.barrage(u, 6, '추가 질문')
    }
    if (k === 27 || k === 35) return
    if (gun === 1 || gun === 6 || gun === 10 || gun === 12) {
      const slow =
        gun === 1
          ? 0.4 + ((r.weapons.find((w) => w.id === 1)?.level ?? 1) - 1) * 0.0625
          : gun === 6
            ? 0.97
            : 0.45
      u.slow = Math.min(0.97, slow * this.slowAmp) * (k === 62 ? 0.2 : k >= 40 ? 0.56 : 1)
      u.chill = u.age + (gun === 6 ? 24 : 45)
    }
    // Pushing a frozen enemy out of firing range can leave it regenerating indefinitely.
    if (gun === 0 && k < 40 && u.dist < this.range) u.dist = Math.min(this.range, u.dist + 17)
    if (gun === 5) u.weak = u.age + 40
    if ((gun === 9 || gun === 11) && u.burn < u.age + 10) {
      u.burn = u.age + 54
    }
  }
  private barrage(u: Unit, n: number, label: string) {
    this.fx('shot', u.x, u.y, n, label)
    if (n) this.hurt(n, u)
  }
  private pattern(u: Unit) {
    const r = this.r,
      k = u.kind,
      t = u.age
    if (k === 35) return
    if (k >= 40 && k < 48) {
      if (t >= u.pulse) {
        u.pulse = t + (k === 41 ? 215 : 105)
        let msg = '',
          hit = (7 + r.round * 0.46) * this.difficulty
        switch (k) {
          case 40:
            msg = '압박 질문'
            hit = maxHP(r) * 0.08
            u.dist = 44
            break
          case 41: {
            msg = '심사위원 3인'
            const a = [...r.weapons]
            for (let i = 0; i < 2 && a.length; i++)
              this.seal(a.splice(Math.floor(random(r) * a.length), 1)[0].id, 120)
            break
          }
          case 42:
            msg = '졸업 유예'
            u.guard = t + 29
            if (u.burn <= t) u.hp = Math.min(u.max, u.hp + u.max * 0.026)
            break
          case 43:
            msg = '추가 실험'
            this.summon(u, 2, 8, 0.35)
            break
          case 44:
            msg = '영수증 누락'
            this.drain(32)
            this.seal(this.strongest(), 60)
            break
          case 45:
            msg = '평판 하락'
            this.zone = this.ticks + 72
            break
          case 46:
            msg = '정설 타파'
            u.resist = this.mainWeapon()
            break
          case 47:
            msg = '재현성 검증'
            if (r.weapons.length) this.seal(pick(r, r.weapons).id, 66)
            this.summon(u, 3, 31, 1.2)
            hit *= 1.5
            break
        }
        if (k === 47) hit += maxHP(r) * (0.55 + r.difficulty * 0.025)
        else if (k >= 44) hit += maxHP(r) * [0.27, 0.31, 0.33][k - 44] * this.difficulty
        this.barrage(u, hit * (t > 1800 ? 1 + (t - 1800) / 300 : 1), msg)
      }
      return
    }
    if (k >= 50) {
      if (k === 51 && t === 150) this.barrage(u, 20, '마감 초과')
      if (k === 54 && t % 30 === 0) this.drain(5)
      if (t >= u.pulse) {
        u.pulse += 120
        if (k === 50) {
          this.debuff(36, 75)
          this.barrage(u, 1, '서식 오류')
        }
        if (k === 52 || k === 61) u.shield = Math.min(u.max * 0.35, u.shield + u.max * 0.13)
        if (k === 56) this.summon(u, 2)
        if (k === 61) this.seal(this.strongest(), 90)
      }
      return
    }
    if (k < 35 && u.elite && r.round >= 26 && this.sent < this.count && t % 90 === 0 && u.burn <= t)
      u.shield = Math.min(u.max * 0.64, u.shield + u.max * 0.08)
    switch (k) {
      case 4:
        if (u.dist < 130) this.debuff(4)
        if (t % 60 === 0)
          grid.near(u.x, u.y, 90, (v) => {
            if (v.burn <= v.age && v.kind < 40) v.hp = Math.min(v.max, v.hp + v.max * 0.09)
          })
        break
      case 7:
        if (t % 60 === 0) this.debuff(7)
        break
      case 8:
        if (t % 120 === 0 && !this.active(8)) {
          u.shield = Math.max(u.shield, u.max * 0.15)
          this.seal(this.strongest(), 90)
          this.debuff(8, 180)
        }
        break
      case 10:
        if (u.dist < 145) this.debuff(10)
        break
      case 12:
        this.debuff(12)
        break
      case 13:
        if (t % 60 === 0) u.paid += this.drain(4)
        break
      case 15:
        if (t % 85 === 0) {
          this.barrage(u, 2, '지원 결과')
          this.debuff(15, 60)
        }
        break
      case 16:
        if (this.ticks >= this.duration / 2 && !u.flag) {
          u.flag = 1
          u.hidden = t + 90
        }
        break
      case 17:
        if (t === 25 || t === 54) {
          u.dist = Math.max(38, u.dist - 43)
          u.hidden = t + 10
        }
        break
      case 18:
        if (u.dist < 140) this.debuff(18)
        break
      case 19:
        if (t % 45 === 0) {
          const n = this.drain(2)
          u.max += n
          u.hp += n
        }
        break
      case 20:
        this.debuff(20)
        if (t % 90 === 0) {
          this.reduced = this.strongest()
          this.reduceTime = this.ticks + 90
        }
        break
      case 22:
        this.debuff(22)
        break
      case 24:
        this.reduced = this.mainWeapon()
        this.reduceTime = this.ticks + 5
        break
      case 25:
        if (t % 30 === 0) this.drain(3)
        break
      case 29:
        if (u.dist < 185) this.debuff(29)
        break
      case 32:
        if (t === 30) this.debuff(32, 75)
        break
    }
  }
  private move(u: Unit) {
    const k = u.kind,
      r = this.r
    u.age++
    if (u.flash) u.flash--
    this.pattern(u)
    const speed =
      u.speed * (u.chill > u.age ? 1 - u.slow : 1) * ((k === 10 || k === 26) && has(r, 6) ? 0.6 : 1)
    const stop = k >= 40 && k < 48 ? 102 : 35
    u.dist = Math.max(stop, u.dist - speed / 30)
    if (k !== 35) this.min_enemy_dist_ratio = Math.min(this.min_enemy_dist_ratio, u.dist / 280)
    u.x = u.dist * u.dx
    u.y = u.dist * u.dy
    if (u.dist <= 35 && u.age >= u.contact) {
      u.contact = u.age + 36
      this.hurt(
        (k === 57 ? 21 : 4 + r.round * 0.13) * (u.elite ? 1.45 : 1) * (k === 10 ? 1.35 : 1) * this.difficulty,
        u,
      )
      if (k === 1) this.cd[15] = 20
      if (k === 9) this.debuff(9, 60)
      if (k === 17) this.drain(16)
      if (k === 21) this.debuff(21, 90)
    }
    if (u.burn > u.age && u.age % 14 === 0) {
      const until = u.burn
      this.damageUnit(u, u.last === 9 ? 9 : 11, 6 * this.atk)
      u.burn = until
    }
  }
  private target(gun: number) {
    let best: Unit | undefined,
      score = Infinity
    for (const u of this.units) {
      if (u.dead || u.dist > this.range || u.guard > u.age || (u.hidden > u.age && !has(this.r, 7))) continue
      const s =
        u.dist -
        (gun === 8 || gun === 13 ? (u.kind >= 40 ? 400 : u.elite ? 55 : 0) : gun === 2 && u.elite ? 62 : 0) -
        (u.kind === 35 ? 50 : 0)
      if (s < score) {
        score = s
        best = u
      }
    }
    return best
  }
  private chain(u: Unit, id: number, power: number, count: number) {
    const seen = new Set<Unit>()
    for (let i = 0; i < count; i++) {
      seen.add(u)
      this.damageUnit(u, id, power)
      let nearest: Unit | undefined,
        d = Infinity
      grid.near(u.x, u.y, 120 * this.area, (v) => {
        if (seen.has(v)) return
        const s = (v.x - u.x) ** 2 + (v.y - u.y) ** 2
        if (s < d) {
          nearest = v
          d = s
        }
      })
      if (!nearest) break
      this.fx('beam', nearest.x, nearest.y, id, '', u.x, u.y)
      u = nearest
    }
  }
  private fire(id: number, level: number) {
    if (this.cd[id] > 0 || this.seals[id] > this.ticks) return
    const u = this.target(id)
    if (!u) {
      this.cd[id] = 3
      return
    }
    const r = this.r
    this.facing = u.x > 0 ? 1 : -1
    this.attack = 6
    this.cd[id] =
      (gunDelay[id] / this.rate) *
      (id === this.jammed ? 1.35 : 1) *
      (dry.includes(id) && this.active(22) ? 1.333 : 1)
    const power =
      weaponDamage(id, level) *
      this.atk *
      (wet.includes(id) && r.rules.includes(3) ? 1.2 : 1) *
      (id === 15 && r.rules.includes(5) ? 0.9 : 1)
    if (id === 2 || id === 7) {
      let target = u
      for (let i = 0; i < 2 + (level >= 3 ? 1 : 0) + (level >= 5 ? 1 : 0); i++) {
        const m = missilePool.get()
        if (i && target.hp <= power * i)
          target =
            this.units.find(
              (v) =>
                v !== target &&
                v !== u &&
                !v.dead &&
                v.guard <= v.age &&
                v.dist <= this.range &&
                (v.hidden <= v.age || has(r, 7)),
            ) ?? u
        m.target = target
        m.uid = target.id
        m.power = power
        m.x = 0
        m.y = 10 - i * 20
        m.gun = id
        this.missiles.push(m)
      }
    } else if (id === 3) {
      this.fx('beam', u.x, u.y, id)
      this.chain(u, id, power, 4 + level)
    } else if ([0, 1, 5, 6, 9, 11, 12, 14].includes(id)) {
      const radius =
        id === 14 || id === 12
          ? 390
          : id === 5
            ? 114 * this.area
            : Math.min(330, this.range * (1 + (this.area - 1) * 0.45))
      this.fx('wave', radius, 0, id)
      for (let i = this.units.length - 1; i >= 0; i--) {
        const v = this.units[i]
        if (v.dist <= radius) this.damageUnit(v, id, power)
      }
      if (id === 12) this.chain(u, id, power * 0.35, 6)
    } else if ([4, 8, 10, 13].includes(id)) {
      for (let i = 0; i < (id === 8 ? 3 : 1); i++) {
        const a = Math.atan2(u.y, u.x) + (i === 0 ? 0 : i === 1 ? 0.17 : -0.17),
          dx = Math.cos(a),
          dy = Math.sin(a)
        this.fx('beam', dx * 385, dy * 385, id)
        for (let j = this.units.length - 1; j >= 0; j--) {
          const v = this.units[j]
          if (v.x * dx + v.y * dy > 0 && Math.abs(v.x * dy - v.y * dx) < (id === 4 ? 17 : 27) * this.area)
            this.damageUnit(v, id, power)
        }
      }
      if (id === 13 && level >= 3) {
        // Licence extra copies against other targets without multiplying damage against one boss.
        let copies = level >= 5 ? 2 : 1
        for (let i = this.units.length - 1; i >= 0 && copies; i--) {
          const v = this.units[i]
          if (v === u || v.dead || v.dist > this.range || (v.hidden > v.age && !has(r, 7))) continue
          this.fx('beam', v.x, v.y, id)
          this.damageUnit(v, id, power * 0.7)
          copies--
        }
      }
    } else {
      this.fx('beam', u.x, u.y, id)
      this.damageUnit(u, id, power)
    }
  }
  step() {
    if (this.won || this.lost) return
    const r = this.r
    this.ticks++
    r.elapsed += 1 / 30
    if (this.hit) this.hit--
    if (this.attack) this.attack--
    if (this.ticks % 30 === 0) {
      this.dps = Math.round(this.damage)
      this.damage = 0
      r.maxDPS = Math.max(r.maxDPS, this.dps)
    }
    if (this.ticks >= this.muteUntil) r.blocked = -1
    if (this.ticks % 3 === 1) this.compute()
    if (this.sent < this.count && this.ticks * this.count >= this.duration * this.sent) this.wave()
    r.hp = Math.min(maxHP(r), r.hp + this.regen / 30)
    grid.clear()
    for (const u of this.units) if (!u.dead) grid.add(u)
    for (let i = this.units.length - 1; i >= 0 && !this.lost && !this.won; i--) {
      if (!this.units[i].dead) this.move(this.units[i])
    }
    for (let i = 0; i < 17; i++) this.cd[i]--
    if (!this.lost) {
      this.fire(15, 1 + Math.floor(r.round / 12))
      if (has(r, 11)) this.fire(16, 3)
      for (const w of r.weapons) this.fire(w.id, w.level)
    }
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i],
        u = m.target,
        dx = u.x - m.x,
        dy = u.y - m.y,
        d = Math.sqrt(dx * dx + dy * dy)
      if (u.dead || u.id !== m.uid || d <= 21) {
        if (!u.dead && u.id === m.uid) {
          if (m.gun === 7) this.chain(u, 7, m.power, 4)
          else this.damageUnit(u, m.gun, m.power)
        }
        this.missiles.splice(i, 1)
        missilePool.put(m)
      } else {
        m.x += (dx * 21) / d
        m.y += (dy * 21) / d
      }
    }
    let alive = 0
    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i]
      if (u.dead) {
        this.units.splice(i, 1)
        if (u !== this.boss) minionPool.put(u)
      } else if (u.kind !== 35) alive++
    }
    if (!this.boss && !alive && this.sent === this.count) this.won = true
    if (this.ticks >= 3600 && !this.won) {
      this.lost = true
      r.hp = 0
    }
    if (this.lost) this.won = false
    if (this.won || this.lost) {
      r.blocked = -1
      this.jammed = -1
    }
  }
}
