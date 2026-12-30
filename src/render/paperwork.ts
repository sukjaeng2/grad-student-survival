import { type Brush, ink, steel, gold, white, ice, hot, mint, ruby, amber, iris, coal } from './ink'
import { lift, sides, stride, local, glare, glove, feet, acid, fangs, wings } from './monsters'

// Two hand-pixeled Hangul glyphs so the seal stays sharp without a font.
function rejected(b: Brush, x: number, y: number) {
  const stamp = [
    '100101001111001',
    '111101000001001',
    '100101100001111',
    '111101001111001',
    '000001001000001',
    '010000001000111',
    '010000001000001',
    '011111001111001',
  ]
  b.box(x - 2, y - 2, 19, 12, '#d42347')
  b.box(x - 1, y - 1, 17, 10, white)
  stamp.forEach((row, i) =>
    [...row].forEach((bit, j) => {
      if (bit === '1') b.dot(x + j, y + i, '#bd1c3b')
    }),
  )
}

function message(b: Brush, f: number) {
  const { box, cut, poly, line, disc, dot } = b
  for (const d of sides) {
    const s = stride[f] * d
    const x = 19 + 6 * d + s * 2,
      y = 30 - Math.max(0, d * lift[f] * 2)
    line(17 + 4 * d, 21, x - 2, y, ink, 5)
    line(18 + 4 * d, 21, x - 1, y, amber[1], 3)
    cut(x - 3, y, 10, 6, ink, 2)
    cut(x - 2, y, 8, 4, hot)
    box(x - 2, y + 3, 9, 2, white)
  }
  local(b, 0, 1 - Math.abs(lift[f]), () => {
    for (let i = 0; i < 3; i++) box(2 + ((i + f) % 3), 11 + i * 4, 7 - i, 1, gold[2])
    cut(6, 6, 28, 19, amber[0], 7)
    cut(6, 6, 27, 17, '#ffda27', 6)
    poly(amber[1], 12, 20, 10, 29, 21, 22)
    poly('#ffda27', 13, 19, 11, 27, 21, 20)
    line(10, 9, 14, 7, gold[3], 2)
    box(14, 7, 9, 1, white)
    cut(11, 12, 17, 7, ink, 3)
    glare(b, 19, 14, 4, gold[2])
    // Unread ping with a real numeral rather than an exclamation mark.
    disc(30, 9, 8, f % 4 < 2 ? '#ff8482' : gold[3])
    disc(30, 9, 7, '#dc183c')
    disc(30, 8, 6, '#ff3448')
    box(29, 4, 3, 10, white)
    box(27, 6, 3, 2, white)
    box(27, 12, 7, 2, white)
    dot(25, 6, white)
  })
}

function toxicStar(b: Brush, f: number) {
  const { poly, box, disc, line, dot } = b
  for (const d of sides)
    for (let i = 0; i < 4; i++) {
      const h = (f * 2 + i * 6 + (d > 0 ? 4 : 0)) % 24,
        x = 19 + d * (13 + Math.round(2 * Math.cos(h * 0.4)))
      disc(x, 29 - h, h > 16 ? 2 : 3, acid[1])
      disc(x, 28 - h, h > 16 ? 1 : 2, acid[2])
      dot(x, 27 - h, acid[3])
    }
  local(b, 0, lift[f], () => {
    poly(amber[1], 19, 4, 24, 14, 36, 15, 28, 23, 30, 35, 19, 30, 8, 35, 10, 23, 2, 15, 14, 14)
    poly(gold[2], 19, 4, 24, 14, 35, 15, 26, 22, 29, 32, 19, 27, 10, 32, 12, 22, 3, 15, 15, 14)
    poly(gold[3], 4, 15, 16, 14, 19, 5, 18, 18)
    poly(amber[2], 30, 17, 23, 22, 28, 31, 18, 25)
    cutScar()
    glare(b, 19, 18, 6, hot)
    b.cut(14, 22, 11, 5, ink, 2)
    fangs(b, 15, 22, 2, 2)
    box(17, 26, 2, 4, acid[2])
    disc(18, 31 + (f % 2), 1, acid[2])
    function cutScar() {
      const pts = [
        [22, 9],
        [17, 15],
        [21, 16],
        [18, 21],
        [22, 25],
        [20, 29],
      ]
      for (let i = 1; i < pts.length; i++) {
        const [x, y] = pts[i - 1],
          [u, v] = pts[i]
        line(x, y, u, v, ink, 2)
        line(x - 1, y, u - 1, v, ruby[1])
      }
      poly(amber[2], 23, 5, 26, 10, 23, 11)
    }
  })
}

