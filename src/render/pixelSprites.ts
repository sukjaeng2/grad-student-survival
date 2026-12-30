export type Ctx = CanvasRenderingContext2D
export function surface(w: number, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')!
  g.imageSmoothingEnabled = false
  return g
}
export const ink = '#17162e'
export function pencil(g: Ctx) {
  function box(x: number, y: number, w: number, h: number, c: string) {
    g.fillStyle = c
    g.fillRect(Math.round(x), Math.round(y), w, h)
  }
  function panel(x: number, y: number, w: number, h: number, c: string, b = ink) {
    box(x, y, w, h, b)
    box(x + 1, y + 1, w - 2, h - 2, c)
  }
  function line(x: number, y: number, endX: number, endY: number, color: string, w = 1) {
    const len = Math.max(1, Math.abs(endX - x), Math.abs(endY - y))
    for (let i = 0; i <= len; i++) box(x + ((endX - x) * i) / len, y + ((endY - y) * i) / len, w, w, color)
  }
  function star(x: number, y: number, c: string, n = 2) {
    box(x - n, y, n * 2 + 1, 1, c)
    box(x, y - n, 1, n * 2 + 1, c)
    box(x, y, 1, 1, '#fffce7')
  }
  return { box, panel, line, star }
}
const suits = [
  ['#373864', '#665ba6', '#9282d4', '#ffac62'],
  ['#7988ac', '#c4d8e6', '#fffcea', '#67ccce'],
  ['#83779d', '#b9b9cf', '#ebedf6', '#63beea'],
  ['#374c74', '#577898', '#80a6bc', '#eb8275'],
  ['#252549', '#414876', '#72729b', '#dc4c69'],
  ['#613f51', '#92605c', '#c68972', '#7adcf7'],
  ['#292137', '#422e5d', '#7a5186', '#f9bc46'],
  ['#352138', '#533452', '#a26a63', '#ffda61'],
]
const cache = new Map<string, HTMLCanvasElement>()
export function character(female: boolean, rank: number, frame = 0, pose = 'idle') {
  const key = [female, rank, frame, pose].join('/')
  const old = cache.get(key)
  if (old) return old
  const g = surface(64),
    { box: b, panel: p, line: l, star } = pencil(g)
  const [lo, mid, hi, trim] = suits[rank],
    gold = '#ffca5c',
    white = '#fff8df',
    skin = '#ffc9a0',
    shade = '#dd8168',
    blue = '#61e5ee'
  const hair = female ? '#57344c' : '#30304d',
    glint = female ? '#87485a' : '#4e4c72',
    lit = female ? '#ba6570' : '#797593'
  const attack = pose === 'attack',
    hit = pose === 'hit',
    blink = frame === 5 && !attack
  const bob = [0, -1, -1, 0, 1, 0][frame]
  b(16, 57, 30, 3, '#11102585')
  b(21, 56, 21, 5, '#11102570')
  if (rank >= 4) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + frame * 0.08
      star(31 + Math.cos(a) * 26, 35 + Math.sin(a) * 24, rank === 5 ? blue : gold, i % 2 ? 1 : 2)
    }
    if (rank === 7) {
      for (let i = -1; i <= 1; i++) {
        l(22, 7 + i, 43, 7 + i, i ? gold : white)
        b(20, 7, 2, 1, gold)
        b(44, 7, 2, 1, gold)
      }
    }
  }
  // Shoes, contrasting soles and trouser seams.
  for (let i = 0; i < 2; i++) {
    const x = 23 + i * 10
    p(x, 45, 8, 12, lo)
    b(x + 2, 48, 3, 6, mid)
    b(x + 4, 51, 3, 2, lo)
    p(x - 1, 54, 11, 5, rank ? lo : hi)
    b(x + 4, 55, 4, 1, rank ? mid : white)
    b(x, 57, 9, 1, rank > 4 ? trim : '#bdb4d8')
  }
  g.translate(hit ? -3 : attack ? 2 : 0, bob)
  if (female) {
    b(17, 20, 24, 21, ink)
    b(15, 28, 6, 12, ink)
    b(17, 25, 24, 13, hair)
    b(16, 29, 3, 9, glint)
    b(19, 34, 4, 8, ink)
    b(20, 36, 2, 5, hair)
    if (rank >= 3) {
      p(11, 17, 11, 12, hair)
      p(10, 22, 7, 12, hair)
      b(12, 21, 3, 7, glint)
      b(16, 20, 3, 5, trim)
    }
  }
  if (!rank) {
    p(13, 33, 14, 17, '#a34c46')
    p(14, 36, 11, 9, '#da8553')
    b(16, 37, 7, 1, gold)
    b(15, 42, 3, 5, '#843e44')
  }
  if (rank >= 6) {
    b(17, 35, 24, 19, ink)
    b(18, 39, 22, 14, lo)
    b(19, 40, 2, 13, gold)
  }
  b(23, 32, 16, 18, ink)
  b(21, 35, 20, 15, ink)
  b(22, 35, 18, 14, mid)
  b(24, 36, 6, 10, hi)
  b(28, 32, 8, 6, shade)
  b(30, 33, 5, 4, skin)
  b(22, 47, 18, 2, lo)
  b(24, 46, 14, 1, hi)
  if (female && rank > 2) {
    b(22, 47, 19, 5, ink)
    b(23, 47, 17, 4, lo)
    b(25, 47, 12, 2, mid)
  }
  if (!rank) {
    p(21, 31, 20, 6, mid)
    b(24, 33, 13, 2, hi)
    b(25, 36, 3, 10, lo)
    b(29, 37, 1, 5, white)
    b(36, 37, 1, 6, white)
    b(33, 39, 2, 1, trim)
    b(30, 43, 6, 3, mid)
    b(31, 43, 5, 1, lo)
  } else {
    b(29, 36, 8, 9, lo)
    b(30, 36, 6, 6, white)
    b(32, 37, 2, 7, trim)
    l(25, 35, 31, 44, lo, 2)
    l(26, 35, 31, 42, hi)
    l(39, 35, 34, 43, lo, 2)
    l(38, 35, 34, 41, hi)
    if (rank < 3) {
      b(23, 43, 5, 3, hi)
      b(24, 41, 1, 3, trim)
      b(26, 41, 1, 2, '#f35466')
    }
    if (rank === 2 || rank === 3) {
      l(27, 36, 33, 44, '#c94b60')
      l(38, 36, 33, 44, '#c94b60')
      p(30, 42, 7, 6, white)
      b(31, 43, 5, 1, blue)
      b(32, 45, 3, 1, lo)
    }
    if (rank === 6) {
      b(37, 39, 4, 3, gold)
      b(38, 39, 2, 1, white)
    }
    if (rank === 7) {
      l(25, 36, 35, 45, gold)
      l(38, 36, 34, 44, gold)
      p(32, 43, 6, 6, gold)
      b(34, 44, 2, 2, white)
    }
  }
  p(19, 36, 7, 11, mid)
  b(20, 37, 3, 6, hi)
  p(20, 44, 6, 5, rank === 1 ? blue : skin)
  const hand = attack ? 48 : 43,
    hy = attack ? 34 : 41
  l(40, 36, hand - 1, hy, ink, 6)
  l(41, 37, hand, hy + 1, mid, 4)
  l(41, 37, hand, hy + 1, hi, 2)
  p(hand, hy, 6, 5, rank === 1 ? blue : skin)
  // A stepped face outline, ears, eyes, brow and hair highlights.
  b(19, 15, 25, 14, ink)
  b(22, 24, 21, 8, ink)
  b(25, 29, 15, 5, ink)
  b(28, 33, 10, 2, ink)
  b(22, 18, 20, 11, shade)
  b(25, 22, 17, 8, skin)
  b(27, 30, 12, 3, skin)
  b(23, 25, 18, 5, skin)
  p(19, 24, 5, 6, shade)
  b(21, 25, 2, 3, skin)
  b(23, 24, 3, 5, shade)
  for (const x of [29, 38]) {
    if (rank === 2 || rank === 3) b(x - 1, 28, 5, 2, '#b67270')
    b(x - 1, 22, 4, 1, hair)
    if (hit || blink) {
      b(x, 26, 3, 1, ink)
    } else {
      b(x, 24, 3, 4, white)
      b(x + 1, 24, 2, 4, ink)
      b(x + 1, 24, 1, 1, white)
      if (female) b(x - 1, 24, 4, 1, ink)
    }
    if (rank >= 4) {
      b(x - 2, 23, 7, 1, ink)
      b(x - 2, 28, 7, 1, ink)
      b(x - 2, 24, 1, 4, ink)
      b(x + 4, 24, 1, 4, ink)
      b(x - 1, 24, 1, 2, blue)
    }
  }
  if (rank >= 4) {
    b(24, 24, 4, 1, ink)
    b(34, 25, 2, 1, ink)
  }
  b(34, 30, 3, attack ? 2 : 1, '#953f54')
  if (female || rank < 2) {
    b(27, 28, 2, 1, '#fa8f82')
    b(40, 28, 2, 1, '#fa8f82')
  }
  b(17, 15, 4, 12, ink)
  b(20, 12, 25, 10, ink)
  b(23, 10, 18, 3, ink)
  b(28, 9, 9, 2, ink)
  b(18, 15, 26, 6, hair)
  b(21, 13, 21, 6, hair)
  b(24, 11, 15, 4, hair)
  b(18, 18, 5, 7, hair)
  b(22, 18, 4, 8, ink)
  b(22, 18, 3, 6, hair)
  l(25, 17, 26, 22, hair, 2)
  l(31, 16, 27, 22, ink, 2)
  l(31, 15, 27, 21, hair, 2)
  l(34, 17, 39, 21, ink, 2)
  l(34, 16, 39, 20, hair, 2)
  b(42, 19, 2, 6, ink)
  b(22, 14, 7, 2, glint)
  b(25, 13, 10, 1, glint)
  b(31, 15, 8, 1, glint)
  b(23, 14, 3, 1, lit)
  b(20, 18, 2, 4, glint)
  if (!female) {
    b(20, 11, 4, 4, ink)
    b(18, 13, 3, 3, ink)
    b(24, 9, 4, 4, hair)
    b(26, 8, 2, 3, ink)
    b(40, 11, 4, 3, ink)
  } else {
    b(19, 19, 5, 2, trim)
    b(20, 19, 3, 1, white)
  }
  if (rank >= 6) {
    b(20, 21, 2, 4, '#c5bcbb')
    b(23, 16, 4, 1, '#d0bbae')
  }
  if (rank === 3) {
    const y = 18 - bob * 2
    p(47, y, 12, 8, lo)
    b(49, y + 2, 8, 3, blue)
    b(50, y + 2, 2, 2, white)
    b(46, y - 2, 14, 1, white)
    b(52, y + 8, 2, 3, blue)
  }
  if (rank === 2) {
    p(hand, hy - 5, 7, 11, white)
    b(hand + 1, hy - 2, 5, 7, '#ac5843')
    b(hand + 2, hy - 8, 1, 5, blue)
    b(hand - 1, hy - 5, 9, 2, white)
  } else if (rank === 5) {
    p(35, 39, 12, 13, '#743846')
    b(36, 40, 10, 1, white)
    b(37, 44, 8, 2, gold)
    b(36, 48, 10, 1, trim)
  } else if (rank === 1 || rank === 4) {
    l(hand + 3, hy, hand + 7, hy - 12, ink, 3)
    l(hand + 4, hy, hand + 8, hy - 12, rank === 4 ? '#b8afb9' : white)
    b(hand + 6, hy - 12, 3, 3, rank === 4 ? '#ff424c' : blue)
    star(hand + 8, hy - 13, rank === 4 ? '#fe5f7b' : blue)
  } else {
    p(hand + 2, hy - 7, 6, 9, lo)
    b(hand + 3, hy - 6, 4, 5, rank >= 6 ? gold : blue)
    b(hand + 4, hy - 6, 2, 1, white)
  }
  if (attack) star(hand + 9, hy - 9, rank >= 5 ? gold : blue, 4)
  cache.set(key, g.canvas)
  return g.canvas
}

