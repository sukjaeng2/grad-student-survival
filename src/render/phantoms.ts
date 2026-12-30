import { type Brush, ink, coal, white, hot, steel, ruby, gold, amber, ice, mint, iris, rose } from './ink'
import { sides, lift, stride, local, glare, fangs, fountain, glove, reviewerMark } from './monsters'

function hood(b: Brush, x: number, y: number, p: string[], f: number) {
  const { poly, cut, line, box } = b
  local(b, x, y, () => {
    // Ragged hems, deep cowl and back-lit folds.
    const w = stride[f]
    poly(p[1], -6, 2, 6, 2, 10 + w, 13, 6 + w, 11, 3 + w, 15, 0, 12, -4 + w, 16, -5, 11, -12 + w, 14)
    poly(ink, -5, 2, 5, 2, 7 + w, 11, 3 + w, 13, 0, 10, -4 + w, 14, -5, 9, -9 + w, 12)
    for (const d of sides) line(d * 2, 5, d * 5 + w, 10, coal, 2)
    poly(p[2], -11, 2, -10, -5, -4, -12, 4, -14, 9, -8, 12, 2, 6, 6, -6, 6)
    poly(p[0], -10, 2, -9, -5, -3, -11, 4, -13, 8, -7, 11, 2, 6, 6, -6, 6)
    poly(coal, -10, 0, -6, -8, 4, -12, 0, -6, 6, -5, 9, 0, 4, 5, -6, 5)
    cut(-8, -5, 17, 11, ink, 4)
    line(-9, -1, -4, -6, p[1])
    line(-3, -6, 5, -6, p[2])
    glare(b, 0, -2, 4, p === ice ? ice[2] : hot)
    fangs(b, -4, 2, 2, 2)
    for (const d of sides) line(8 * d, 4, 0, 8, p[1], 2)
    b.diamond(0, 8, 2, gold[2])
    box(0, 7, 1, 2, white)
  })
}

function backpack(b: Brush, f: number) {
  const { box, disc, line, cut, shade, poly, dot } = b
  const shift = lift[f]
  local(b, 0, shift, () => {
    for (let i = 0; i < 4; i++) {
      const x = 3 + ((i + f) % 6),
        y = 11 + i * 5
      box(x, y, 6 - i, 1, ice[2])
    }
    // Blue sheet drifts away from its solid orange school bag.
    poly(ice[2], 13, 17, 34, 16, 34, 26, 30, 24, 30, 32, 25, 29, 20, 35, 18, 29, 9, 32, 13, 25, 7, 24)
    poly(ice[3], 15, 17, 32, 16, 32, 23, 29, 21, 28, 29, 25, 26, 21, 32, 20, 26, 14, 29)
    disc(23, 15, 11, ice[2])
    disc(24, 14, 10, ice[3])
    for (const x of [22, 30]) {
      cut(x - 1, 12, 4, f === 4 ? 2 : 6, ice[0])
      dot(x, 12, white)
    }
    cut(25, 19, 4, 3, ice[1])
    box(26, 20, 2, 1, iris[1])
    line(30, 22, 35, 20 + shift, ice[3], 2)
    line(15, 13, 21, 23, amber[1], 2)
    cut(8, 9, 8, 7, amber[1], 2)
    box(10, 11, 4, 4, ice[0])
    cut(4, 12, 14, 17, ink, 3)
    shade(5, 13, 12, 15, amber, 2)
    cut(6, 18, 10, 8, amber[0], 2)
    cut(6, 19, 9, 6, ruby[2])
    box(7, 19, 7, 1, white)
    box(12, 19, 2, 3, gold[2])
    b.star(34, 9 + shift, (f % 3) + 1, ice[2])
    for (let i = 0; i < 3; i++) box(7 + i * 6, 32 - ((f + i) % 4), 2, 2, ice[3])
  })
}

