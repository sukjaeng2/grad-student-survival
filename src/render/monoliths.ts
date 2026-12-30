import { type Brush, white, ink, coal, hot, steel, amber, ruby, iris, ice, gold, mint, rose } from './ink'
import { sides, lift, local, glare, fangs, fountain, glove, reviewerMark } from './monsters'

export const bossPalettes = [iris, ice, amber, ruby, mint, rose, ice, gold]

function robe(b: Brush, p: string[], f: number) {
  const { line, diamond, poly } = b
  for (const d of sides)
    local(
      b,
      40,
      0,
      () => {
        const sway = lift[f] * d
        poly(p[0], 0, 28, 19, 34, 33 + sway, 68, 18, 64, 13, 72, 0, 66)
        poly(p[1], 16, 33, 19, 36, 31 + sway, 65, 25 + sway, 60)
        line(18, 37, 31 + sway, 66, p[2], 2)
        poly(ink, 0, 39, 15, 42, 19 + sway, 62, 11, 69, 0, 65)
        line(2, 53, 11, 64, p[1], 2)
        poly(white, 0, 38, 12, 41, 0, 55)
        poly(p[2], 0, 54, 14, 36, 19, 41, 14, 43, 15, 46, 1, 57)
        line(3, 55, 15, 45, gold[2])
      },
      d,
    )
  diamond(40, 55, 6, gold[0])
  diamond(40, 54, 5, gold[2])
  diamond(40, 54, 3, p[1])
  b.star(40, 53, 1, white)
}

function judge(b: Brush, x: number, y: number, p: string[], f: number) {
  const { poly, line, cut, box, diamond } = b
  local(b, x, y, () => {
    poly(ink, -12, 27, -9, 18, 0, 14, 9, 18, 12, 27)
    poly(p[1], -9, 17, 0, 23, 9, 17, 6, 25, -6, 25)
    cut(-9, 3, 19, 16, p[0], 5)
    cut(-8, 4, 17, 14, ink, 4)
    glare(b, 0, 10, 4, p === ice ? ice[2] : hot)
    box(-4, 14, 8, 1, p[1])
    poly(ink, -12, 2, 0, -3, 12, 2, 0, 7)
    line(-11, 2, 0, -2, p[2])
    line(0, -2, 11, 2, p[3])
    line(0, 1, 10, 3, gold[2])
    line(10, 3, 10 + lift[f], 11, gold[2])
    diamond(10 + lift[f], 12, 1, gold[3])
  })
}

function committee(b: Brush, f: number) {
  const { shade, cut, box, line, label, diamond, poly } = b
  for (const d of [-1, 0, 1]) {
    const x = 40 + 23 * d,
      y = 11 + 12 * Math.abs(d) + lift[(f + 2 + 2 * d) % 8]
    const p = d ? iris : ice
    cut(x - 11, y - 5, 23, 36, p[0], 4)
    cut(x - 10, y - 4, 21, 34, coal, 4)
    judge(b, x, y, p, f)
    if (!d) {
      poly(ice[0], 30, 32, 40, 37, 50, 32, 54, 49, 26, 49)
      diamond(40, 39, 3, gold[2])
    }
    line(x - 7, 45, x - 9, 38, steel[2], 2)
    b.disc(x - 9, 38, 2, ink)
  }
  // Stepped oak lectern and three voting lamps.
  cut(4, 44, 73, 23, ink, 3)
  shade(5, 45, 71, 20, ice, 2)
  box(8, 49, 64, 14, ice[0])
  box(5, 47, 70, 2, gold[2])
  for (const i of [-1, 0, 1]) {
    const x = 40 + 22 * i
    shade(x - 8, 42, 17, 5, steel)
    box(x - 7, 43, 13, 2, white)
    cut(x - 8, 50, 17, 12, ink, 2)
    const lit = (f + 3 + i * 2) % 8 < 3
    label(i ? 'X' : '?', x - 3, 51, lit ? white : i ? hot : gold[2], 2)
    box(x - 7, 64, 14, 2, lit ? gold[2] : ice[1])
    for (const d of sides) box(x + 9 * d, 50, 2, 12, ice[2])
    cut(x - 9, 66, 19, 5, steel[0])
    box(x - 7, 66, 15, 2, gold[1])
  }
}