function tower(b: Brush, k: number, f: number) {
  const { box, cut, line, shade, label, poly } = b
  const p = k === 3 ? iris : k === 20 ? mint : ruby
  feet(b, 19, 28, f, steel)
  for (const d of sides) glove(b, 19 + 15 * d, 22 + d * lift[f], p, d)
  local(b, 0, 1 - Math.abs(lift[f]), () => {
    for (let i = 0; i < 4; i++) {
      const x = 7 + (i % 2) * 2 + Math.round((i - 1) * lift[f] * 0.45),
        y = 24 - 6 * i
      cut(x - 1, y - 1, 25, 9, ink)
      shade(x, y, 23, 7, p)
      box(x + 4, y + 1, 18, 4, white)
      box(x + 6, y + 3, 14 - i * 2, 1, steel[2])
      box(x + 1, y + 1, 2, 3, p[3])
    }
    cut(10, 11, 19, 7, ink, 2)
    glare(b, 19, 13, 5)
    if (k === 23) {
      rejected(b, 12, 20)
      // Torn receipt ends on either side of the files.
      for (const d of sides)
        local(
          b,
          19 + 13 * d,
          9 - lift[f] * d,
          () => {
            poly(white, 0, 0, 4, 2, 4, 8, 2, 6, 0, 8)
            box(1, 3, 3, 1, steel[2])
            box(1, 5, 2, 1, steel[2])
          },
          d,
        )
    } else if (k === 3) {
      poly(ink, 3, 6, 18, 2, 35, 6, 18, 10)
      line(5, 6, 18, 2, iris[2])
      line(18, 2, 33, 6, iris[2])
      line(19, 5, 33, 7, gold[2])
      box(33, 7, 1, 7, gold[2])
      box(32, 13, 3, 3, gold[3])
    } else {
      line(21, 24, 30, 32, ink, 5)
      line(22, 24, 31, 32, amber[2], 3)
      b.disc(19, 22, 7, mint[0])
      b.disc(19, 22, 5, ice[3])
      label('G', 18, 20, mint[0])
    }
  })
}

function documentMimic(b: Brush, k: number, f: number) {
  const { box, cut, shade, label, poly } = b
  const p = k === 7 ? iris : k === 12 ? ruby : k === 36 ? mint : amber
  const small = k >= 34
  if (small) wings(b, 19, 18, 4, f, p)
  else feet(b, 19, 28, f, p)
  local(b, 0, small ? lift[f] : Math.abs(lift[f]) - 1, () => {
    cut(8, 6, 24, 25, ink, 2)
    shade(9, 7, 22, 23, p, 2)
    box(11, 9, 17, 18, white)
    if (k === 12) {
      box(9, 7, 21, 6, hot)
      for (const x of [12, 23]) shade(x, 3, 4, 7, steel)
      label('+1', 16, 21, ruby[1])
    } else {
      cut(13, 5, 13, 6, p[0])
      box(14, 6, 11, 2, p[3])
      box(12, 12, 11, 1, steel[1])
      if (k === 36) {
        for (let i = 0; i < 3; i++) box(13 + i * 5, 24 - i * 2, 4, 3 + i * 2, [hot, amber[2], mint[1]][i])
      } else {
        label(k === 7 ? 'A' : '!', 13, 21, p[1])
        for (let i = 0; i < 3; i++) box(18, 21 + i * 2, 8 - i, 1, steel[2])
      }
    }
    cut(10, 14, 19, 7, ink, 2)
    glare(b, 19, 16, 5, p[2])
    poly(steel[2], 24, 27, 28, 23, 28, 27)
    if (!small) for (const d of sides) glove(b, 19 + d * 14, 22 + d * lift[f], p, d)
  })
}