function submerged(b: Brush, f: number) {
  const { disc, box, cut, line, dot } = b
  const y = 11 + lift[f] * 2
  // The student never surfaces. Only the periscope swivels above the shadow.
  disc(19, 29, 17, iris[1], 16, 0.32)
  disc(19, 29, 15, ink, 0, 0.31)
  for (const d of sides) {
    line(19 + 8 * d, 29, 19 + 13 * d, 27, iris[1])
    box(19 + d * 8, 26 + (f % 2), 3, 1, ice[3])
  }
  cut(14, y - 2, 10, 33 - y, steel[0], 3)
  box(15, y + 1, 7, 27 - y, steel[2])
  box(16, y + 2, 2, 26 - y, ice[3])
  for (const h of [y + 4, 25]) {
    box(14, h, 10, 3, amber[0])
    box(14, h, 9, 2, gold[2])
  }
  const dir = f >= 4 ? 1 : -1
  local(
    b,
    19,
    y,
    () => {
      cut(-4, -4, 14, 9, steel[1], 3)
      box(-2, -4, 10, 2, steel[3])
      cut(6, -6, 6, 13, gold[1])
      disc(11, 0, 5, ink)
      disc(11, 0, 4, ice[0])
      disc(11, 0, 3, hot)
      box(11, -2, 1, 5, ink)
      dot(10, -2, white)
    },
    dir,
  )
  disc(19, 29, 9, iris[2], 8, 0.21)
  for (let i = 0; i < 3; i++) {
    const h = 23 - ((f * 2 + 5 * i) % 17)
    disc(19 - dir * (10 + i * 2), h, (i % 2) + 1, ice[2], i % 2)
  }
}

export function hooded_phantom(b: Brush, k: number, f: number) {
  const { box, cut, disc, shade, line, label, star, diamond } = b
  if (k === 16) return backpack(b, f)
  if (k === 17) return submerged(b, f)
  local(b, 0, lift[f], () => {
    switch (k) {
      case 8:
        hood(b, 15, 17, steel, f)
        cut(9, 5, 13, 7, ink)
        reviewerMark(b, 15, 6)
        for (let i = 0; i < 3; i++) box(3 + i * 6, 34 - ((f + 3 * i) % 6), 2, 2, hot)
        fountain(b, 10, 33 + Math.min(0, lift[f]), 24)
        glove(b, 25, 20 + lift[f], steel, 1)
        break
      case 9:
      case 30: {
        const award = k === 30
        for (const d of sides)
          local(b, 19 + d * 8, (award ? 13 : 17) + d * stride[f], () => {
            const p = d > 0 ? ice : rose
            shade(-7, -7, 15, 14, p, 4)
            cut(-6, -3, 13, 7, ink, 2)
            glare(b, 0, -1, 3, p[2])
            b.poly(p[1], -5, 4, 5, 4, 8, 13, 0, 10, -8, 13)
            diamond(0, 8, 4, gold[2])
            label(award ? (d > 0 ? '3' : '2') : '1', -1, 6, gold[0])
          })
        if (award) {
          shade(12, 18, 15, 14, amber, 4)
          cut(13, 21, 13, 7, ink, 2)
          glare(b, 19, 23, 3)
          disc(19, 31, 5, gold[1])
          disc(19, 30, 4, gold[2])
          label('1', 18, 28, ink)
        } else star(19, 8, 3 + (f % 2), gold[2])
        break
      }
      case 24: // tenure inquisitor
        hood(b, 21, 18, ruby, f)
        line(9, 16, 21, 29, amber[0], 4)
        line(9, 16, 21, 29, gold[2], 2)
        line(5, 20, 13, 12, ink, 6)
        line(5, 20, 13, 12, amber[1], 5)
        for (const i of [0, 7]) line(4 + i, 19 - i, 10 + i, 25 - i, gold[3], 2)
        glove(b, 20, 28, steel, 1)
        break
      case 25: // the plaintiff holds swaying scales
        hood(b, 19, 17, iris, f)
        line(5, 21 - lift[f], 33, 21 + lift[f], gold[2], 2)
        diamond(19, 21, 3, gold[2])
        diamond(19, 21, 1, rose[1])
        for (const d of sides)
          local(b, 19 + d * 13, 21 + d * lift[f], () => {
            for (const s of sides) line(0, 0, 4 * s, 8, gold[3])
            cut(-5, 8, 11, 5, d < 0 ? ice[1] : ruby[1], 2)
            box(-5, 8, 11, 2, gold[3])
          })
        break
      case 27:
      case 33: {
        const p = k === 27 ? mint : iris
        hood(b, 19, 17, p, f)
        for (const d of sides)
          local(b, 19 + d * 11, 20 + d * lift[f], () => {
            b.poly(gold[1], -6, -5, 6, -5, 5, 5, 0, 10, -5, 5)
            b.poly(p[0], -5, -4, 5, -4, 4, 4, 0, 8, -4, 4)
            if (k === 27) label('!', -1, -2, gold[2])
            else {
              disc(0, 1, 4, p[2], 0, 0.7)
              box(-1, -1, 2, 5, ink)
            }
          })
        break
      }
      default:
        throw new RangeError('Unknown phantom ' + k)
    }
  })
}
