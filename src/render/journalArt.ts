import { type Brush, white, hot, ink, steel, amber, ruby, iris, ice, gold, mint } from './ink'
import { sides, lift, local, glare, fangs, fountain, royal } from './monsters'

export function coverPalette(k: number) {
  return k === 50
    ? steel
    : k <= 52
      ? amber
      : k <= 56
        ? iris
        : k === 59
          ? mint
          : k === 60
            ? royal
            : k === 62
              ? gold
              : ruby
}

// Paper folds form a bat wing. The inner edges trail the moving wingtip.
function pleats(b: Brush, f: number, p: string[]) {
  const { poly, line } = b
  const y = [12, 6, 3, 9, 18, 26, 30, 22][f]
  for (const d of sides)
    local(
      b,
      32,
      0,
      () => {
        poly(ink, 7, 29, 17, y + 3, 29, y, 27, y + 17, 21, y + 15, 18, y + 22, 13, y + 20, 9, 43)
        poly(p[2], 9, 29, 17, y + 4, 28, y + 1, 26, y + 15, 21, y + 13, 18, y + 20, 13, y + 18, 9, 41)
        poly(white, 9, 29, 17, y + 4, 28, y + 1, 21, y + 12)
        poly(steel[1], 9, 30, 25, y + 5, 21, y + 13, 18, y + 19)
        poly(steel[3], 10, 30, 21, y + 11, 18, y + 18)
        line(9, 28, 17, y + 4, p[1], 2)
        line(19, y + 6, 25, y + 4, ruby[2])
        line(21, y + 8, 24, y + 7, ruby[2])
        line(10, 34, 16, y + 18, p[0])
      },
      d,
    )
}

function deadline(b: Brush, f: number) {
  const { poly, line, disc, box, cut, star } = b
  local(b, 0, lift[f], () => {
    // Nose of the paper jet, folded back edge, and twin vapour trails.
    for (let i = 0; i < 3; i++) {
      const x = 31 + i * 11,
        y = 16 + i * 8
      line(x, y, x + 6 + (f % 3), y - 9, amber[1], 2)
      line(x + 4, y - 4, x + 9, y - 11, gold[3])
    }
    poly(ink, 4, 58, 17, 6, 32, 20, 57, 29, 31, 39, 22, 52, 19, 45)
    poly(amber[2], 5, 56, 18, 8, 31, 21, 54, 29, 29, 38, 22, 50, 19, 43)
    poly(white, 6, 54, 18, 9, 24, 23)
    poly(amber[0], 6, 54, 24, 23, 31, 20, 22, 48, 19, 42)
    poly(steel[2], 6, 54, 28, 20, 54, 29)
    poly(white, 6, 54, 33, 25, 54, 29)
    for (let i = 0; i < 3; i++) line(16 + i, 19 + i * 4, 20 + i, 23 + i * 3, hot, 2)
    line(15, 39, 26, 22, gold[2], 2)
    line(19, 44, 29, 35, hot, 2)
    cut(16, 29, 20, 8, ink, 3)
    glare(b, 25, 32, 5, gold[2])
    // Stopwatch crown, minute ticks and a sweeping second hand.
    b.shade(36, 4, 10, 6, steel)
    for (const d of sides) line(41 + 8 * d, 10, 41 + 11 * d, 7, ruby[2], 3)
    disc(41, 19, 13, ink)
    disc(41, 19, 12, ruby[1])
    disc(41, 18, 11, hot)
    disc(41, 18, 9, white)
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * i) / 6
      box(40 + Math.cos(a) * 7, 17 + Math.sin(a) * 7, 2, 2, amber[0])
    }
    const a = (f * Math.PI) / 4
    line(41, 18, 37, 16, ink, 2)
    line(41, 18, 41 + 6 * Math.sin(a), 18 - 6 * Math.cos(a), hot, 2)
    disc(41, 18, 2, ink)
    star(34, 10, 1 + (f % 3), white)
    fountain(b, 36, 48, 14)
  })
}