export function ui_doc_golem(b: Brush, k: number, f: number) {
  const { box, line, cut, shade, disc, label, star, poly } = b
  switch (k) {
    case 1:
      return message(b, f)
    case 3:
    case 20:
    case 23:
      return tower(b, k, f)
    case 7:
    case 12:
    case 34:
    case 36:
      return documentMimic(b, k, f)
    case 18:
      return toxicStar(b, f)
    case 13:
    case 14:
    case 15: {
      const cash = k === 13,
        p = cash ? mint : k === 14 ? ruby : ice
      wings(b, 19, 17, 5, f, p)
      local(b, 0, lift[f], () => {
        cut(7, 11, 25, 19, ink, 2)
        shade(8, 12, 23, 16, p)
        if (cash) {
          box(10, 14, 18, 11, mint[0])
          disc(19, 19, 8, gold[1])
          disc(19, 18, 7, gold[2])
          label('G', 18, 13, gold[0])
          poly(hot, 15, 29, 23, 29, 19, 34)
        } else {
          poly(white, 9, 13, 29, 13, 19, 21)
          for (const d of sides) line(19, 22, 19 + d * 10, 14, p[0])
          if (k === 15) {
            disc(28, 11, 6, hot)
            label('X', 27, 9, white)
          } else {
            line(13, 7, 23, 7, gold[2], 2)
            line(23, 7, 29, 12, gold[2], 2)
            for (const d of sides) line(12, 7, 17, 7 + d * 4, gold[3], 2)
          }
        }
        cut(11, 18, 17, 7, ink, 2)
        glare(b, 19, 20, 4, p[2])
      })
      break
    }
    case 21: {
      feet(b, 19, 28, f, ruby)
      line(20, 13, 25, 6, amber[1], 3)
      star(26, 6, 2 + (f % 3), gold[2])
      shade(14, 8, 11, 7, steel)
      disc(19, 22, 12, steel[0])
      disc(18, 21, 10, steel[1])
      disc(14, 16, 3, steel[2])
      cut(10, 18, 19, 7, ink, 2)
      glare(b, 19, 20, 5)
      cut(15, 25, 9, 7, ruby[1])
      label('F', 18, 26, white)
      for (const d of sides) glove(b, 19 + d * 13, 25 - d * lift[f], ruby, d)
      break
    }
    case 29: {
      // red-boxed micrograph under a living loupe
      local(b, 0, lift[f], () => {
        shade(4, 6, 23, 25, steel)
        box(6, 8, 17, 19, white)
        for (let i = 0; i < 6; i++) box(8, 10 + i * 3, 9 + ((i * 7) % 5), 2, steel[1])
        box(7, 11, 12, 9, hot)
        box(9, 13, 8, 5, coal)
        line(24, 23, 32, 31, ink, 5)
        line(25, 23, 33, 31, ruby[2], 3)
        disc(21, 18, 11, ruby[0])
        disc(21, 17, 10, hot)
        disc(21, 17, 8, ice[3])
        const gaze = Math.round(stride[f] * 0.65)
        disc(21 + gaze, 17, 6, iris[1])
        disc(21 + gaze, 17, 4, ink)
        disc(19 + gaze, 15, 1, white)
        for (let i = -1; i <= 1; i++) line(21 + i * 5, 9, 21 + i * 7, 5, ruby[2], 2)
      })
      break
    }
    case 32:
      feet(b, 19, 28, f, ruby)
      shade(7, 17, 25, 14, ruby, 3)
      cut(10, 17, 19, 6, ink, 2)
      glare(b, 19, 19, 5)
      disc(19, 26, 4, white)
      disc(19, 26, 2, ruby[1])
      local(b, 0, lift[f], () => {
        shade(5, 7, 29, 8, ruby, 3)
        for (const d of sides) {
          shade(15 + d * 12, 10, 8, 8, ruby, 2)
          star(19 + d * 14, 6, 1 + (f % 3), gold[2])
        }
      })
      break
    default:
      throw new RangeError('Unknown paperwork monster ' + k)
  }
}
