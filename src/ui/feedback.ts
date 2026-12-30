import { weapons } from '../data/catalog'
import { weaponDamage, type Battle } from '../engine/battle'
import { cap, discount, luck, maxHP, weapon, xpGoal, type Offer, type Run } from '../engine/run'
import './feedback.css'

const number = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 })
const fmt = (n: number) => number.format(n)
const delta = (label: string, before: number, after: number, unit = '') =>
  label + ' ' + fmt(before) + unit + ' → ' + fmt(after) + unit

/** Card copy shows base values before critical hits, temporary enemy effects or resistances. */
export function changeText(r: Run, { kind, id }: Offer): string {
  if (kind === 'weapon') {
    const level = weapon(r, id)?.level ?? 0
    if (level >= cap(id)) return '최대 레벨'
    const next = level + 1
    const before = level ? weaponDamage(id, level) : 0
    const after = weaponDamage(id, next)
    const first =
      delta('피해량', before, after) + (level ? ' (+' + Math.round(100 * (after / before - 1)) + '%)' : '')
    const step = next === 3 || next === 5 || (id >= 12 && (next === 6 || next === 10))
    let second = ''
    if ((id === 2 || id === 7) && (level === 0 || step)) {
      second = level === 0 ? '투사체 2발' : next === 3 ? '투사체 2발 → 3발' : '투사체 3발 → 4발'
    } else if (id === 13 && (next === 3 || next === 5)) {
      second = next === 3 ? '추가 표적 0 → 1' : '추가 표적 1 → 2'
    } else if (id === 3) {
      second = level ? delta('연쇄', 4 + level, 4 + next, '회') : '연쇄 5회'
    } else if (id === 1) {
      const slow = (n: number) => 40 + (n - 1) * 6.25
      second = level ? delta('감속', slow(level), slow(next), '%') : '감속 40%'
    }
    if (step) second += second ? ' · UP ★' : '이펙트 단계 UP ★'
    return second ? first + '\n' + second : first
  }
  if (kind === 'stat') {
    const n = r.stats[id]
    if (id === 0)
      return (
        delta('공격력', 100 + 10 * n, 110 + 10 * n, '%') + '\n' + delta('공속', 100 + 5 * n, 105 + 5 * n, '%')
      )
    if (id === 1)
      return (
        delta('사거리 보너스', 16 * n, 16 * (n + 1)) +
        '\n' +
        delta('심사 실드 피해', 100 + 25 * n, 125 + 25 * n, '%')
      )
    if (id === 2) {
      const next = r.stats.slice()
      next[2]++
      return (
        delta('최대 체력', maxHP(r), maxHP({ ...r, stats: next })) +
        '\n' +
        delta('초당 회복', 0.48 + n * 0.36, 0.48 + (n + 1) * 0.36)
      )
    }
    if (id === 3) {
      const reduction = r.rules.includes(1) ? 3.6 : 4
      const next = r.stats.slice()
      next[3]++
      const sale = discount({ ...r, stats: next })
      return (
        delta('쿨타임 감소', n * reduction, (n + 1) * reduction, '%') +
        '\n' +
        (sale > discount(r)
          ? delta('상점 할인', discount(r) * 100, sale * 100, '%')
          : delta('감속 효과', 100 + 6 * n, 106 + 6 * n, '%'))
      )
    }
    return delta('행운', luck(r), luck(r) + 1) + '\n경험치 +5% · 수입 +6%'
  }
  if (kind === 'perk') {
    const n = r.perks[id]
    if (id === 0) return delta('치명타 확률', 5 + luck(r) * 2.5 + n * 5, 10 + luck(r) * 2.5 + n * 5, '%')
    if (id === 1) return delta('심사 피해', 100 + 10 * n, 110 + 10 * n, '%')
    return delta('처치당 회복', n * 0.14, (n + 1) * 0.14)
  }
  if (kind === 'life') return delta('최대 체력', maxHP(r), maxHP({ ...r, life: r.life + 1 }))
  if (id === 1)
    return delta('현재 체력', Math.ceil(r.hp), Math.ceil(Math.min(maxHP(r), r.hp + maxHP(r) * 0.4)))
  return delta('모든 피해', 100 + r.power * 12, 112 + r.power * 12, '%')
}