export function paper_bat(b: Brush, k: number, f: number) {
  if (k === 51) return deadline(b, f)
  const { box, cut, poly, label, line, disc } = b
  const p = coverPalette(k)
  pleats(b, f, p)
  local(b, 0, lift[f], () => {
    poly(ink, 18, 12, 38, 12, 46, 20, 46, 51, 39, 49, 34, 54, 27, 51, 18, 54)
    poly(p[1], 19, 13, 38, 13, 45, 20, 45, 50, 39, 48, 34, 53, 27, 50, 19, 52)
    poly(white, 20, 14, 37, 14, 44, 21, 44, 48, 39, 46, 34, 51, 27, 48, 20, 50)
    box(21, 15, 2, 33, p[2])
    box(24, 15, 13, 6, p[2])
    label(k === 50 ? 'KCI' : 'P', 25, 15, ink)
    poly(steel[1], 37, 14, 37, 22, 44, 22)
    poly(steel[3], 38, 15, 38, 20, 43, 20)
    for (let i = 0; i < 7; i++) box(25, 23 + 3 * i, 15 - (i % 3) * 2, 1, steel[1])
    line(23, 24, 39, 22, hot, 2)
    cut(20, 26, 24, 10, ink, 4)
    glare(b, 32, 29, 6, hot)
    fangs(b, 24, 33, 4, k === 52 ? 5 : 3)
    line(24, 41, 32, 43, hot, 2)
    line(31, 43, 41, 37, hot, 2)
    if (k === 52) {
      disc(24, 45, 6, amber[0])
      disc(24, 44, 5, amber[2])
      label('+', 23, 42, white)
    }
    fountain(b, 43 + lift[f], 52, 14)
    disc(42 + lift[f], 54 + (f % 3), 1, hot)
  })
}

// Accessories follow an elliptical path. Render the far arc before the cover
// and the near arc after it. Blades rotate tangentially rather than sliding.
function satellite(b: Brush, k: number, f: number, front: boolean) {
  const { poly, line, box, cut, disc } = b
  const count = k === 59 ? 3 : 2
  for (let i = 0; i < count; i++) {
    const a = Math.PI * 2 * (f / 8 + i / count) + (k === 59 ? 0 : 0.24)
    if (Math.sin(a) >= 0 !== front) continue
    const x = Math.round(31.5 + (k === 59 ? 23 : 25) * Math.cos(a)),
      y = Math.round(31.5 + (k === 59 ? 22 : 26) * Math.sin(a))
    if (k === 59) {
      local(b, x, y, () => {
        for (let h = 2; h >= 0; h--) {
          cut(-8 + h, -9 + h, 14, 15, ink)
          box(-7 + h, -8 + h, 12, 13, h ? steel[2] : white)
        }
        box(-6, -7, 11, 2, mint[1])
        for (let t = 0; t < 3; t++) box(-5 + t * 3, 1 - t * 2, 2, 3 + t * 2, [ruby, ice, mint][t][2])
        line(-5, 3, 3, 3, steel[1])
        line(2, -3, 4, -1, hot)
      })
      continue
    }
    const s = Math.sin(a),
      c = Math.cos(a)
    const point = (u: number, v: number) => [x + Math.round(-s * u + c * v), y + Math.round(c * u + s * v)]
    const shape = (color: string, ...coords: number[]) => {
      const pts: number[] = []
      for (let j = 0; j < coords.length; j += 2) pts.push(...point(coords[j], coords[j + 1]))
      poly(color, ...pts)
    }
    if (k === 60) {
      shape(ink, -13, -4, -6, 3, 0, 5, 13, -1, 2, -1, -7, -5)
      shape(royal[1], -12, -4, -6, 2, 0, 4, 12, -1, 2, -1, -6, -4)
      shape(ice[2], -11, -3, -5, 2, 0, 4, 12, -1, 2, 0, -6, -3)
      shape(ice[3], -9, -2, -5, 2, 0, 3, 11, -1, 1, 1)
      shape(royal[2], -12, -7, -7, -6, -4, -4)
      shape(white, -3, -6, 1, -5, 5, -3)
    } else {
      // Red lacquer, cap band, chisel edge and breather hole.
      shape(ink, -12, -3, 1, -3, 5, -5, 13, 0, 5, 4, -12, 3)
      shape(ruby[1], -10, -2, 2, -2, 2, 2, -10, 2)
      shape('#ff2445', -10, -1, 2, -1, 2, 2, -10, 2)
      shape(white, -9, 1, -5, 1, -4, 2, -9, 2)
      shape(gold[2], -8, -2, -7, -2, -7, 2, -8, 2)
      shape(gold[2], 2, -3, 6, -3, 12, 0, 6, 3, 2, 2)
      shape(white, 3, 1, 6, 3, 11, 0, 6, 0)
      const [u, v] = point(6, 0),
        [q, w] = point(10, 0)
      line(u, v, q, w, ink)
      disc(u, v, 1, ink)
    }
  }
}