function interview(b: Brush, f: number) {
  const { cut, box, shade, line, label, poly } = b
  robe(b, iris, f)
  cut(24, 14, 33, 31, iris[1], 8)
  cut(26, 15, 29, 28, ink, 8)
  poly(ink, 17, 14, 40, 5, 63, 14, 40, 24)
  line(17, 14, 40, 5, iris[2], 2)
  line(40, 5, 63, 14, iris[3], 2)
  line(40, 12, 58, 15, gold[2], 2)
  line(58, 15, 58 + lift[f], 33, gold[2], 2)
  b.diamond(58 + lift[f], 34, 2, gold[3])
  for (const d of sides) {
    cut(33 + d * 7, 24, 14, 10, iris[3], 3)
    cut(34 + d * 7, 25, 12, 8, iris[0], 2)
    box(36 + d * 7, 27, 6, 2, white)
    const x = 40 + d * 27,
      y = 20 + d * lift[f]
    cut(x - 8, y - 7, 16, 16, white, 4)
    label('?', x - 3, y - 5, iris[0], 2)
    poly(white, x - 2, y + 7, x + 4 * d, y + 12, x + 3 * d, y + 6)
  }
  fangs(b, 34, 36, 3, 3)
  shade(9, 43, 23, 27, steel)
  box(12, 46, 16, 19, white)
  for (let i = 0; i < 4; i++) box(14, 49 + i * 3, 11 - i, 1, steel[2])
  line(15, 50, 24, 61, hot, 2)
  line(15, 61, 24, 50, hot, 2)
  fountain(b, 45, 65, 24)
  glove(b, 59, 53, iris, 1)
}

function hourglass(b: Brush, f: number) {
  const { poly, box, line, cut, shade, disc, label } = b
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * (i + f / 8)) / 6
    b.diamond(40 + 34 * Math.cos(a), 40 + 34 * Math.sin(a), 2, amber[2])
  }
  for (const d of sides) {
    shade(37 + 21 * d, 18, 7, 44, amber, 2)
    for (const y of [24, 50]) shade(35 + 21 * d, y, 11, 6, gold)
    for (const s of sides) {
      line(40 + d * 24, 40, 40 + d * 33, 40 + 10 * s, gold[1], 3)
      line(40 + d * 28, 40, 40 + d * 35, 40 + 9 * s, gold[3])
    }
  }
  for (const d of sides) {
    const y = 40 + 21 * d
    poly(ice[2], 21, y, 59, y, 43, 40, 37, 40)
    poly(ice[0], 24, y, 56, y, 42, 40, 38, 40)
    for (let i = 0; i < 19; i++) {
      const fill = d < 0 ? i < 16 - f : i > 17 - f
      const w = Math.floor(i * 0.75)
      if (fill) box(40 - w, 40 + i * d, w * 2 + 1, 1, i % 3 ? gold[2] : amber[2])
    }
    line(25, y, 35, 40 + 9 * d, ice[3], 2)
  }
  box(39, 39, 2, 21, gold[3])
  for (let i = 0; i < 3; i++) disc(42 + (i % 2), 42 + ((f + i * 5) % 15), 1, amber[1])
  for (const y of [10, 59]) {
    shade(13, y, 55, 11, gold, 3)
    box(19, y + 4, 43, 3, amber[0])
    b.diamond(40, y + 5, 4, ruby[2])
  }
  cut(26, 24, 29, 10, ink, 4)
  glare(b, 39, 27, 7, hot, 2)
  cut(47, 48, 23, 17, ruby[0], 3)
  shade(48, 49, 21, 15, ruby)
  label('+1', 51, 50, white, 2)
}

function reaper(b: Brush, f: number) {
  const { poly, cut, line, box } = b
  for (const d of sides)
    local(
      b,
      40,
      0,
      () => {
        for (let i = 0; i < 4; i++) {
          const x = 19 + i * 4,
            y = 9 + 7 * i + lift[(f + 2 * i) % 8] * 2
          poly(ruby[1], x, 53, x + 3, y, x + 5, 42)
          line(x, 47, x + 3, y + 2, hot, 2)
          line(x, 43, x + 2, y + 9, ruby[3])
        }
      },
      d,
    )
  robe(b, ruby, f)
  poly(steel[1], 14, 33, 19, 16, 32, 6, 48, 4, 62, 18, 65, 38, 55, 48, 26, 48)
  poly(coal, 15, 33, 20, 17, 32, 7, 48, 5, 61, 18, 64, 38, 55, 47, 26, 47)
  poly(ink, 18, 34, 22, 22, 35, 11, 57, 19, 61, 37, 49, 47, 28, 46)
  cut(18, 23, 43, 23, ruby[0], 8)
  cut(19, 24, 41, 21, ink, 7)
  for (const d of sides) line(40, 19, 40 + 20 * d, 28, ruby[2], 2)
  cut(29, 9, 23, 14, ink, 4)
  reviewerMark(b, 40, 11, 2)
  glare(b, 39, 29, 10, hot, 2)
  fangs(b, 30, 37, 5, 5)
  cut(6, 46, 20, 24, steel[2])
  box(7, 46, 17, 21, white)
  for (let i = 0; i < 4; i++) box(9, 49 + i * 4, 12, 1, steel[1])
  line(9, 49, 20, 63, hot, 2)
  line(9, 63, 20, 49, hot, 2)
  glove(b, 24, 60, steel, -1)
  // A longer lance and a second crimson ink trail distinguish Major Revision.
  line(35, 71, 72, 34, ruby[1], 2)
  fountain(b, 33, 70 + lift[f], 39)
  glove(b, 56, 49 + lift[f], steel, 1)
}

