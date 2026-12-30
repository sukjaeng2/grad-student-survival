import { type Brush, ink, steel, ruby, ice, mint, gold, hot, white, amber, iris, rose } from './ink'
import { acid, sides, local, lift, glare, feet, glove, spark, fangs } from './monsters'

function canister(b: Brush, f: number) {
  const { cut, box, line, shade, label, dot, disc } = b
  feet(b, 19, 28, f, amber, 7)
  local(b, 0, Math.abs(lift[f]) - 1, () => {
    // Molded hand hold, ridged screw top and the overfilled spout.
    cut(15, 3, 15, 10, ink, 3)
    shade(16, 4, 13, 8, amber, 2)
    cut(19, 6, 7, 5, ink)
    cut(8, 4, 9, 6, ruby[0])
    box(8, 4, 9, 4, hot)
    for (let i = 9; i <= 16; i += 2) box(i, 4, 1, 3, ruby[3])
    cut(6, 8, 26, 23, ink, 4)
    shade(7, 9, 24, 21, amber, 3)
    for (const y of [11, 26]) {
      box(6, y, 26, 2, amber[0])
      box(6, y, 25, 1, amber[3])
    }
    cut(9, 13, 19, 6, ink, 2)
    glare(b, 18, 15, 5, gold[2])
    cut(11, 20, 15, 8, white)
    label('25L', 13, 21, amber[0])
    for (const d of sides) {
      const x = 19 + d * 15,
        y = 21 + d * lift[f]
      line(x - 2, 17, x - 2, y, steel[0], 4)
      glove(b, x, y, steel, d)
    }
    box(28, 10, 8, 5, amber[0])
    box(29, 10, 7, 3, amber[3])
    box(33, 11, 3, 5, acid[1])
    dot(34, 13, white)
    disc(35, 16 + (f % 4) * 2, 1, acid[2])
  })
}

function petri(b: Brush, f: number) {
  const { box, disc, cut, dot, line, star } = b
  disc(19, 27, 17, ice[0], 0, 0.44)
  cut(2, 20, 35, 10, ice[1], 2)
  disc(19, 26, 17, ice[3], 16, 0.43)
  disc(19, 22, 17, ice[3], 0, 0.42)
  disc(19, 22, 15, mint[0], 0, 0.38)
  disc(19, 22, 14, acid[1], 0, 0.33)
  for (const x of [4, 6, 28, 32, 34]) box(x, 25, 1, 4, ice[3])
  // A wobbling three-lobed colony spills over the glass rim.
  const y = 16 + lift[f]
  disc(12, 18, 7, acid[1])
  disc(26, 17 - lift[f], 6, acid[1])
  disc(18, y - 1, 10, acid[1])
  disc(17, y - 2, 8, acid[2])
  disc(25, 17 - lift[f], 5, acid[2])
  disc(12, 18, 6, acid[2])
  cut(10, 15, 18, 9, acid[2], 3)
  disc(13, y - 6, 2, acid[3])
  box(14, y - 8, 4, 2, white)
  disc(26, y - 1, 1, white)
  glare(b, 18, y, 4, rose[2])
  cut(16, y + 4, 6, 3, ink)
  box(17, y + 4, 2, 1, white)
  for (const [x, h] of [
    [9, 4],
    [13, 1],
    [26, 6],
    [30, 2],
  ]) {
    const H = h + lift[(f + x) % 8]
    cut(x - 1, 23, 4, 6 + H, acid[1])
    box(x - 1, 23, 3, 4 + H, acid[2])
    dot(x, 25, white)
  }
  for (const x of [5, 29, 34]) {
    const h = 13 - ((x + f * 2) % 11)
    disc(x, h, 1 + (x % 2), acid[1])
    dot(x, h - 1, white)
  }
  line(15, 28, 22, 28, ice[3])
  star(7, 23, f % 3, white)
}