function mimic(b: Brush, k: number, f: number, p: string[]) {
  const { poly, box, line, cut, label, disc, shade } = b
  const bite = [1, 3, 5, 6, 6, 5, 3, 0][f]
  local(b, 0, lift[f], () => {
    // Spellbook opens along its fore-edge. Fangs part, tongue unrolls.
    for (const d of sides)
      local(
        b,
        32,
        30,
        () => {
          const tip = k === 57 ? -22 : -16 + lift[f] * d
          poly(p[0], 13, -9, 26, tip, 24, 1, 18, 8)
          poly(p[2], 13, -8, 25, tip, 21, -2, 15, 4)
          line(16, -8, 25, tip, p[3])
          if (k === 58) {
            line(16, -4, 27, -7, white, 3)
            line(25, -11, 29, -7, white, 2)
            line(29, -7, 25, -3, white, 2)
          }
        },
        d,
      )
    cut(12, 23, 40, 25 + Math.floor(bite / 2), ink, 4)
    cut(16, 27, 32, 19, ruby[0], 5)
    cut(18, 26, 28, 15, ink, 4)
    const bottom = 40 + Math.floor(bite / 2)
    shade(12, bottom, 41, 10, p, 2)
    box(15, bottom + 1, 34, 4, white)
    box(16, bottom + 3, 30, 1, steel[2])
    fangs(b, 16, bottom, 8, 5, true)
    const dx = lift[(f + 2) % 8]
    poly(ruby[1], 26, 38, 36, 38, 37 + dx, 48 + bite, 31 + dx, 51 + bite, 27 + dx, 48 + bite)
    line(29, 39, 30 + dx, 47 + bite, hot, 3)
    line(32, 39, 33 + dx, 45 + bite, ruby[0])
    local(b, 0, 3 - bite, () => {
      cut(11, 12, 42, 21, ink, 3)
      shade(12, 13, 40, 16, p, 2)
      box(14, 28, 35, 4, white)
      box(14, 30, 33, 1, steel[2])
      fangs(b, 16, 31, 8, 5)
      box(14, 14, 2, 12, gold[2])
      box(47, 14, 2, 12, gold[2])
      box(18, 15, 28, 1, p[3])
      cut(17, 18, 30, 9, ink, 3)
      glare(b, 31, 21, 8, hot, 2)
      for (const x of [16, 42]) line(x, 15, x + 4, 18, p[0], 2)
      cut(25, 9, 15, 9, p[0])
      label(['P', 'NC', 'M', 'B', 'X', 'T'][k - 53], k === 54 ? 29 : 31, 11, p[3])
    })
    if (k === 53)
      for (const d of sides) {
        disc(32 + d * 16, 9 + lift[f] * d, 4, iris[0])
        label('?', 31 + d * 16, 7 + lift[f] * d, white)
      }
    if (k === 54) {
      disc(13, 43, 8, gold[1])
      disc(13, 42, 6, gold[2])
      label('G', 12, 40, gold[0])
    }
    if (k === 55) {
      cut(6, 34, 13, 11, ink)
      label('</>', 7, 37, mint[2])
    }
    if (k === 56)
      for (const x of [10, 47]) {
        shade(x, 38, 8, 13, mint)
        box(x + 1, 37, 6, 4, white)
        box(x + 2, 44, 4, 1, white)
        box(x + 3, 42, 2, 5, white)
      }
    if (k === 57) for (let i = 0; i < 3; i++) line(4, 10 + i * 6, 10 + i * 2, 15 + i * 6, ruby[3], 2)
    fountain(b, 39 + lift[f], 53, 17)
  })
}

