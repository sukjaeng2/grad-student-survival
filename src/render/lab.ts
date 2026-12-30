import { pixels, type Brush, ink, white, mint, ice, iris, gold, rose, ruby, amber, steel } from './ink'
export { enemySprite } from './bestiary'

type Room = {
  base: string
  seam: string
  lip: string
  glass: string
  wall: string
  ledge: string
  steel: string
  edge: string
  accent: string
  lamp: string
  sign: string
}
const rooms = [
  {
    base: '#242446',
    seam: '#181932',
    lip: '#313055',
    glass: '#12172a',
    wall: '#221f41',
    ledge: '#34345c',
    steel: '#535784',
    edge: '#8589bb',
    accent: '#286386',
    lamp: '#65e6eb',
    sign: '#ff925e',
  },
  {
    base: '#32233e',
    seam: '#231a35',
    lip: '#402c4a',
    glass: '#181428',
    wall: '#302040',
    ledge: '#533250',
    steel: '#8b4e58',
    edge: '#cf8080',
    accent: '#337575',
    lamp: '#90e2be',
    sign: '#ffbc66',
  },
  {
    base: '#28193d',
    seam: '#191430',
    lip: '#39204e',
    glass: '#171128',
    wall: '#391945',
    ledge: '#61214d',
    steel: '#a83555',
    edge: '#e15b62',
    accent: '#885044',
    lamp: '#ffcf6c',
    sign: '#79deff',
  },
]
function lit(b: Brush, x: number, y: number, color: string, r = 8) {
  b.c.save()
  b.c.globalAlpha = 0.065
  b.disc(x, y, r, color)
  b.disc(x, y, Math.round(r * 0.55), color)
  b.disc(x, y, Math.round(r * 0.28), color)
  b.c.restore()
}
function floor(b: Brush, p: Room, theme: number, stage: number) {
  const { c, box, line, dot, cut, disc, diamond } = b
  const middle = theme === 1,
    final = theme === 2
  const w = middle ? 48 : 24,
    h = middle ? 8 : 20
  box(0, 0, 480, 300, p.seam)
  for (let j = 0; j <= 300 / h; j++)
    for (let i = -1; i < 480 / w; i++) {
      const x = i * w + (middle ? 16 * (j % 3) : 0),
        y = j * h
      box(x + 1, y + 1, w - 1, h - 1, p.base)
      box(x + 1, y + 1, w - 1, 1, p.lip)
      if (middle) {
        const length = 6 + ((41 * i + 7 * j) % 15)
        box(x + 6, y + 3, length, 1, p.lip)
        box(x + 26, y + 6, 14, 1, p.seam)
      } else if (final) {
        diamond(x, y, 2, p.seam)
        dot(x, y, p.lip)
        line(x + 1, y + 2, x + 9, y + 10, p.lip)
        line(x + 9, y + 10, x + 1, y + 18, p.lip)
        line(x + 23, y + 2, x + 15, y + 10, p.lip)
        line(x + 15, y + 10, x + 23, y + 18, p.lip)
      } else {
        dot(x + 2, y + 3, p.lip)
        dot(x + w - 2, y + h - 2, p.seam)
        if ((13 * i + 17 * j) % 7 === 1) line(x + 14, y + 17, x + 20, y + 11, p.lip)
        if ((7 * i + 11 * j) % 13 === 5) for (let v = 0; v < 3; v++) box(x + 4, y + 5 + v * 3, 15, 1, p.seam)
      }
    }
  if (middle || final) {
    box(159, 0, 162, 300, p.seam)
    box(162, 0, 156, 300, final ? '#421a40' : '#24213a')
    for (let y = 0; y < 300; y += 4) {
      box(165, y, 150, 1, final ? '#391937' : p.seam)
      for (const x of [168, 311]) diamond(x, y, 2, p.lip)
    }
    for (const x of [162, 172, 307, 317]) box(x, 0, 1, 300, p.accent)
    for (let y = 10; y < 300; y += 20) for (const x of [168, 311]) diamond(x, y, 2, p.accent)
  }
  c.save()
  c.globalAlpha = 0.27
  box(0, 0, 480, 300, ink)
  c.restore()
  // Recessed octagonal stage, tiered in whole pixels for a dark silhouette.
  const radius = final ? 86 : middle ? 68 : 62
  function stagePlate(d: number, color: string, drop = 0) {
    const r = radius + d,
      ry = Math.floor(0.79 * r)
    cut(240 - r, 150 - ry + drop, r * 2, ry * 2, color, Math.round(r * 0.47))
  }
  stagePlate(0, p.seam, 5)
  stagePlate(0, p.lip)
  stagePlate(-1, p.seam)
  stagePlate(-4, p.lip)
  stagePlate(-5, p.base)
  stagePlate(-8, p.seam)
  stagePlate(-9, p.base)
  for (const d of [-1, 1]) {
    for (const s of [-1, 1]) {
      const x = 240 + d * (radius - 11),
        y = 150 + s * Math.floor(radius * 0.31)
      line(x, y, x - 10 * d, y + s * 10, p.accent)
      for (let i = 0; i < 3; i++) box(239 + 4 * i + d * (radius - 12) - 4, 149 + s * 7, 2, 2, p.lip)
    }
  }
  if (final) {
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      for (const d of [-1, 1])
        line(
          240 + 22 * Math.cos(a + d * 0.18),
          150 + 18 * Math.sin(a + d * 0.18),
          240 + 57 * Math.cos(a),
          150 + 39 * Math.sin(a),
          p.lip,
        )
    }
    disc(240, 150, 52, p.lip, 51, 0.7)
    disc(240, 150, 44, p.lip, 42, 0.75)
  }
  disc(240, 150, 34, p.seam, 32, 0.8)
  disc(240, 150, 30, p.lip, 29, 0.8)
  disc(240, 150, 28, p.seam, 0, 0.8)
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * (i + 0.5)) / 4
    box(239 + 31 * Math.sin(angle), 149 + 25 * Math.cos(angle), 2, 2, p.accent)
  }
  // Tier indicators are small and lower in value than moving enemies.
  for (let i = 0; i < 8; i++) {
    const x = 218 + i * 6
    box(x, 156 + Math.floor(radius * 0.79), 3, 1, i <= stage % 8 ? p.accent : p.ledge)
  }
  for (const mirror of [false, true]) {
    c.save()
    if (mirror) {
      c.translate(480, 0)
      c.scale(-1, 1)
    }
    for (const lower of [false, true]) {
      c.save()
      if (lower) {
        c.translate(0, 300)
        c.scale(1, -1)
      }
      line(0, 57, 78, 57, p.seam, 2)
      line(78, 57, 108, 87, p.seam, 2)
      line(108, 87, 108, 118, p.seam, 2)
      line(108, 118, 139, 149, p.seam, 2)
      line(0, 60, 76, 60, p.lip)
      line(76, 60, 105, 89, p.lip)
      line(105, 89, 105, 120, p.lip)
      line(105, 120, 134, 149, p.lip)
      if (theme === 0) {
        for (let i = 0; i < 5; i++) line(36 + i * 6, 60, 43 + i * 6, 54, p.ledge, 2)
        for (let i = 0; i < 4; i++) box(99, 91 + i * 7, 3, 4, p.lip)
      } else {
        diamond(76, 59, 4, p.seam)
        diamond(76, 59, 2, p.accent)
        diamond(106, 105, 4, p.seam)
        diamond(106, 105, 2, p.accent)
      }
      c.restore()
    }
    c.restore()
  }
  // Shadow falls away from the top row of instruments.
  c.save()
  c.globalAlpha = 0.36
  box(0, 0, 480, 45, ink)
  box(0, 0, 480, 51, ink)
  box(0, 265, 480, 35, ink)
  box(0, 269, 480, 31, ink)
  box(0, 0, 21, 300, ink)
  box(459, 0, 21, 300, ink)
  c.restore()
}
function lab(b: Brush, p: Room, stage: number) {
  const { c, box, dot, line, cut, disc, label } = b
  const lamp = [p.lamp, p.sign, mint[2], rose[2], ice[3], ruby[2], iris[2], gold[2]][stage]
  function consoleAt(x: number, y: number, w: number) {
    box(x - 1, y - 3, w + 2, 16, p.glass)
    box(x, y - 2, w, 13, p.ledge)
    box(x, y, w, 1, p.steel)
    box(x, y + 6, w, 4, p.wall)
    for (let i = 3; i < w - 9; i += 12) {
      box(x + i, y + 6, 10, 4, p.ledge)
      box(x + i + 3, y + 7, 4, 1, p.steel)
    }
  }
  function monitor(x: number, y: number, w: number, h: number, trace: boolean) {
    box(x + (w >> 1) - 2, y + h, 5, 4, p.steel)
    box(x + (w >> 1) - 6, y + h + 3, 13, 2, p.glass)
    cut(x - 1, y - 1, w + 2, h + 2, p.glass, 2)
    cut(x, y, w, h, p.steel, 2)
    box(x + 1, y + 1, w - 2, h - 2, p.wall)
    box(x + 2, y + 2, w - 4, h - 5, p.glass)
    box(x + 3, y + 3, w - 6, h - 7, '#1b3953')
    if (trace) {
      const wave = [6, 6, 4, 7, 0, 10, 4, 6, 6, 6, 5, 6]
      for (let i = 0; i < w - 9; i++)
        line(x + 4 + i, y + 5 + wave[i % 12], x + 5 + i, y + 5 + wave[(i + 1) % 12], p.lamp)
    } else {
      for (let i = 0; i < 4; i++) {
        box(x + 4, y + 4 + i * 3, w - 10 - ((i * 5) % 8), 1, i === 2 ? p.lamp : p.accent)
        box(x + 4, y + 5 + i * 3, 2, 1, p.accent)
      }
    }
    dot(x + w - 4, y + h - 2, lamp)
    lit(b, x + 8, y + 7, p.lamp, 11)
  }
  function bottles(x: number, y: number) {
    for (let i = 0; i < 4; i++) {
      const X = x + i * 6,
        Y = y - (i % 2) * 2,
        fill = [mint, rose, ice, amber][i]
      box(X + 1, Y - 8, 3, 3, p.edge)
      box(X + 1, Y - 9, 3, 1, fill[2])
      cut(X, Y - 6, 5, 8, p.edge)
      box(X + 1, Y - 5, 3, 6, fill[0])
      box(X + 1, Y - 3, 3, 3, fill[2])
      dot(X + 1, Y - 3, fill[3])
    }
    box(x - 1, y + 1, 25, 2, p.steel)
    box(x - 1, y + 3, 25, 1, p.glass)
  }
  function microscope(x: number, y: number) {
    box(x - 2, y + 1, 19, 3, p.glass)
    box(x, y, 15, 2, p.edge)
    box(x + 1, y + 1, 14, 2, p.steel)
    line(x + 10, y - 2, x + 14, y - 12, p.steel, 3)
    line(x + 14, y - 11, x + 8, y - 17, p.edge, 3)
    disc(x + 13, y - 6, 3, p.glass)
    disc(x + 12, y - 7, 2, p.edge)
    line(x + 8, y - 18, x + 2, y - 11, p.edge, 4)
    line(x + 8, y - 18, x + 2, y - 11, p.steel, 2)
    line(x + 9, y - 20, x + 12, y - 17, p.glass, 2)
    box(x + 2, y - 8, 3, 2, p.glass)
    box(x + 2, y - 6, 2, 1, p.lamp)
    box(x + 6, y - 16, 2, 2, p.edge)
    box(x + 13, y - 7, 1, 1, p.lamp)
    box(x - 1, y - 5, 11, 2, p.glass)
    box(x + 1, y - 5, 5, 1, p.edge)
    box(x + 1, y - 3, 7, 1, p.accent)
  }
  function server(x: number, y: number, w: number) {
    box(x - 1, y, w + 2, 36, p.glass)
    box(x, y, w, 35, p.steel)
    box(x + 1, y, w - 2, 35, p.ledge)
    for (let i = 0; i < 5; i++) {
      box(x + 2, y + i * 7, w - 4, 6, p.glass)
      box(x + 3, y + i * 7 + 1, w - 6, 1, p.ledge)
      for (let j = 0; j < w - 10; j += 3) box(x + 4 + j, y + 3 + i * 7, 1, 2, p.ledge)
      dot(x + w - 5, y + 3 + i * 7, i % 2 ? lamp : p.lamp)
    }
  }
  function incubator(x: number, y: number, w: number) {
    cut(x, y, w, 33, p.glass, 2)
    cut(x + 1, y + 1, w - 2, 30, p.steel)
    box(x + 3, y + 3, w - 6, 25, p.ledge)
    box(x + 4, y + 4, w - 8, 4, p.glass)
    box(x + 5, y + 5, 5, 2, p.accent)
    box(x + w - 8, y + 5, 2, 1, p.sign)
    box(x + 4, y + 9, w - 8, 15, p.glass)
    box(x + 5, y + 10, w - 10, 13, '#1c455c')
    box(x + 5, y + 10, w - 10, 1, p.lamp)
    for (let i = 6; i <= w - 9; i += 4) {
      box(x + i, y + 14, 3, 8, p.accent)
      box(x + i, y + 18, 2, 4, i % 3 ? p.lamp : mint[2])
      dot(x + i, y + 13, p.edge)
    }
    lit(b, x + 12, y + 13, p.lamp, 13)
  }
  // Back wall, capped work surfaces, shelving and two sliding doors.
  box(0, 0, 480, 36, p.wall)
  for (let x = 0; x < 480; x += 24) {
    box(x, 0, 22, 24, p.ledge)
    box(x + 1, 0, 20, 22, p.wall)
    box(x + 2, 0, 18, 2, p.steel)
    box(x + 3, 4, 5, 1, p.steel)
    for (let y = 7; y < 16; y += 3) box(x + 3, y, 15, 1, p.ledge)
  }
  consoleAt(0, 29, 209)
  consoleAt(271, 29, 209)
  server(5, 5, 22)
  server(29, 5, 22)
  monitor(60, 5, 31, 20, true)
  box(62, 32, 23, 2, p.steel)
  microscope(98, 29)
  bottles(124, 28)
  incubator(158, 8, 39)
  incubator(282, 8, 29)
  bottles(319, 28)
  monitor(352, 4, 32, 21, false)
  monitor(388, 4, 27, 21, true)
  server(424, 4, 22)
  server(449, 4, 24)
  cut(203, -3, 74, 44, p.glass, 4)
  box(206, 0, 68, 36, p.steel)
  box(208, 0, 64, 35, p.wall)
  box(210, 1, 60, 34, p.glass)
  for (const x of [212, 241]) {
    box(x, 6, 27, 27, p.ledge)
    box(x + 1, 7, 25, 24, p.wall)
    line(x + 1, 7, x + 10, 16, p.steel)
    line(x + 24, 7, x + 16, 15, p.steel)
    box(x + 4, 9, 19, 4, p.glass)
    box(x + 6, 10, 15, 2, p.accent)
    for (let i = 0; i < 4; i++) line(x + i * 6, 31, x + 3 + i * 6, 28, p.steel, 2)
  }
  box(218, 0, 44, 9, p.glass)
  label('LAB 0' + (stage + 1), 228, 2, lamp)
  for (const x of [205, 272]) {
    box(x, 7, 3, 22, p.glass)
    box(x + 1, 9, 1, 18, lamp)
    lit(b, x, 18, lamp, 10)
  }
  box(210, 36, 60, 4, p.ledge)
  for (let i = 0; i < 10; i++) line(210 + 6 * i, 39, 213 + 6 * i, 36, p.steel, 2)
  for (const side of [false, true]) {
    c.save()
    if (side) {
      c.translate(480, 0)
      c.scale(-1, 1)
    }
    box(0, 41, 8, 234, p.glass)
    box(2, 41, 1, 234, p.steel)
    box(5, 41, 1, 234, p.ledge)
    for (const y of [52, 212]) {
      server(-1, y, 16)
      box(0, y + 36, 14, 5, p.ledge)
      box(2, y + 37, 10, 1, p.accent)
      box(1, y + 43, 10, 6, p.glass)
    }
    box(4, 105, 5, 92, p.ledge)
    for (const y of [114, 169]) {
      box(5, y, 3, 15, p.glass)
      box(6, y + 2, 1, 11, lamp)
      lit(b, 6, y + 6, lamp, 8)
    }
    consoleAt(8, 280, 146)
    server(4, 265, 18)
    incubator(26, 268, 30)
    if (side) microscope(64, 278)
    else bottles(61, 278)
    monitor(96, 257, 29, 20, side)
    box(97, 284, 22, 2, p.steel)
    box(140, 277, 9, 4, p.edge)
    box(142, 276, 8, 4, p.steel)
    box(160, 284, 48, 16, p.wall)
    for (let y = 285; y < 300; y += 4) box(162, y, 44, 2, p.ledge)
    box(211, 284, 29, 16, p.glass)
    box(214, 286, 26, 14, p.ledge)
    for (let i = 0; i < 4; i++) line(215 + i * 6, 289, 218 + i * 6, 286, lamp, 2)
    c.restore()
  }
}