function drone(b: Brush, f: number, mining: boolean) {
  const { box, disc, line, cut, shade, poly } = b,
    p = mining ? mint : ice
  const y = lift[f]
  local(b, 0, y, () => {
    for (const d of sides)
      local(
        b,
        19 + 12 * d,
        10,
        () => {
          line(-5, 6, 0, 0, steel[1], 3)
          const length = [6, 4, 1, 4][f % 4]
          box(-length, -2, length * 2 + 1, 2, p[3])
          shade(-2, -1, 6, 6, steel)
          poly(p[0], -3, 15, 4, 15, 1, 23 + (f % 2))
          poly(p[2], -2, 15, 3, 15, 1, 21 - (f % 2))
          box(0, 16, 2, 3, white)
        },
        d,
      )
    for (let i = 9; i <= 28; i += 2) box(i, 25, 1, 4, gold[2])
    cut(4, 12, 31, 15, ink, 3)
    shade(5, 13, 29, 13, p, 2)
    for (const x of [12, 26]) {
      disc(x, 19, 6, ink)
      disc(x, 19, 5, steel[1], 4)
      for (let i = 0; i < 4; i++) {
        const a = ((i + f / 8) * Math.PI) / 2
        line(x - 1, 18, x - 1 + 4 * Math.cos(a), 18 + 4 * Math.sin(a), steel[2], 2)
      }
      disc(x, 19, 2, p[1])
      box(x - 1, 18, 2, 2, white)
    }
    cut(12, 18, 15, 6, ink, 2)
    glare(b, 19, 20, 4, hot)
    if (mining) {
      line(15, 15, 23, 5, amber[0], 3)
      line(15, 15, 23, 5, gold[2])
      poly(steel[2], 16, 3, 22, 4, 27, 9, 28, 13, 24, 9, 20, 6)
      line(16, 3, 22, 4, white)
      disc(9, 29, 4, gold[1])
      disc(9, 28, 3, gold[2])
      box(8, 26, 2, 4, gold[3])
    } else {
      spark(b, 18, 9, f)
      spark(b, f < 4 ? 4 : 34, 23, f, amber)
    }
  })
}

function freezer(b: Brush, f: number, blackout: boolean) {
  const { box, line, cut, shade, label, dot, poly } = b,
    p = blackout ? steel : ice
  for (const d of sides)
    local(
      b,
      19 + 10 * d,
      30,
      () => {
        cut(-5, -4, 11, 11, ink, 3)
        for (let y = -2; y <= 4; y += 2) box(-4 + ((y + f) % 2), y, 8, 1, steel[2])
      },
      d,
    )
  local(b, 0, -(f % 2), () => {
    cut(7, 5, 25, 27, ink, 3)
    shade(8, 6, 23, 25, p, 2)
    cut(14, 2, 11, 5, ruby[0], 2)
    box(16, 2, 7, 3, f % 4 < 2 ? hot : ruby[3])
    box(15 + f, 2, 2, 2, white)
    for (const d of sides) {
      const x = 19 + d * 15
      cut(x - 3, 14, 7, 14, ink, 2)
      shade(x - 2, 15, 5, 12, steel)
      for (let i = 0; i < 3; i++) box(x - 2, 17 + i * 3, 4, 1, p[3])
      line(19 + d * 9, 3, 19 + d * (12 + (f % 2)), 2, hot, 2)
    }
    cut(9, 7, 21, 7, ink)
    label('-68', 10, 8, ruby[2])
    box(22, 8, 2, 2, ruby[3])
    label('C', 25, 8, ruby[3])
    cut(10, 15, 19, 7, ink, 2)
    glare(b, 19, 17, 5, f % 4 < 2 ? hot : '#ff2040')
    for (const x of [12, 22]) box(x, 19, 5, 1, ruby[1])
    box(11, 24, 17, 5, p[0])
    for (let x = 12; x < 28; x += 3) box(x, 24, 1, 4, steel[2])
    for (let x = 10; x <= 29; x += 4) poly(ice[3], x, 22, x + 2, 22, x + 1, 23 + (x % 3))
    box(8, 14, 2, 8, white)
    dot(28, 29, hot)
    if (blackout) {
      line(7, 28, 3, 22, ink, 3)
      box(2, 19, 4, 5, steel[2])
      box(2, 17, 1, 2, white)
      box(5, 17, 1, 2, white)
      spark(b, 26, 26, f)
    }
  })
}

function vial(b: Brush, f: number, spent: boolean) {
  const { poly, box, cut, disc, line, label } = b,
    p = spent ? mint : rose
  local(b, spent ? -3 : 0, lift[f], () => {
    cut(14, 6, 11, 16, ice[3], 2)
    box(16, 9, 7, 8, ice[0])
    box(18, 9, 4, 8, ice[2])
    b.shade(13, 5, 13, 6, p)
    poly(ice[3], 14, 14, 24, 14, 32, 28, 29, 33, 9, 33, 6, 28)
    poly(p[0], 15, 17, 23, 17, 30, 28, 28, 31, 10, 31, 8, 28)
    poly(p[2], 12, 21 - lift[f], 26, 20 + lift[f], 29, 28, 27, 30, 11, 30, 9, 28)
    line(10, 24, 13, 19, white, 2)
    glare(b, 19, 23, 4, gold[2])
    box(17, 27, 5, 2, ink)
    for (const x of [10, 27, 30]) disc(x, 16 - ((x + f) % 10), 1, p[3])
    if (!spent) {
      label('?', 5, 7, white, 2)
      label('?', 29, 5, p[3])
    }
  })
  if (spent)
    for (let i = 0; i < 2; i++) {
      const y = 28 - ((i * 7 + f) % 14)
      disc(31, y, 5, gold[0])
      disc(31, y, 4, gold[2])
      label('G', 30, y - 2, gold[0])
    }
}

