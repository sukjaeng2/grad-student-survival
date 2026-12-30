import { type Battle } from '../engine/battle'
import { type Unit, type Visual, Pool } from '../engine/field'
import { has } from '../engine/run'
import { job, journals, weapons } from '../data/catalog'
import { combatStudent, combatProf } from '../data/contentDb'
import { audio } from '../audio/synth'
import { character, surface, type Ctx } from './pixelSprites'
import { background, enemySprite } from './lab'
const pink = '#f589af',
  aqua = '#61f2ff',
  yellow = '#ffdf70',
  paper = '#fff9e9',
  red = '#ff6173'
const flashes = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>()
function white(sprite: HTMLCanvasElement) {
  let mask = flashes.get(sprite)
  if (!mask) {
    const g = surface(sprite.width, sprite.height)
    g.drawImage(sprite, 0, 0)
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = 'white'
    g.fillRect(0, 0, sprite.width, sprite.height)
    mask = g.canvas
    flashes.set(sprite, mask)
  }
  return mask
}
type Hit = { id: number; hp: number; lag: number; hold: number; blink: number; shield: number }
class Fx {
  x = 0
  y = 0
  sx = 0
  sy = 0
  age = 0
  life = 0
  type = ''
  id = 0
  label = ''
  lv = 1
  amount = 1
}
const fxPool = new Pool(() => new Fx())
const colors = [
  '#72d7ff',
  '#8a9cff',
  '#ff906a',
  '#fbd558',
  '#6ffac5',
  '#ed8beb',
  '#7beaff',
  '#fc74cd',
  '#5fffae',
  '#ff7654',
  '#ba95ff',
  '#559aff',
  '#ffdc53',
  '#ffd572',
  '#ff708a',
]
export class Arena {
  private hp = new WeakMap<Unit, Hit>()
  private effects: Fx[] = []
  orbs: Fx[] = []
  private time = 0
  private shake = 0
  freeze = 0
  private range = 0
  private lastBreak = -1
  private levels = Array(17).fill(1)
  showRange = true
  reduced = false
  numbers = true
  constructor(
    public b: Battle,
    public absorb: (kind: 'xp' | 'gold', n: number) => void,
    public stamp: (s: string) => void,
  ) {
    b.fx = this.fx
    this.range = b.range
    this.shake = b.boss ? 9 : 0
  }
  private add(type: string, x: number, y: number, id: number, life: number, label = '', sx = 0, sy = 0) {
    const f = fxPool.get()
    f.type = type
    f.x = x
    f.y = y
    f.age = 0
    f.sx = sx
    f.sy = sy
    f.id = id
    f.life = life
    f.label = label
    f.amount = 1
    f.lv = this.levels[id] ?? 1
    return f
  }
  private drop(x: number, y: number, kind: string, n: number) {
    if (!n) return
    if (this.orbs.length >= 80) {
      const f =
        this.orbs.find((o) => o.type === kind && o.amount < 20) ?? this.orbs.find((o) => o.type === kind)
      if (f) {
        f.id += n
        f.amount++
        return
      }
      const old = this.orbs.shift()!
      this.absorb(old.type === 'xp' ? 'xp' : 'gold', old.id)
      fxPool.put(old)
    }
    this.orbs.push(
      this.add(
        kind,
        x,
        y,
        n,
        0.64,
        '',
        (kind === 'xp' ? -1 : 1) * (10 + Math.random() * 22),
        Math.random() * 18,
      ),
    )
  }
  fx: Visual = (type, x, y, n = 0, label = '', sx = 0, sy = 0) => {
    if (type === 'drop') {
      this.drop(x, y, 'xp', n)
      this.drop(x, y, 'gold', Number(label))
      return
    }
    if (type === 'stamp') {
      audio.sound('stamp')
      this.stamp(label)
      return
    }
    if (type === 'hurt') {
      this.shake = 6
      this.freeze = 0.032
    }
    if (type === 'break') {
      audio.sound('break')
      this.freeze = 0.022
      this.shake = 2
      if (this.time - this.lastBreak > 0.32) {
        this.lastBreak = this.time
        label = 'SHIELD BREAK!'
      }
    }
    if (type === 'crit' || type === 'execute') this.freeze = 0.018
    if (type === 'wave' || type === 'beam' || type === 'hurt') audio.sound(type)
    if (this.effects.length >= (this.reduced ? 80 : 220)) return
    const damage = ['crit', 'dmg', 'execute', 'blocked'].includes(type)
    if (damage) {
      const id = Number(label)
      if ((this.levels[id] >= 3 || (id >= 6 && id < 15)) && this.effects.length < 90)
        this.effects.push(this.add('spark', x, y, id, 0.24))
      if (!this.numbers || (this.effects.length > 95 && type !== 'execute')) return
      const heavy = (id >= 12 && id < 15) || type === 'execute'
      const size = heavy ? 23 : type === 'crit' ? 20 : 14
      let dy = 0
      for (const f of this.effects)
        if (f.type === 'number' && Math.abs(x - f.x) < 36 && Math.abs(y - dy - f.y) < 16 && f.age < 0.2)
          dy += 16
      const major = this.b.units.some((u) => u.kind >= 40 && Math.abs(u.x - x) < 4 && Math.abs(u.y - y) < 4)
      const origin = x + (major ? (x < 0 ? -78 : 78) : 0)
      if (
        this.effects.some(
          (o) =>
            o.type === 'number' &&
            o.age < 0.16 &&
            Math.abs(o.x - origin) < 36 &&
            Math.abs(o.y - (y - 32)) < 28 &&
            o.id >= size,
        )
      )
        return
      this.effects.push(
        this.add(
          'number',
          origin,
          y - (major ? 8 : 35) - Math.min(dy, 48),
          size,
          0.56,
          type === 'execute' ? '처형' : String(n) + (type === 'crit' ? '!' : ''),
          type === 'blocked' ? 0 : heavy ? 3 : type === 'crit' ? 2 : 1,
        ),
      )
      return
    }
    this.effects.push(
      this.add(
        type,
        x,
        y,
        n,
        type === 'note'
          ? 1.25
          : type === 'shot'
            ? 0.78
            : type === 'break'
              ? 0.5
              : type === 'beam'
                ? 0.17
                : type === 'wave'
                  ? 0.43
                  : 0.38,
        label,
        sx,
        sy,
      ),
    )
  }
  private text(g: Ctx, text: string, x: number, y: number, size: number, c: string, box = false) {
    g.font = 'bold ' + size + 'px Gal, monospace'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const w = box ? g.measureText(text).width + 16 : 0
    x = Math.round(Math.max(-472 + w / 2, Math.min(472 - w / 2, x)))
    y = Math.round(Math.max(-285, Math.min(286, y)))
    if (box) {
      g.fillStyle = '#101123ef'
      g.fillRect(x - w / 2, y - size * 0.5 - 5, w, size + 10)
      g.fillStyle = c
      g.fillRect(x - w / 2, y - size * 0.5 - 5, 3, size + 10)
    } else {
      g.lineWidth = size > 20 ? 5 : 3
      g.strokeStyle = '#170f29'
      g.strokeText(text, x, y)
    }
    g.fillStyle = c
    g.fillText(text, x, y)
  }
  private ring(g: Ctx, x: number, y: number, r: number, c: string, w: number) {
    g.lineWidth = w
    g.strokeStyle = c
    g.beginPath()
    g.arc(x, y, Math.max(0, r), 0, Math.PI * 2)
    g.stroke()
  }
  private drawUnit(g: Ctx, u: Unit, dt: number, frame: number, dense: boolean) {
    const k = u.kind,
      j = k >= 50
    let state = this.hp.get(u)
    if (!state || state.id !== u.id) {
      state = { id: u.id, hp: u.max, lag: u.max, hold: 0, blink: 0, shield: u.shield }
      this.hp.set(u, state)
    }
    if (state.hp > u.hp || state.shield > u.shield) {
      state.blink = 0.05
      if (!state.hold) state.hold = 0.25
    }
    state.hp = u.hp
    state.shield = u.shield
    if (state.hold > 0) state.hold = Math.max(0, state.hold - dt)
    else state.lag = Math.max(u.hp, state.lag - dt * u.max * 3)
    const size = j ? 68 + Math.floor((k - 50) / 3) * 10 : k >= 40 ? 112 : u.elite ? 56 : 40
    const dx = state.blink * 116
    const x = Math.round(u.x + u.dx * dx),
      y = Math.round(u.y + u.dy * dx + (!dense && j ? 4 * Math.cos(this.time * 4 + k) : 0))
    const spr = enemySprite(k, frame + u.id, j && this.b.r.round >= 57)
    if (u.hidden > u.age) g.globalAlpha = 0.28
    g.drawImage(
      state.blink > 0 && (!dense || u.id % 8 === 0) ? white(spr) : spr,
      x - size / 2,
      y - size / 2,
      size,
      size,
    )
    state.blink = Math.max(0, state.blink - dt)
    g.globalAlpha = 1
    if (u.chill > u.age && !dense) this.ring(g, x, y, size * 0.4, aqua, 1.6)
    if ((u.elite || u.hp < u.max || u.shield > 0) && (!dense || u.elite || u.flash)) {
      const w = j || k >= 40 ? 82 : u.elite ? 44 : 30,
        h = k >= 40 ? 6 : 4
      // Use world position for the switch so that bobbing and hit recoil cannot
      // make the bars bounce between two sides during a shield break.
      const below = u.y - size / 2 < (j ? -248 : -277)
      const ty = below ? y + size / 2 + 10 : y - size / 2 - 8,
        tx = x - w / 2
      g.fillStyle = '#130c25'
      g.fillRect(tx - 2, ty - 2, w + 4, h + 4)
      g.fillStyle = '#fff3bd'
      g.fillRect(tx, ty, Math.round((w * state.lag) / u.max), h)
      g.fillStyle = u.elite ? red : '#7ae38b'
      g.fillRect(tx, ty, Math.ceil((w * u.hp) / u.max), h)
      if (u.shield > 0) {
        g.fillStyle = '#103650'
        g.fillRect(tx, ty - 6, w, 5)
        g.fillStyle = aqua
        g.fillRect(tx, ty - 6, w * Math.min(1, (u.shield / u.max) * 2), 4)
      }
      if (j)
        this.text(
          g,
          journals[k - 50].badge,
          x,
          below ? ty + 21 : ty - 20,
          13,
          this.b.r.round >= 57 ? yellow : journals[k - 50].color,
          true,
        )
    }
  }
  private drawEffect(g: Ctx, f: Fx) {
    const t = f.age / f.life,
      x = f.x,
      y = f.y,
      id = f.id,
      l = f.lv,
      legend = id >= 12 && id < 15,
      combo = id >= 6 && id < 12
    const c = legend ? yellow : l >= 4 ? (colors[id] ?? aqua) : (weapons[id]?.[2] ?? paper)
    const w = (legend ? 7 + l * 0.52 : combo ? 4 : 1.8) * (l === 1 ? 1 : l === 2 ? 1.15 : l >= 5 ? 2.2 : 1.6)
    const layers = legend ? 3 + Math.floor(l / 3) : combo || l >= 3 ? 2 : 1
    g.globalAlpha = Math.min(1, (1 - t) * 2)
    if (f.type === 'number') {
      this.text(g, f.label, x + 10 * t, y - t * 40, id, ['#a3a9c2', paper, yellow, '#ffab58'][f.sx])
    } else if (f.type === 'shot' || f.type === 'note' || f.type === 'hurt') {
      if (f.type === 'shot' && t < 0.5) {
        for (let i = -1; i <= 1; i++) {
          const q = 1 - t * 2
          g.fillStyle = red
          g.fillRect(q * x + Math.sin(t * 6) * i * 24, q * y, 9, 7)
        }
      }
      // Player status messages sit below the character, out of the northern review lane.
      const status = f.type === 'note' && x === 0 && y < -60
      const volley = f.type === 'shot'
      this.text(
        g,
        f.type === 'hurt' ? '-' + id : f.label,
        volley ? x + (x > 0 ? 1 : -1) * 122 : x,
        status ? 85 - t * 12 : volley ? Math.max(-200, y) - t * 16 : y - 24 - t * 34,
        f.type === 'hurt' ? 22 : 15,
        f.type === 'note' ? yellow : '#ff8093',
        f.type !== 'hurt',
      )
    } else if (f.type === 'beam') {
      const chain = id === 3 || id === 7 || id === 12
      const stroke = (width: number, color: string, k: number) => {
        g.beginPath()
        g.moveTo(f.sx, f.sy)
        if (chain)
          for (let j = 1; j < 7; j++)
            g.lineTo(
              f.sx + ((x - f.sx) * j) / 7 + Math.sin(j * 23 + k) * (9 + l),
              f.sy + ((y - f.sy) * j) / 7 + Math.cos(j * 13 + k) * (11 + l),
            )
        g.lineTo(x, y)
        g.strokeStyle = color
        g.lineWidth = width
        g.stroke()
      }
      if (l >= 5 || combo || legend) stroke(w * 2.6, c + '42', 0)
      stroke(w, c, 0)
      if (l >= 2 || combo || legend) stroke(w * 0.38, paper, 0)
      if (chain && layers > 1) stroke(2, aqua, 2)
      if (legend) {
        stroke(3, paper, 2)
        this.ring(g, 0, 0, 70 + t * 90, yellow, 2)
      }
      if (l >= 4 && t < 0.7) this.ring(g, 0, 0, 12 + t * 38, c, 3)
    } else if (f.type === 'wave' || f.type === 'shield') {
      const radius = x * (1 - (1 - t) ** 3) * (legend ? 1 + l * 0.026 : 1)
      if (l >= 5 || legend) this.ring(g, 0, 0, radius, c + '48', w * 2.6)
      for (let i = 0; i < layers; i++) {
        const rad = radius - i * (10 + Math.min(10, l))
        if (rad <= 0) break
        this.ring(g, 0, 0, rad, i % 2 ? (legend ? paper : aqua) : c, i ? 2 : w)
        if (l >= 2) this.ring(g, 0, 0, rad - 3, paper, 1)
      }
      if (combo || legend || l >= 4) {
        const count = legend ? 24 + l * 3 : 16
        for (let i = 0; i < count; i++) {
          const a = (i * 2 * Math.PI) / count + (id === 11 ? this.time * 2 : t) * 0.5,
            dx = radius * Math.sin(a),
            dy = radius * Math.cos(a)
          g.fillStyle = i % 2 ? paper : c
          g.fillRect(dx - 3, dy - 3, 6, 6)
          if (id === 6 || id === 11 || legend) {
            g.strokeStyle = id === 6 ? aqua : i % 2 ? c : '#eea3ff'
            g.lineWidth = 2
            g.beginPath()
            g.moveTo(dx, dy)
            g.lineTo(dx * 0.75 + 6, dy * 0.75 - 6)
            g.lineTo(dx * 0.58 - 7, dy * 0.58 + 5)
            g.stroke()
          }
        }
      }
    } else {
      const br = f.type === 'break'
      for (let i = 0; i < (br ? 15 : 7); i++) {
        const a = i * 2.39,
          r = (br ? 58 : 28) * t * (i % 2 ? 0.8 : 1.3)
        g.fillStyle = i % 3 ? (br ? aqua : f.type === 'burst' ? pink : c) : paper
        g.fillRect(x + Math.sin(a) * r, y + Math.cos(a) * r + 18 * t * t, br ? 5 : 4, i % 2 ? 7 : 3)
      }
      if (br && f.label)
        this.text(g, f.label, x + (x < 0 ? 115 : -115), Math.max(-225, y - 37 - t * 12), 15, aqua, true)
      if (f.type === 'spark' && l >= 4) this.ring(g, x, y, t * 22, c, 2)
    }
    g.globalAlpha = 1
  }
  private drawOrbs(g: Ctx, dt: number) {
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i]
      o.age += dt
      const t = Math.min(1, o.age / 0.25),
        a = Math.max(0, (o.age - 0.25) / 0.39),
        q = a * a
      const x = Math.round((o.x + o.sx * t) * (1 - q) - o.y * 0.2 * Math.sin(q * Math.PI))
      const y = Math.round(
        (o.y - o.sy * t - 23 * Math.sin(Math.PI * t)) * (1 - q) + o.x * 0.2 * Math.sin(q * Math.PI),
      )
      const coin = o.type === 'gold',
        s = o.amount >= 20 ? 4 : o.amount >= 5 ? 3 : 2
      g.fillStyle = coin ? '#a76932' : '#247997'
      g.fillRect(x - 3 * s, y - 2 * s, 6 * s, 5 * s)
      g.fillStyle = coin ? yellow : aqua
      g.fillRect(x - 2 * s, y - 3 * s, 4 * s, 6 * s)
      g.fillRect(x - 3 * s, y - s, 6 * s, 3 * s)
      g.fillStyle = coin ? '#ef9847' : '#39caca'
      g.fillRect(x, y - s, s, 3 * s)
      g.fillStyle = paper
      g.fillRect(x - s, y - 2 * s, s, s * 2)
      if (o.amount >= 5) this.text(g, o.amount >= 20 ? '20×' : '5×', x, y - 16, 12, yellow)
      if (a >= 1) {
        this.absorb(coin ? 'gold' : 'xp', o.id)
        this.orbs.splice(i, 1)
        fxPool.put(o)
        audio.sound('drop')
      }
    }
  }
  draw(g: Ctx, dt: number) {
    const b = this.b,
      r = b.r,
      dense = b.units.length > 140
    this.time += dt
    this.freeze = Math.max(0, this.freeze - dt)
    this.shake = Math.max(0, this.shake - dt * 32)
    const frame = Math.floor(this.time * 5)
    for (const w of r.weapons) this.levels[w.id] = w.level
    g.imageSmoothingEnabled = false
    g.save()
    g.translate(480, 300)
    if (!this.reduced && this.shake)
      g.translate(
        Math.round(Math.sin(frame + this.time * 112) * this.shake),
        Math.round(Math.cos(this.time * 80) * this.shake),
      )
    g.drawImage(background(r.round), -480, -300, 960, 600)
    this.range += (b.range - this.range) * Math.min(1, dt * 6)
    if (this.showRange) {
      g.fillStyle = '#53c7f50a'
      g.beginPath()
      g.arc(0, 0, this.range, 0, Math.PI * 2)
      g.fill()
      g.setLineDash([6, 6])
      this.ring(g, 0, 0, this.range, '#80ecff76', 2)
      g.setLineDash([])
    }
    if (b.zone > b.ticks) {
      this.ring(g, 0, 0, 94, red, 5)
      this.ring(g, 0, 0, 104, red, 1)
    }
    // Summoned guards must not obscure their journal or the boss.
    const enemyFrame = Math.floor(this.time * 10)
    for (const u of b.units) if (u.kind < 40) this.drawUnit(g, u, dt, enemyFrame, dense)
    for (const u of b.units) if (u.kind >= 40) this.drawUnit(g, u, dt, enemyFrame, dense)
    const face = b.facing
    g.save()
    g.scale(face, 1)
    g.drawImage(
      character(r.female, job(r.round), frame % 6, b.hit ? 'hit' : b.attack ? 'attack' : 'idle'),
      -64,
      -74,
      128,
      128,
    )
    g.restore()
    if (has(r, 11))
      g.drawImage(
        character(!r.female, 0, frame % 6, 'attack'),
        Math.sin(this.time) * 69 - 32,
        -30 + Math.cos(this.time) * 54,
        64,
        64,
      )
    for (const m of b.missiles) {
      const lv = this.levels[m.gun],
        c = colors[m.gun],
        d = m.gun === 7 ? 9 : lv + 3,
        angle = Math.atan2(m.target.y - m.y, m.target.x - m.x)
      g.save()
      g.translate(m.x, m.y)
      g.rotate(angle)
      for (let i = 0; i < lv; i++) {
        g.fillStyle = c + '88'
        g.fillRect(-i * 6, -d / 2, d, d)
        if (lv >= 5) g.fillRect(-i * 6, -d, 4, 3)
      }
      g.fillStyle = c
      g.fillRect(-d, -d, d * 2, d * 2)
      if (lv >= 2 || m.gun === 7) {
        g.fillStyle = paper
        g.fillRect(-3, -3, 6, 6)
      }
      g.restore()
    }
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const f = this.effects[i]
      f.age += dt
      if (f.age >= f.life) {
        fxPool.put(f)
        this.effects.splice(i, 1)
      } else this.drawEffect(g, f)
    }
    this.drawOrbs(g, dt)
    if (b.elapsed > 1.5 && b.elapsed % 12 < 4.6) {
      const lines = r.round > 40 ? combatProf : combatStudent
      const i = (r.round * 3 + Math.floor(b.elapsed / 12)) % lines.length
      if (!dense && this.effects.length < 30) this.text(g, lines[i], 0, -87, 15, paper, true)
    } else if (b.elapsed % 12 > 7 && b.elapsed % 12 < 8.6 && !dense && this.effects.length < 18) {
      const speaker = b.units.find(
        (u) => u.dist > 140 && Math.abs(u.y) < 165 && Math.abs(u.x) > 110 && u.kind < 34,
      )
      if (speaker)
        this.text(
          g,
          ['수정본은요?', '파일이 안 열려요.', '참고로 오늘 마감!', '메일 확인하셨죠?'][speaker.id % 4],
          speaker.x,
          speaker.y - 51,
          13,
          paper,
          true,
        )
    }
    g.restore()
  }
}