const icons = new Map<string, HTMLCanvasElement>()
export function icon(id: number, c: string) {
  const key = c + id
  const old = icons.get(key)
  if (old) return old
  const g = surface(20),
    { box: b, line: l, star, panel: p } = pencil(g)
  const w = '#fff8de',
    s = '#61619b'
  switch (id % 10) {
    case 0:
      l(8, 3, 8, 9, c, 2)
      l(12, 3, 12, 9, c, 2)
      b(7, 2, 8, 2, w)
      l(8, 8, 3, 15, c, 2)
      l(12, 8, 16, 15, c, 2)
      b(4, 14, 13, 4, c)
      b(7, 12, 7, 2, c)
      b(8, 13, 2, 2, w)
      star(5, 5, w, 1)
      break
    case 1:
      p(1, 4, 18, 13, c)
      b(3, 4, 6, 10, w)
      b(11, 4, 6, 10, w)
      b(4, 7, 4, 1, s)
      b(12, 9, 4, 1, s)
      b(9, 6, 2, 11, c)
      break
    case 2:
      b(4, 5, 12, 11, c)
      b(2, 7, 16, 5, c)
      b(4, 3, 5, 3, c)
      b(12, 3, 4, 3, c)
      b(7, 15, 6, 2, c)
      b(9, 17, 2, 1, c)
      b(5, 6, 3, 2, w)
      break
    case 3:
      l(4, 15, 9, 4, c, 2)
      l(10, 4, 15, 15, c, 2)
      b(4, 15, 12, 2, c)
      for (const [x, y] of [
        [2, 13],
        [13, 13],
        [7, 2],
      ])
        p(x, y, 6, 6, w, c)
      break
    case 4:
      p(3, 4, 14, 12, c)
      b(5, 2, 10, 16, c)
      b(6, 4, 8, 2, w)
      b(7, 8, 6, 5, s)
      b(9, 7, 2, 7, s)
      break
    case 5:
      p(2, 3, 16, 13, c)
      b(4, 5, 12, 8, s)
      b(8, 16, 5, 1, w)
      b(6, 17, 9, 1, c)
      l(5, 11, 10, 7, c, 2)
      b(12, 7, 3, 2, w)
      break
    case 6:
      b(4, 5, 10, 11, c)
      p(12, 6, 6, 7, w, c)
      b(5, 5, 8, 2, w)
      b(6, 2, 2, 2, w)
      b(10, 1, 2, 2, c)
      b(3, 17, 13, 1, c)
      break
    case 7:
      l(4, 14, 15, 3, c, 4)
      l(5, 14, 16, 3, w)
      l(2, 18, 7, 13, c)
      l(10, 3, 16, 9, c, 2)
      break
    case 8:
      p(3, 3, 14, 11, c)
      b(5, 6, 10, 7, s)
      b(5, 14, 10, 2, c)
      b(8, 16, 4, 2, c)
      star(10, 9, w, 3)
      break
    case 9:
      l(3, 7, 16, 7, c, 2)
      l(6, 2, 6, 16, c, 2)
      l(13, 2, 13, 16, c, 2)
      l(4, 16, 14, 16, c, 2)
      star(10, 10, w, 3)
  }
  if (id >= 10) {
    star(15, 4, w, 3)
    star(4, 15, c, 2)
  }
  icons.set(key, g.canvas)
  return g.canvas
}