function office(b: Brush, p: Room, stage: number) {
  const { c, box, line, cut, dot, disc, label } = b
  const accent = stage % 2 ? p.lamp : p.sign
  function shelf(x: number, y: number, w: number) {
    box(x, y, w, 41, p.glass)
    for (let i = 0; i < 3; i++) {
      const bottom = y + 12 + i * 13
      for (let col = 0; col < w - 5; col += 4) {
        const h = 5 + ((col * 3 + i * 7 + x) % 6)
        const fill = [ice[0], p.steel, p.ledge, iris[0], mint[0], amber[0]][(i * 7 + col / 4 + x) % 6]
        box(x + 2 + col, bottom - h, 3, h, fill)
        box(x + 2 + col, bottom - h + 1, 2, 1, p.edge)
        box(x + 2 + col, bottom - 2, 2, 1, p.steel)
      }
      box(x, bottom, w, 2, p.steel)
      box(x, bottom, w, 1, p.ledge)
    }
    for (const X of [x, x + w - 2]) box(X, y, 2, 40, p.ledge)
  }
  function fern(x: number, y: number) {
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI) / 6
      line(x, y, x + 10 * Math.cos(a), y - 3 - 11 * Math.sin(a), i % 2 ? mint[0] : p.accent, 2)
      line(
        x + 5 * Math.cos(a),
        y - 2 - 6 * Math.sin(a),
        x + 9 * Math.cos(a),
        y - 5 - 9 * Math.sin(a),
        mint[1],
      )
    }
    box(x - 5, y, 12, 3, p.edge)
    cut(x - 4, y + 2, 10, 7, p.steel)
    box(x - 3, y + 2, 2, 5, p.edge)
  }
  box(0, 0, 480, 42, p.ledge)
  // The chalkboard changes from a chart to a grant ledger after tenure.
  box(148, 0, 184, 38, p.glass)
  box(149, 0, 182, 36, p.steel)
  box(153, 1, 174, 32, '#132737')
  box(154, 2, 172, 30, '#1d3e41')
  box(239, 2, 2, 30, p.glass)
  for (let i = 0; i < 4; i++) {
    label(['F=MA', 'X+Y=2', 'IF=10', 'N=30'][(i + stage) % 4], 159, 5 + 6 * i, p.accent)
    line(184, 8 + 6 * i, 191 + i * 3, 8 + 6 * i, p.accent)
  }
  for (const x of [201, 297]) {
    box(x, 6, 1, 22, p.accent)
    box(x, 27, 28, 1, p.accent)
    for (let i = 0; i < 6; i++) {
      const h = 3 + ((i * 7 + stage * 4 + x) % 17)
      if (x === 201) box(x + 2 + 4 * i, 27 - h, 3, h, p.accent)
      else {
        line(x + 2 + 4 * i, 26 - 3 * i, x + 5 + 4 * i, 24 - 3 * i, p.lamp)
        dot(x + 3 + 4 * i, 22 - i * 3, p.accent)
      }
    }
  }
  label(stage % 2 ? 'TENURE' : 'GRANT', 248, 6, p.lamp)
  for (let i = 0; i < 3; i++) box(248, 15 + i * 4, 35 - i * 4, 1, p.accent)
  box(153, 32, 174, 2, p.edge)
  box(171, 31, 6, 1, white)
  box(233, 30, 7, 2, p.steel)
  box(158, 34, 164, 2, p.ledge)
  for (const reverse of [false, true]) {
    c.save()
    if (reverse) {
      c.translate(480, 0)
      c.scale(-1, 1)
    }
    shelf(4, 1, 58)
    shelf(107, 1, 37)
    box(64, 0, 41, 37, p.glass)
    box(66, 1, 37, 31, iris[0])
    box(66, 8, 37, 22, rose[0])
    box(66, 17, 37, 12, amber[1])
    for (let i = 0; i < 6; i++) {
      const h = 5 + ((i * 9 + stage) % 13)
      box(66 + i * 6, 32 - h, 6, h, p.wall)
      for (let y = 30 - h; y < 30; y += 3) dot(68 + i * 6, y, p.edge)
    }
    box(84, 0, 2, 35, p.glass)
    box(66, 10, 37, 1, p.glass)
    fern(99, 32)
    box(0, 43, 8, 231, p.glass)
    for (let i = 0; i < 4; i++) {
      const y = 59 + i * 55
      box(0, y, 10, 24, p.ledge)
      box(2, y + 1, 8, 22, p.steel)
      box(5, y + 3, 4, 18, p.ledge)
      box(8, y + 6, 3, 11, amber[1])
      box(10, y + 7, 1, 9, accent)
      lit(b, 10, y + 11, accent, 16)
    }
    for (const x of [8, 89, 170]) {
      cut(x, 268, 66, 36, p.glass, 3)
      cut(x + 1, 269, 64, 28, p.steel, 2)
      box(x + 2, 271, 62, 25, p.ledge)
      box(x + 4, 273, 58, 1, p.steel)
      for (const seat of [x + 8, x + 38]) {
        cut(seat + 1, 286, 19, 15, p.glass, 3)
        cut(seat, 288, 19, 12, p.wall, 2)
        box(seat + 2, 289, 15, 2, p.steel)
        box(seat + 4, 275, 9, 8, p.steel)
        box(seat + 5, 274, 9, 8, steel[2])
        box(seat + 6, 276, 6, 1, p.edge)
        box(seat + 6, 278, 5, 1, p.steel)
      }
      box(x + 24, 276, 5, 5, p.glass)
      box(x + 24, 275, 5, 4, p.edge)
    }
    c.restore()
  }
  cut(218, 32, 44, 15, p.glass)
  box(219, 32, 42, 12, p.ledge)
  box(219, 33, 42, 2, p.steel)
  box(232, 36, 16, 6, p.glass)
  label('LAB', 235, 36, accent)
  line(229, 32, 226, 24, p.edge)
  disc(226, 24, 1, p.glass)
}
function hall(b: Brush, p: Room, stage: number) {
  const { c, box, line, cut, disc, diamond, dot, star } = b
  const late = stage % 2 === 1
  const flame = late ? gold : ice
  function candelabra(x: number, y: number) {
    box(x - 1, y - 17, 3, 16, p.accent)
    box(x, y - 15, 1, 14, gold[1])
    box(x - 5, y - 1, 11, 3, p.accent)
    box(x - 3, y - 2, 7, 1, gold[2])
    for (let i = -1; i <= 1; i++) {
      const a = x + 6 * i,
        h = y - 19 + 5 * Math.abs(i)
      line(x, y - 7, a, h + 3, gold[1])
      box(a - 2, h, 5, 2, p.accent)
      box(a - 1, h - 4, 3, 4, gold[3])
      diamond(a, h - 6, 2, flame[2])
      dot(a, h - 7, white)
      lit(b, a, h - 6, flame[2], 10)
    }
  }
  function swag(x: number, y: number, w: number, h: number) {
    for (let i = 0; i < w; i++) {
      const wave = Math.sin((Math.PI * i) / (w - 1))
      const drop = Math.round(wave * h)
      const shade = i % 9
      box(x + i, y, 1, drop + 1, shade < 3 ? p.ledge : shade === 3 ? p.edge : p.steel)
      dot(x + i, y + drop - 5, p.ledge)
      dot(x + i, y + drop, p.lamp)
      dot(x + i, y + drop + 1, gold[0])
      if (i % 5 === 2) box(x + i, y + drop + 2, 1, 2, gold[1])
    }
  }
  box(0, 0, 480, 40, p.glass)
  // Organ pipes, curtain folds, aisle lights, and rows of red velvet seats.
  for (const reverse of [false, true]) {
    c.save()
    if (reverse) {
      c.translate(480, 0)
      c.scale(-1, 1)
    }
    for (let i = 0; i < 12; i++) {
      const x = 128 + i * 9,
        drop = 32 - Math.abs(i - 6) * 3
      box(x, 0, 7, drop, p.accent)
      box(x + 1, 0, 2, drop, gold[1])
      box(x + 1, 0, 1, drop, gold[2])
      box(x + 4, 0, 2, drop, gold[0])
      box(x + 1, drop - 6, 5, 3, p.glass)
      box(x, drop - 2, 7, 1, gold[2])
    }
    for (let i = 0; i < 4; i++) box(148 + i * 9, 32 + 4 * i, 92 - i * 9, 3, p.ledge)
    for (const x of [13, 108]) {
      box(x, 0, 16, 42, p.accent)
      box(x + 2, 0, 10, 42, p.ledge)
      for (let j = 0; j < 3; j++) box(x + 3 + j * 4, 0, 1, 39, p.steel)
      for (let j = 0; j < 3; j++) box(x - j, 34 + 3 * j, 16 + 2 * j, 2, p.accent)
      box(x - 2, 40, 20, 1, gold[2])
    }
    for (let i = 0; i < 9; i++) {
      const x = 30 + 8 * i
      box(x, 0, 7, 37, p.ledge)
      box(x + 2, 0, 3, 35, p.steel)
      box(x + 3, 0, 1, 28, p.edge)
    }
    for (const x of [34, 69, 95]) candelabra(x, 40)
    swag(0, -4, 65, 21)
    swag(65, -4, 64, 21)
    swag(129, -4, 74, 15)
    box(0, 42, 13, 220, p.ledge)
    for (let i = 0; i < 3; i++) {
      const y = 45 + i * 79
      box(1, y, 13, 69, p.glass)
      box(2, y + 2, 11, 67, p.accent)
      box(3, y + 3, 9, 65, p.wall)
      for (let j = 0; j < 6; j++) diamond(7, y + 8 + j * 10, 3, p.ledge)
      candelabra(12, y + 48)
    }
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 10; i++) {
        const x = i * 19 + row * 7,
          y = 257 + 17 * row + Math.round(12 * Math.sin(0.17 * i))
        cut(x, y, 19, 20, p.glass, 3)
        cut(x + 1, y + 1, 17, 16, p.ledge, 3)
        cut(x + 2, y + 2, 15, 11, p.steel, 2)
        box(x + 4, y + 2, 11, 1, p.edge)
        box(x + 5, y + 5, 9, 1, p.ledge)
        box(x + 2, y + 12, 14, 3, p.wall)
        box(x, y + 10, 2, 4, p.accent)
      }
    }
    candelabra(196, 299)
    for (let i = 0; i < 4; i++) box(206 + i * 3, 280 + i * 6, 34 - i * 3, 1, p.accent)
    c.restore()
  }
  for (let i = 0; i < 5; i++) {
    const x = 224 + i * 8,
      y = 6 + Math.abs(2 - i) * 3
    line(x, 0, x, y, p.accent)
    diamond(x, y, 2, p.lamp)
    dot(x, y, white)
  }
  disc(240, 21, 13, gold[0])
  disc(240, 21, 12, gold[2])
  disc(240, 21, 11, p.accent)
  disc(240, 21, 10, p.wall)
  if (late) {
    star(240, 21, 8, gold[2])
    diamond(240, 21, 3, gold[3])
  } else {
    disc(240, 21, 8, ice[2], 7, 0.5)
    diamond(240, 21, 5, ice[3])
    diamond(240, 21, 3, ice[1])
  }
  for (let i = 0; i < 6; i++)
    for (const d of [-1, 1]) {
      const x = 240 + d * (18 - i * 2),
        y = 20 + i * 3
      diamond(x, y, 2, gold[1])
      line(x, y, x + d, y - 2, gold[3], 2)
    }
  lit(b, 240, 21, flame[2], 23)
}

const scenes = new Map<number, HTMLCanvasElement>()
export function background(round: number): HTMLCanvasElement {
  const stage = Math.min(11, Math.max(0, Math.floor((round - 1) / 5)))
  const cached = scenes.get(stage)
  if (cached) return cached
  const theme = stage < 8 ? 0 : stage < 10 ? 1 : 2
  const p = rooms[theme]
  const b = pixels(480, 300)
  floor(b, p, theme, stage)
  ;[lab, office, hall][theme](b, p, stage)
  scenes.set(stage, b.canvas)
  return b.canvas
}