function armored(b: Brush, k: number, f: number, p: string[], joint: boolean) {
  const { box, line, poly, cut, shade, diamond, label, star } = b
  const trim = joint || k === 62 ? gold : p
  satellite(b, k, f, false)
  local(b, 0, lift[f], () => {
    for (const d of sides)
      local(
        b,
        32,
        0,
        () => {
          // Floating spaulders bound like books, raised corners and plated fists.
          const swing = lift[(f + 2) % 8] * d
          const tip = k === 60 ? 7 : k === 61 ? 10 : 14
          poly(p[0], 10, 25, 18, 14, 23, tip + swing, 22, 24, 20, 31)
          poly(trim[2], 12, 24, 18, 16, 22, tip + 1 + swing, 20, 23, 17, 26)
          line(16, 23, 21, tip + 4 + swing, trim[3], 2)
          local(b, 15, 26 + swing, () => {
            cut(-3, -4, 13, 15, ink, 2)
            shade(-2, -3, 11, 13, p, 2)
            box(-1, 4, 9, 4, white)
            box(1, 6, 7, 1, steel[1])
            line(1, 7, 6, 5, ruby[2])
            box(0, -2, 2, 6, trim[3])
            box(2, 1, 6, 1, trim[0])
            cut(-3, 12, 12, 12, ink, 3)
            shade(-2, 13, 10, 10, p, 2)
            for (let i = 0; i < 3; i++) box(i * 3 - 1, 17, 1, 4, trim[0])
            shade(-5, 15, 5, 7, trim)
          })
        },
        d,
      )
    poly(ink, 16, 17, 48, 17, 48, 40, 43, 50, 32, 55, 21, 50, 16, 40)
    poly(p[0], 17, 19, 47, 19, 47, 40, 42, 49, 32, 54, 22, 49, 17, 40)
    for (const d of sides)
      local(
        b,
        32,
        0,
        () => {
          poly(p[1], 1, 42, 14, 35, 12, 47, 2, 54)
          line(2, 48, 12, 42, trim[3], 2)
          line(3, 52, 10, 48, trim[2])
          box(14, 24, 2, 17, trim[2])
        },
        d,
      )
    // Hinged cover helmet and a recessed row of double fangs.
    const bite = Math.abs(lift[f])
    cut(17, 15, 31, 22, p[2], 4)
    box(19, 17, 26, 4, p[1])
    cut(18, 23, 29, 19, ink, 4)
    for (const d of sides)
      local(
        b,
        32,
        0,
        () => {
          poly(trim[1], 2, 24, 12, 16, 14, 21, 4, 27)
          line(4, 25, 13, 18, trim[3], 2)
        },
        d,
      )
    glare(b, 31, 27, 7, k === 60 ? ice[2] : hot, 2)
    box(21, 33, 22, 1, ruby[0])
    fangs(b, 22, 33, 5, 4)
    fangs(b, 24, 39 + bite, 4, 3, true)
    box(22, 40 + bite, 21, 2, steel[3])
    line(22, 41 + bite, 41, 41 + bite, steel[2])
    diamond(32, 47, 5, trim[0])
    diamond(32, 46, 4, trim[2])
    star(32, 46, 2, white)
    // Crests remain faction-coloured during the gold rush.
    for (const d of sides)
      local(
        b,
        32,
        0,
        () => {
          poly(trim[1], 5, 14, 15, 5, 13, 17, 6, 19)
          poly(trim[3], 6, 14, 14, 6, 11, 14)
        },
        d,
      )
    diamond(32, 14, 10, ink)
    diamond(32, 14, 9, trim[2])
    diamond(32, 14, 7, p[0])
    if (k === 62) {
      box(27, 12, 11, 4, white)
      box(30, 9, 5, 11, white)
    } else if (k === 61) {
      box(28, 10, 2, 9, white)
      box(35, 10, 2, 9, white)
      line(29, 10, 34, 17, white, 2)
    } else label(k === 59 ? 'C' : 'S', 29, 9, white, 2)
  })
  satellite(b, k, f, true)
}

export function journal_mimic_golem(b: Brush, k: number, f: number, joint: boolean) {
  const palette = coverPalette(k)
  if (k < 59) mimic(b, k, f, palette)
  else armored(b, k, f, palette, joint)
}