function audit(b: Brush, f: number) {
  const { box, line, disc, cut, shade, label } = b
  shade(24, 6, 33, 36, steel, 2)
  box(25, 7, 29, 31, white)
  for (let i = 0; i < 6; i++) box(28, 9 + i * 3, 19 + ((f + i) % 5), 2, steel[1])
  line(35, 12, 45, 22, hot, 2)
  line(45, 12, 35, 22, hot, 2)
  for (const d of sides) {
    const x = 40 + 28 * d,
      y = 24 + lift[f] * d * 2
    disc(x, y, 8, gold[0])
    disc(x, y - 1, 7, gold[2])
    label('G', x - 3, y - 6, gold[0], 2)
    b.star(x - 4, y - 6, 2, white)
    line(x, 40, x + 6 * d, 50, steel[1], 5)
    glove(b, x + d * 5, 51 + d * lift[f], mint, d)
  }
  cut(13, 25, 55, 38, ink, 5)
  shade(14, 26, 53, 36, mint, 4)
  cut(18, 30, 45, 14, ink, 4)
  glare(b, 39, 34, 11, hot, 2)
  for (let i = 0; i < 6; i++) {
    shade(20 + i * 7, 46, 6, 7, (f + i) % 6 === 0 ? ruby : steel)
  }
  shade(11, 53, 58, 16, steel, 2)
  cut(15, 55, 50, 11, ink, 2)
  for (let i = 0; i < 11; i++) box(17 + 4 * i, 55, 3, 4 + ((f + i) % 5), white)
  for (let i = 0; i < 6; i++) box(22 + 6 * i, 65, 4, 3 + ((f + 2 * i) % 8), steel[3])
}

function tribunal(b: Brush, f: number) {
  const { line, cut, box, shade, poly, diamond } = b
  robe(b, rose, f)
  cut(23, 16, 35, 31, gold[0], 8)
  shade(24, 16, 33, 30, gold, 7)
  cut(27, 25, 27, 14, ink, 4)
  glare(b, 39, 28, 7, hot, 2)
  for (let i = 0; i < 5; i++) box(31 + i * 4, 33, 2, 10, amber[1])
  for (const d of sides)
    local(
      b,
      40,
      0,
      () => {
        const y = 14 + d * 3 * lift[f]
        line(0, 14, 28, y, amber[0], 4)
        line(0, 14, 28, y, gold[2], 2)
        for (const s of sides) line(28, y, 28 + 8 * s, y + 26, gold[3])
        diamond(28, y, 3, rose[2])
        poly(gold[1], 18, y + 26, 37, y + 26, 33, y + 33, 23, y + 33)
        box(18, y + 26, 20, 2, gold[3])
        box(24, y + 30, 9, 2, gold[2])
        diamond(28, y + 23, 3, d < 0 ? ruby[2] : ice[2])
      },
      d,
    )
  diamond(40, 14, 9, gold[1])
  diamond(40, 13, 8, gold[3])
  diamond(40, 13, 5, rose[1])
  b.star(40, 12, 2, white)
}

function paradigm(b: Brush, f: number) {
  const { line, disc, box, poly, cut, diamond } = b
  // Winged automaton carrying an atomic core.
  for (const d of sides)
    local(
      b,
      40,
      0,
      () => {
        for (let i = 0; i < 4; i++) {
          const x = 33 - i * 3,
            y = 11 + 10 * i + lift[f] * d
          poly(ice[0], 10, 34 + i * 4, x, y, x - 1, y + 10, 16, 53)
          line(11, 34 + i * 4, x, y, ice[2], 3)
          line(11, 34 + i * 4, x, y, white)
        }
        poly(iris[0], 2, 24, 18, 7, 16, 29, 9, 39)
        line(3, 25, 17, 9, gold[2], 2)
      },
      d,
    )
  cut(22, 19, 37, 32, ice[1], 9)
  cut(24, 21, 33, 27, ink, 6)
  glare(b, 39, 27, 8, ice[2], 2)
  diamond(40, 48, 22, ice[0])
  diamond(40, 48, 18, ice[2])
  diamond(40, 48, 15, iris[0])
  for (const d of sides) {
    for (let i = 0; i < 128; i++) {
      const a = (i * Math.PI) / 64,
        x = 40 + 26 * Math.cos(a) + 6 * Math.sin(a),
        y = 48 + d * (14 * Math.cos(a) - 9 * Math.sin(a))
      box(x, y, 2, 2, d > 0 ? gold[2] : ice[2])
      if (i === (f * 16 + (d > 0 ? 64 : 0)) % 128) {
        disc(x, y, 4, gold[2])
        disc(x, y, 2, white)
      }
    }
  }
  diamond(40, 48, 9, mint[2])
  b.star(40, 48, 6 + (f % 3), white)
}

