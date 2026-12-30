import { type Brush, white, ink, hot, gold, steel, ruby, amber } from './ink'

export const sides = [-1, 1]
export const lift = [0, -1, -2, -1, 0, 1, 2, 1]
export const stride = [-3, -2, 0, 2, 3, 2, 0, -2]
export const acid = ['#22504b', '#2abd78', '#91fb52', '#edff9a']
export const royal = ['#271e82', '#2547c9', '#4d92ff', '#92efff']

export function reviewerMark(b: Brush, cx: number, y: number, scale = 1) {
  const left = cx - Math.floor((9 * scale) / 2)
  for (const i of [1, 3]) {
    b.box(left + i * scale, y, scale, 5 * scale, white)
    b.box(left, y + i * scale, 5 * scale, scale, white)
  }
  b.label('2', left + 6 * scale, y, white, scale)
}

// Draw in local coordinates, with one axis reflected for paired limbs.
export function local(b: Brush, x: number, y: number, draw: () => void, facing = 1) {
  b.c.save()
  b.c.translate(Math.round(x) + (facing < 0 ? 1 : 0), Math.round(y))
  b.c.scale(facing, 1)
  draw()
  b.c.restore()
}
export function glare(b: Brush, x: number, y: number, span = 4, color = hot, size = 1) {
  const { line, box } = b
  for (const d of sides)
    local(
      b,
      x + d * span,
      y,
      () => {
        line(-size, 0, 2 * size, -size, ink, 2 * size + 1)
        line(-size, 0, 2 * size, -size, color, 2 * size)
        box(-size, 0, 2 * size, size, white)
        box(2 * size, -2 * size, size, size, color)
      },
      d,
    )
}

export function fangs(b: Brush, x: number, y: number, n: number, height = 3, up = false) {
  const dy = up ? -1 : 1
  for (let i = 0; i < n; i++) {
    const l = x + 4 * i,
      tip = y + dy * (height - (i % 2))
    b.poly(steel[2], l, y, l + 3, y, l + 1, tip)
    b.line(l, y, l + 1, tip, white)
    b.box(l, y, 4, 1, white)
  }
}

export function feet(b: Brush, x: number, y: number, f: number, p: string[], span = 6) {
  for (const d of sides) {
    const offset = stride[f],
      kick = Math.max(0, d * lift[f])
    local(
      b,
      x + span * d,
      y,
      () => {
        b.line(-2, 0, offset - 2, 4 - kick, ink, 5)
        b.line(-1, 0, offset - 1, 4 - kick, p[1], 3)
        b.cut(offset - 4, 4 - kick, 10, 6, ink, 2)
        b.shade(offset - 3, 4 - kick, 8, 5, p)
        b.box(offset - 3, 8 - kick, 8, 1, steel[2])
      },
      d,
    )
  }
}

export function glove(b: Brush, x: number, y: number, p: string[], d: number) {
  local(
    b,
    x,
    y,
    () => {
      b.cut(-4, -4, 9, 10, ink, 3)
      b.shade(-3, -3, 7, 8, p, 2)
      b.cut(-5, -1, 4, 5, p[0])
      b.box(-4, 0, 3, 2, p[3])
      b.box(0, -2, 1, 3, p[1])
    },
    d,
  )
}

// A scarlet fountain pen with a split gold nib, grip, clip and ink drip.
// Local origin is the nib; the shaft points up and right.
export function fountain(b: Brush, x: number, y: number, length: number, dir = 1) {
  local(
    b,
    x,
    y,
    () => {
      const { line, poly, box, dot } = b
      line(4, -8, length - 2, -length - 2, ink, 6)
      line(5, -7, length - 1, -length - 1, ruby[0], 4)
      line(5, -7, length - 1, -length - 1, hot, 3)
      line(5, -7, length - 1, -length - 1, ruby[3])
      line(length - 7, -length + 6, length - 3, -length + 2, white)
      line(length - 4, -length, length, -length + 4, ink, 2)
      line(length - 4, -length, length, -length + 4, gold[2])
      poly(gold[1], 0, 0, 2, -7, 6, -8, 8, -6, 7, -2)
      poly(gold[3], 0, 0, 2, -7, 5, -7)
      line(1, -1, 5, -5, ink)
      box(4, -5, 2, 2, ink)
      line(5, -9, 9, -5, gold[2], 2)
      line(5, -9, 8, -6, white)
      dot(0, 0, hot)
    },
    dir,
  )
}

export function wings(b: Brush, x: number, y: number, span: number, frame: number, p = steel) {
  // The trailing edge lags behind the leading edge on each downstroke.
  const fold = [0, -3, -5, -4, -1, 4, 6, 5][frame]
  for (const d of sides)
    local(
      b,
      x + span * d,
      y,
      () => {
        const { poly, line } = b
        poly(ink, 0, 0, 8, -6 + fold, 14, -8 + fold, 12, fold, 8, 6 + fold, 0, 9)
        for (let i = 2; i >= 0; i--) {
          const tx = 13 - i * 2,
            ty = -7 + 5 * i + fold + (i ? Math.sign(stride[frame]) : 0)
          poly(p[0], 0, 3 * i, tx, ty, tx - 2, ty + 4, 2, 3 * i + 3)
          poly(p[2], 0, 3 * i, tx, ty, tx - 3, ty + 3, 2, 3 * i + 2)
          line(1, 3 * i, tx, ty, p[3])
        }
      },
      d,
    )
}

export function spark(b: Brush, x: number, y: number, f: number, p = amber) {
  const dx = lift[f]
  b.line(x + dx, y - 6, x - 2, y, p[1], 2)
  b.line(x - 2, y, x + 2, y, p[2], 2)
  b.line(x + 2, y, x - dx, y + 5, p[3], 2)
  b.star(x + dx, y - 6, (f % 3) + 1, white)
}

export function halo(b: Brush, p: string[], frame: number, r: number, intensity: number) {
  const center = b.canvas.width / 2
  b.c.save()
  b.c.globalAlpha = 0.14
  b.disc(center, center, r - 1, p[2])
  b.c.globalAlpha = 0.45
  b.disc(center, center, r - 3, p[2], r - 4)
  if (intensity >= 3) b.disc(center, center, r, p[1], r - 1)
  b.c.globalAlpha = 0.9
  const n = 4 + 2 * intensity
  for (let i = 0; i < n; i++) {
    const a = ((i + frame / 8) * Math.PI * 2) / n,
      m = r - 2 + ((i + frame) % 3)
    b.star(center + Math.cos(a) * m, center + Math.sin(a) * m, i % 3 === 0 ? 2 : 1, p[(i % 2) + 2])
  }
  b.c.restore()
}