export function lab_object(b: Brush, k: number, f: number) {
  const { box, disc, line, cut, shade, star, label, poly } = b
  switch (k) {
    case 0:
      return canister(b, f)
    case 4:
      return petri(b, f)
    case 5:
    case 22:
      return drone(b, f, k === 22)
    case 6:
    case 19:
      return vial(b, f, k === 19)
    case 10:
    case 26:
      return freezer(b, f, k === 26)
    case 2: {
      // possessed padlock
      feet(b, 19, 28, f, steel)
      const y = 11 + Math.abs(lift[f])
      disc(19, y, 9, steel[0], 4)
      disc(19, y, 8, steel[3], 5)
      disc(19, y + 1, 7, ice[1], 5)
      shade(6, 14, 27, 17, ice, 3)
      cut(9, 16, 20, 7, ice[0], 2)
      glare(b, 19, 18, 5, ice[2])
      disc(19, 25, 2, ink)
      box(18, 26, 3, 4, ink)
      for (const d of sides) glove(b, 19 + d * 15, 24 + d * lift[f], steel, d)
      star(12 + f, 6, 2, white)
      break
    }
    case 11: // two glitching dice
      for (let i = 1; i >= 0; i--)
        local(b, 4 + 10 * i, 13 - 8 * i + lift[f] * (i ? 1 : -1), () => {
          shade(0, 0, 21, 21, i ? iris : ice, 3)
          for (const x of [4, 15]) for (const y of [4, 15]) disc(x, y, 2, i ? iris[0] : ice[0])
          cut(2, 7, 16, 6, ink)
          glare(b, 9, 9, 4, hot)
          box(-1 + f, 12, 16, 1, i ? mint[3] : rose[2])
          box(3, 5, 12 + f, 1, ice[3])
        })
      break
    case 28: // rocket
      local(b, 0, lift[f], () => {
        poly(ruby[2], 10, 15, 19, 14, 25, 21, 24, 30, 17, 28, 12, 22, 5, 21)
        poly(amber[2], 9, 23, 17, 29, 3 + (f % 3), 35 - (f % 3))
        line(6, 32, 13, 26, white, 2)
        poly(steel[3], 10, 20, 23, 7, 34, 5, 32, 16, 19, 29)
        poly(ice[1], 17, 27, 32, 12, 32, 16, 19, 29)
        poly(hot, 24, 7, 34, 5, 32, 15)
        disc(21, 17, 6, ice[0])
        glare(b, 21, 16, 3, hot)
        for (let i = 0; i < 3; i++) box(3 + i * 2, 16 - i * 4, 4 + (f % 4), 1, ice[2])
      })
      break
    case 31: // ancient floppy disk
      feet(b, 19, 28, f, steel, 8)
      local(b, 0, Math.abs(lift[f]) - 1, () => {
        shade(6, 4, 27, 27, steel, 2)
        cut(10, 4, 18, 10, ink)
        box(14, 4, 12, 9, ice[2])
        box(20, 5, 3, 6, ice[0])
        cut(9, 14, 21, 7, ink, 2)
        glare(b, 19, 16, 5)
        box(10, 22, 18, 7, white)
        label('15', 15, 23, ruby[1])
        box(29, 24, 2, 2, f % 2 ? hot : gold[3])
        for (const d of sides) glove(b, 19 + 14 * d, 20 + lift[f] * d, steel, d)
      })
      break
    case 35: // floating funding geode, with hinged jaws and clawed wings
      local(b, 0, lift[f], () => {
        for (const d of sides)
          local(
            b,
            19,
            20,
            () => {
              poly(mint[1], 6, 0, 16, -7 + lift[f], 14, 2, 8, 8)
              line(8, 3, 15, -3 + lift[f], mint[3], 2)
            },
            d,
          )
        poly(mint[1], 8, 13, 15, 5, 25, 5, 31, 13, 29, 24, 19, 33, 9, 24)
        poly(mint[3], 8, 13, 15, 5, 25, 5, 17, 15, 19, 33)
        poly(mint[2], 24, 6, 30, 13, 20, 31, 17, 15)
        cut(10, 14, 19, 12, ink, 4)
        glare(b, 19, 16, 5, gold[2])
        fangs(b, 14, 21, 3)
        label('G', 18, 8, mint[0])
        star(11, 9, 1 + (f % 3), white)
      })
      break
    default:
      throw new RangeError('Unknown lab monster ' + k)
  }
}
