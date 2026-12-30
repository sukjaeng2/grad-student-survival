import { pencil, surface, character, ink } from './pixelSprites'
// A 640 × 360 diorama. Draw fixed furnishings once, then animate individual light sources.
const g = surface(640, 360),
  { box: b, panel: p, line: l } = pencil(g)
let seed = 123
const rand = (n: number) => {
  seed = (1664525 * seed + 1013904223) >>> 0
  return (seed >>> 12) % n
}
const pink = '#ec8696',
  gold = '#ffce79',
  sun = '#ff9c64',
  mint = '#66e4de',
  violet = '#6f67a4'
const band = (x: number, y: number, w: number, h: number, colors: string[]) =>
  colors.forEach((c, i) => b(x, y + Math.floor((i * h) / colors.length), w, Math.ceil(h / colors.length), c))
function build() {
  b(0, 0, 640, 360, '#1b1a38')
  for (let i = 0; i < 80; i++) b(8 * i, 0, 1, 360, '#211f40')
  // Twilight through the laboratory windows
  p(254, 18, 390, 236, '#32315a', '#100f25')
  band(261, 24, 380, 212, [
    '#333871',
    '#3c438d',
    '#484e9f',
    '#5758ad',
    '#685ebb',
    '#8167bc',
    '#9c6cbe',
    '#b572b4',
    '#d27aa9',
    '#f0879b',
    '#ff9683',
    '#ffa06f',
    '#ffb477',
    '#ffce93',
  ])
  for (let i = 0; i < 104; i++) b(264 + rand(370), 25 + rand(102), rand(2) + 1, 1, i % 2 ? pink : '#b1b1f4')
  for (let i = 0; i < 26; i++) {
    const x = 270 + rand(365),
      y = 70 + rand(126),
      c = y < 128 ? '#a480c8' : '#ffaba2'
    b(x, y, 10 + rand(44), 2, c)
    b(x + 14, y - 2, rand(18), 2, c)
    b(x - 6, y + 4, rand(21), 1, c)
  }
  // Moon with a scalloped edge
  for (let y = -21; y <= 21; y++) {
    const w = Math.floor(Math.sqrt(21 * 21 - y * y))
    b(521 - w, 92 + y, w * 2, 1, '#fff0bf')
    const v = Math.floor(Math.sqrt(20 * 20 - (y + 4) ** 2))
    if (v > 0) b(529 - v, 92 + y, v * 2, 1, y < -4 ? '#685ebb' : '#8167bc')
  }
  for (let layer = 0; layer < 3; layer++) {
    for (let x = 260; x < 640; ) {
      const h = rand(46) + 55 - layer * 11,
        w = rand(20) + 12,
        y = 240 - h
      const c = ['#975f97', '#624e8b', '#34335f'][layer]
      b(x, y, w, h, c)
      b(x + 2, y - 2, w - 6, 2, c)
      if (rand(2)) b(x + 4, y - 10, 1, 12, c)
      for (let i = 3; i < w - 3; i += 5)
        for (let j = y + 5; j < 234; j += 7) if (rand(5) < 2) b(x + i, j, 3, 3, rand(4) ? '#b67ba3' : gold)
      x += w + rand(6)
    }
  }
  for (const x of [264, 371, 556, 629]) {
    b(x, 19, 11, 228, ink)
    b(x + 8, 24, 2, 210, '#4c4c7c')
    b(x - 1, 25, 1, 213, '#b984ab')
  }
  b(254, 116, 390, 5, '#32305a')
  b(254, 116, 390, 1, '#736899')
  b(253, 234, 390, 8, '#66517d')
  b(253, 237, 390, 12, '#312951')
  for (let i = 0; i < 3; i++) {
    b(260, 23 + i * 9, 390, 6, '#252447')
    b(260, 23 + i * 9, 390, 1, '#494974')
  }
  b(614, 35, 1, 52, '#bdb0d1')
  p(612, 85, 5, 8, gold)
  // Lab bench with wood grain, drawers and small drawers' catches
  b(244, 258, 400, 102, '#201e36')
  b(248, 259, 392, 12, '#ad6e72')
  b(245, 262, 395, 12, '#754459')
  b(248, 258, 392, 3, '#ffc18e')
  b(246, 274, 394, 5, '#42304e')
  for (let x = 260; x <= 640; x += 104) {
    p(x, 281, 101, 76, '#393459')
    for (let i = 0; i < 3; i++) {
      p(x + 3, 284 + 24 * i, 95, 22, '#534367')
      b(x + 4, 285 + 24 * i, 92, 2, '#75577b')
      p(x + 33, 291 + 24 * i, 34, 6, '#b57980')
    }
  }
  for (let i = 0; i < 96; i++) b(256 + rand(384), 263 + rand(9), 1 + rand(9), 1, '#8e5361')
  // Hanging task lamp, coil cable
  b(414, 0, 4, 78, ink)
  b(415, 54, 1, 23, '#585377')
  p(408, 76, 16, 13, '#515078')
  for (let i = 0; i < 12; i++) {
    b(404 - i, 84 + i, 24 + i * 2, 1, ink)
    b(406 - i, 84 + i, 20 + i * 2, 1, i < 4 ? '#65517b' : '#44365c')
  }
  b(393, 96, 46, 4, ink)
  b(397, 97, 38, 2, '#ffca74')
  b(407, 99, 17, 4, '#fff2c4')
  for (let i = 0; i < 154; i++) {
    const rad = 16 + (i >> 1)
    b(415 - rad, 100 + i, rad * 2, 1, '#ffbd6e16')
  }
  // Oscilloscope CRT, software console and keyboard
  p(303, 164, 102, 82, '#9380a7')
  p(306, 166, 95, 78, '#c7abc1', '#70577b')
  b(309, 166, 89, 2, '#ffd7bf')
  p(312, 172, 82, 58, '#594971')
  p(315, 175, 76, 52, '#132842')
  for (let x = 320; x < 388; x += 9) b(x, 180, 1, 42, '#1d3f57')
  for (let y = 181; y < 224; y += 8) b(318, y, 70, 1, '#1d3f57')
  for (let i = 0; i < 7; i++) {
    b(319, 180 + i * 5, 5 + rand(17), 2, i % 3 === 0 ? sun : mint)
  }
  for (let x = 344; x < 388; x++) b(x, 204 + Math.round(Math.sin(x * 0.35) * 9), 1, 2, mint)
  for (let i = 0; i < 4; i++) b(318 + i * 4, 234, 2, 5, '#624866')
  p(374, 233, 18, 7, '#645776')
  b(376, 235, 6, 2, mint)
  p(320, 245, 64, 9, '#786180')
  p(322, 252, 98, 7, '#b9a0af')
  for (let i = 0; i < 15; i++) b(326 + i * 6, 253, 4, 2, '#604c6d')
  // Microscope and a rack of vials
  p(567, 244, 56, 15, '#acb2ca')
  b(572, 246, 45, 3, '#f5d5c4')
  l(593, 239, 608, 222, ink, 9)
  l(608, 221, 597, 197, ink, 10)
  l(606, 222, 596, 198, '#9b8eb4', 7)
  p(575, 227, 34, 6, '#564e7c')
  p(586, 204, 9, 23, '#b7bdd9')
  l(578, 184, 595, 201, ink, 11)
  l(580, 186, 597, 203, '#aea7c2', 7)
  l(585, 181, 577, 189, ink, 4)
  p(590, 199, 15, 15, '#665783')
  p(594, 203, 7, 7, '#d5abc3')
  for (let i = 0; i < 4; i++) {
    const x = 535 + i * 9
    p(x, 227, 7, 29, '#d3dae2')
    b(x + 1, 236 + rand(6), 5, 15, [mint, pink, gold, violet][i])
    b(x + 2, 230, 1, 19, '#ffefdd')
    b(x, 226, 7, 3, '#594567')
  }
  p(532, 240, 40, 5, '#a7726c')
  p(532, 253, 40, 6, '#af8279')
  // Research journals, coffee, notes stuck to the monitor
  for (let i = 0; i < 4; i++) {
    const x = 273 + rand(12),
      y = 250 - i * 9
    p(x, y, 48, 10, [pink, '#7169af', mint, '#bb8a9c'][i])
    b(x + 4, y + 3, 43, 4, '#e5bfad')
    b(x + 6, y + 4, 40, 1, '#ba938d')
  }
  p(418, 241, 11, 12, pink)
  p(405, 234, 19, 25, '#d15c52')
  b(407, 236, 15, 2, '#ffdba6')
  b(409, 243, 5, 8, gold)
  b(383, 212, 14, 15, gold)
  b(383, 212, 14, 2, sun)
  b(385, 218, 9, 1, ink)
  b(385, 221, 6, 1, ink)
  // Foreground tiles
  for (let i = 0; i < 12; i++) {
    b(i * 60, 333, 59, 24, '#221e3c')
    b(i * 60, 333, 59, 1, '#443453')
  }
  // Left side fades behind the wordmark
  for (let x = 0; x < 390; x++) {
    const opacity = x < 236 ? 1 : Math.min(1, (391 - x) / 150)
    b(x, 0, 1, 360, 'rgba(21,19,46,' + opacity + ')')
  }
  for (let i = 0; i < 115; i++) {
    const x = rand(266),
      y = rand(360)
    b(x, y, rand(2) + 1, 1, '#373259')
  }
  for (let x = 0; x < 640; x += 2) b(x, 358, 1, 1, violet)
}
build()
export function titleScene(ctx: CanvasRenderingContext2D, t: number) {
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(g.canvas, 0, 0)
  const { box, star } = pencil(ctx)
  for (let i = 0; i < 8; i++)
    star(301 + i * 43, 56 + ((i * 19) % 68), '#ffd59b', Math.round(1.6 + Math.sin(t * 0.002 + i)))
  for (let i = 0; i < 3; i++) {
    const n = (Math.floor(t * 0.018) + i * 7) % 23
    box(411 + i * 3 + Math.round(Math.sin(n / 4) * 2), 233 - n, 2, 4, '#fff4d176')
  }
  const f = Math.floor(t / 260) % 6
  ctx.drawImage(character(true, 0, f), 353, 130, 224, 224)
  for (let i = 0; i < 6; i++)
    star(395 + i * 34, 274 + ((i * 33) % 65), i % 2 ? mint : gold, 1 + Math.round(Math.sin(i + t * 0.003)))
}