// One cumulative snapshot per visible simulation tick, independent of playback speed.
// Interpolate at the left edge when a high-speed frame straddles the 3s boundary.
class DamageWindow {
  private samples = [{ ticks: 0, damage: new Float64Array(17) }]
  private last = -1
  private baseline = 0
  dps = 0
  rows: { id: number; share: number }[] = []

  get improved() {
    return this.baseline > 0 && this.dps > this.baseline
  }
  get text() {
    return this.improved ? fmt(this.baseline) + ' → ' + fmt(this.dps) + ' ▲' : fmt(this.dps)
  }

  upgrade() {
    this.baseline = this.dps
  }

  read(b: Battle) {
    if (b.ticks === this.last || !b.ticks) return false
    this.last = b.ticks
    const cutoff = Math.max(0, b.ticks - 90)
    const samples = this.samples
    samples.push({ ticks: b.ticks, damage: b.damageBy.slice() })
    while (samples.length > 2 && samples[1].ticks <= cutoff) samples.shift()
    const [a, z] = samples
    const f = (cutoff - a.ticks) / (z.ticks - a.ticks)
    const amounts: { id: number; share: number }[] = []
    let sum = 0
    b.damageBy.forEach((value, id) => {
      const amount = value - (a.damage[id] + (z.damage[id] - a.damage[id]) * f)
      if (amount > 0) {
        amounts.push({ id, share: amount })
        sum += amount
      }
    })
    this.dps = Math.round(sum / Math.max(1, (b.ticks - cutoff) / 30))
    this.rows = amounts.sort((a, b) => b.share - a.share).slice(0, 3)
    for (const row of this.rows) row.share = (row.share / sum) * 100
    return true
  }
}

const coin = `<svg class="fbCoin" viewBox="0 0 14 14" aria-hidden="true" shape-rendering="crispEdges">
  <path fill="#7a3b28" d="M4 0h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H4v-1H2v-1H1v-2H0V4h1V2h1V1h2z"/>
  <path fill="#ffae35" d="M4 1h6v1h2v2h1v5h-1v2h-2v1H4v-1H2V9H1V4h1V2h2z"/>
  <path fill="#ffe66e" d="M4 1h6v1h1v1H5v1H3v4H1V4h1V2h2zM5 4h5v6H5z"/>
  <path fill="#c5721d" d="M5 3h5v1H5zM4 4h1v6H4zM6 5h2v4H6zM10 4h1v6h-1z"/>
  <path fill="#fffac4" d="M4 1h4v1H4zM2 3h2v2H2zM8 5h1v3H8z"/>
</svg>`

function setText(el: Element, value: string) {
  if (el.textContent !== value) el.textContent = value
}

export class Feedback {
  private meter = new DamageWindow()
  private displayed: number
  private target: number
  private waiting = 0
  private lastFrame = 0
  private lastMeter = -100
  private lastFlash = -1000
  private lastCoin = -1000
  private lastDrop = -1000
  private amount = 0
  private gold?: HTMLElement
  private fill?: HTMLElement
  private meterRoot?: HTMLElement
  private value?: HTMLElement
  private popup?: HTMLElement

  constructor(private b: Battle) {
    this.displayed = this.target = b.r.gold
  }

  upgrade() {
    this.meter.read(this.b)
    this.meter.upgrade()
    this.lastMeter = -100
  }