function nobel(b: Brush, f: number) {
  const { disc, box, diamond, line, poly, star } = b
  for (const d of sides)
    local(
      b,
      40,
      0,
      () => {
        for (let i = 4; i >= 0; i--) {
          const x = 36 - i,
            y = 10 + i * 8 + lift[f] * 2
          poly(gold[0], 13, 33 + i * 3, x, y, x - 1, y + 11, 20, 52)
          poly(gold[2], 14, 33 + i * 3, x, y, x - 3, y + 9, 20, 51)
          line(15, 34 + i * 3, x, y, gold[3], 2)
        }
        poly(ice[0], 3, 59, 16, 52, 24, 74, 15, 70, 10, 76)
        line(8, 62, 12, 72, ice[2], 2)
        line(13, 62, 18, 70, ice[3])
      },
      d,
    )
  disc(40, 42, 27, gold[0])
  disc(40, 40, 26, gold[3])
  disc(40, 40, 24, gold[2])
  disc(40, 40, 21, gold[0])
  disc(40, 40, 19, amber[1])
  disc(40, 39, 17, gold[1])
  for (let i = 0; i < 32; i++) {
    const a = (Math.PI * i) / 16
    box(39 + 22 * Math.cos(a), 39 + 22 * Math.sin(a), 2, 2, i % 2 ? gold[3] : gold[0])
  }
  // Hand-cut profile and beaded rim.
  poly(
    gold[0],
    29,
    54,
    38,
    47,
    33,
    45,
    32,
    40,
    28,
    39,
    32,
    33,
    35,
    27,
    44,
    26,
    51,
    31,
    50,
    40,
    46,
    46,
    54,
    54,
  )
  poly(
    gold[2],
    28,
    52,
    38,
    46,
    32,
    44,
    32,
    38,
    28,
    37,
    32,
    33,
    34,
    27,
    44,
    25,
    49,
    31,
    48,
    39,
    44,
    44,
    52,
    52,
  )
  poly(gold[3], 28, 37, 33, 31, 35, 27, 43, 26, 36, 30, 34, 37)
  box(33, 33, 4, 2, gold[0])
  box(32, 40, 4, 1, gold[0])
  line(43, 31, 47, 35, amber[1], 2)
  line(45, 36, 43, 41, gold[1], 2)
  for (const d of sides)
    local(
      b,
      40,
      0,
      () => {
        line(2, 66, 23, 57, gold[2], 2)
        for (let i = 0; i < 6; i++) {
          const x = 26 - 4 * i,
            y = 51 + 3 * i
          poly(gold[0], x - 3, y + 4, x - 1, y - 4, x + 3, y - 6, x + 2, y + 3)
          poly(gold[3], x - 2, y + 3, x, y - 4, x + 2, y - 5, x + 1, y + 2)
          line(x, y + 5, x + 6, y + 2, gold[2], 2)
        }
      },
      d,
    )
  poly(gold[0], 21, 10, 31, 15, 40, 4, 49, 15, 59, 10, 55, 24, 25, 24)
  poly(gold[2], 22, 10, 31, 16, 40, 5, 49, 16, 58, 10, 54, 22, 26, 22)
  for (const i of [-1, 0, 1]) {
    const x = 40 + i * 17,
      y = i ? 10 : 6
    diamond(x, y, 4, gold[3])
    diamond(x, y, 2, i ? ice[1] : ruby[1])
  }
  box(25, 20, 31, 2, gold[3])
  diamond(40, 17, 5, gold[0])
  diamond(40, 16, 4, ruby[2])
  star(39, 15, 1, white)
  star(17 + f, 32 - f, 4 - (f % 3), white)
  star(58, 51, 2 + (f % 3), gold[3])
}

const portraits = [interview, committee, hourglass, reaper, audit, tribunal, paradigm, nobel]
export function boss_monolith(b: Brush, k: number, f: number) {
  local(b, 0, Math.round(lift[f] / 2), () => portraits[k - 40](b, f))
}