  absorb(kind: 'xp' | 'gold', value: number) {
    if (!(value > 0)) return
    const now = performance.now()
    if (kind === 'xp') {
      if (this.fill?.isConnected && now - this.lastFlash > 120) {
        this.lastFlash = now
        this.fill.parentElement?.animate(
          [
            { filter: 'brightness(2.3)', boxShadow: '0 0 12px #65eafe' },
            { filter: 'brightness(1)', boxShadow: '0 0 0 transparent' },
          ],
          330,
        )
      }
      return
    }
    this.target = Math.min(this.b.r.gold, this.target + value)
    this.waiting = 0
    if (!this.gold?.isConnected) this.mountGold()
    if (!this.value || !this.popup) return
    this.amount = now - this.lastDrop < 250 ? this.amount + value : value
    this.lastDrop = now
    setText(this.popup, '+' + fmt(this.amount) + 'G')
    if (now - this.lastCoin < 140) return
    this.lastCoin = now
    this.value.getAnimations().forEach((a) => a.cancel())
    this.popup.getAnimations().forEach((a) => a.cancel())
    this.value.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }],
      245,
    )
    this.popup.animate(
      [
        { opacity: 1, transform: 'translateY(0)' },
        { opacity: 1, transform: 'translateY(6px)', offset: 0.55 },
        { opacity: 0, transform: 'translateY(15px)' },
      ],
      680,
    )
  }

  private mountGold() {
    const el = document.getElementById('gold')
    if (!el) return
    el.innerHTML =
      '<span class="fbFunds">' + coin + '<span class="fbValue"></span><span class="fbPopup"></span></span>'
    this.gold = el
    this.value = el.querySelector<HTMLElement>('.fbValue')!
    this.popup = el.querySelector<HTMLElement>('.fbPopup')!
  }

  private renderGold(now: number) {
    if (!this.gold?.isConnected || !this.value?.isConnected) this.mountGold()
    const gold = this.b.r.gold
    // Purchases are reflected immediately. A missing drop animation must never leave stale money.
    if (gold < this.target || (this.waiting && now - this.waiting > 700)) {
      this.target = gold
      this.waiting = 0
    }
    if (gold > this.target && !this.waiting) this.waiting = now
    const dt = Math.max(0, now - this.lastFrame)
    this.lastFrame = now
    this.displayed += (this.target - this.displayed) * (1 - Math.exp(-dt / 80))
    if (Math.abs(this.target - this.displayed) < 0.5) this.displayed = this.target
    if (this.value?.isConnected) setText(this.value, fmt(Math.round(this.displayed)) + ' G')
  }

  private renderXp() {
    const r = this.b.r
    const track = document.getElementById('xpTrack')
    const label = document.getElementById('xpText')
    const goal = xpGoal(r)
    const fraction = Math.min(1, Math.max(0, r.xp / goal))
    if (label) setText(label, 'Lv.' + r.level + ' (' + Math.floor(100 * fraction) + '%)')
    if (!track) return
    if (!this.fill?.isConnected) {
      this.fill = document.createElement('span')
      this.fill.className = 'fbExperience'
      track.replaceChildren(this.fill)
    }
    const width = Math.round(fraction * 10000) / 100 + '%'
    if (this.fill.style.width !== width) {
      this.fill.style.width = width
      track.title = fmt(r.xp) + ' / ' + goal + ' XP'
    }
  }

  private renderDamage() {
    this.meter.read(this.b)
    if (!this.meterRoot?.isConnected) {
      const root = document.getElementById('dps')
      if (!root) return
      root.innerHTML = `<div class="fbMeter">
        <div class="fbHead">DPS <span>3초 평균</span><b></b></div>
        ${'<div class="fbRow"><span></span><i><i></i></i><b></b></div>'.repeat(3)}
      </div>`
      this.meterRoot = root.firstElementChild as HTMLElement
      this.lastMeter = -100
    }
    if (this.b.ticks - this.lastMeter < 3 && !this.b.won && !this.b.lost) return
    this.lastMeter = this.b.ticks
    const total = this.meterRoot.querySelector('b')!
    setText(total, this.meter.text)
    total.classList.toggle('fbGain', this.meter.improved)
    this.meterRoot.querySelectorAll<HTMLElement>('.fbRow').forEach((row, index) => {
      const item = this.meter.rows[index]
      row.hidden = !item
      if (!item) return
      const { id, share } = item
      const label = weapons[id]?.[0] ?? (id === 15 ? '기본 공격' : '수제자')
      setText(row.firstElementChild!, label)
      row.title = label + ' ' + fmt(share) + '%'
      setText(row.lastElementChild!, Math.round(share) + '%')
      const bar = row.querySelector<HTMLElement>('i i')!
      bar.style.backgroundColor = weapons[id]?.[2] ?? (id === 15 ? '#aabbd7' : '#75efdf')
      bar.style.width = Math.max(0.5, share) + '%'
    })
  }

  frame() {
    this.renderXp()
    this.renderGold(performance.now())
    this.renderDamage()
  }
}
