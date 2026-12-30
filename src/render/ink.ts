// Native pixels only. All geometry, including diagonals, resolves to integer texels.
export const ink = '#100f25',
  coal = '#2d2548',
  white = '#fff8db',
  hot = '#ff485e'
export const steel = ['#413560', '#6a659c', '#abb4dd', '#ecf3ff']
export const ruby = ['#6f234f', '#b93458', '#ff5b55', '#ffbb77']
export const amber = ['#853546', '#db633c', '#ffac42', '#ffeb83']
export const gold = ['#8e463f', '#c47a3c', '#ffcb54', '#fffaad']
export const mint = ['#14545d', '#148983', '#53eaba', '#bfffce']
export const ice = ['#2c4687', '#267cc2', '#52d3fa', '#d1ffff']
export const iris = ['#492e83', '#824dc2', '#bf84ff', '#f0caff']
export const rose = ['#822c77', '#c8449b', '#ff88be', '#ffe4eb']

// A compact 3×5 stencil for plates, book covers and score marks.
const marks: Record<string, string> = {
  '0': '75557',
  '1': '26227',
  '2': '71747',
  '3': '71717',
  '4': '55711',
  '5': '74717',
  '6': '74757',
  '7': '71122',
  '8': '75757',
  '9': '75717',
  '+': '02720',
  '!': '22202',
  '?': '71202',
  A: '25755',
  B: '65656',
  C: '74447',
  D: '65556',
  E: '74647',
  F: '74644',
  G: '74557',
  H: '55755',
  I: '72227',
  J: '11157',
  K: '55655',
  L: '44447',
  M: '57755',
  N: '57775',
  O: '75557',
  P: '75744',
  R: '75655',
  S: '74717',
  T: '72222',
  U: '55557',
  V: '55552',
  X: '55255',
  Y: '55222',
  Z: '71247',
  '-': '00700',
  '=': '07070',
  '/': '11244',
  '#': '57575',
  '<': '12421',
  '>': '42124',
}
export function pixels(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')!
  c.imageSmoothingEnabled = false
  const box = (x: number, y: number, width: number, height: number, color: string) => {
    c.fillStyle = color
    c.fillRect(Math.round(x), Math.round(y), width, height)
  }
  const dot = (x: number, y: number, color: string) => box(x, y, 1, 1, color)
  function line(x: number, y: number, u: number, v: number, color: string, thickness = 1) {
    const n = Math.max(Math.abs(u - x), Math.abs(v - y), 1)
    for (let i = 0; i <= n; i++)
      box(x + ((u - x) * i) / n, y + ((v - y) * i) / n, thickness, thickness, color)
  }
  function diamond(x: number, y: number, r: number, color: string) {
    for (let i = -r; i <= r; i++) box(x - r + Math.abs(i), y + i, 2 * (r - Math.abs(i)) + 1, 1, color)
  }
  function cut(x: number, y: number, width: number, height: number, color: string, bevel = 1) {
    box(x + bevel, y, width - 2 * bevel, height, color)
    box(x, y + bevel, width, height - 2 * bevel, color)
    for (let d = 1; d < bevel; d++) {
      box(x + d, y + bevel - d, width - 2 * d, 1, color)
      box(x + d, y + height - bevel + d - 1, width - 2 * d, 1, color)
    }
  }
  function disc(x: number, y: number, r: number, color: string, inner = 0, ratio = 1) {
    const ry = Math.round(r * ratio)
    for (let v = -ry; v <= ry; v++) {
      const dy = v / ratio,
        dx = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)))
      if (Math.abs(dy) >= inner) box(x - dx, y + v, 2 * dx + 1, 1, color)
      else {
        const gap = Math.floor(Math.sqrt(inner * inner - dy * dy))
        box(x - dx, y + v, dx - gap, 1, color)
        box(x + gap + 1, y + v, dx - gap, 1, color)
      }
    }
  }
  function star(x: number, y: number, r: number, color: string) {
    box(x - r, y, 2 * r + 1, 1, color)
    box(x, y - r, 1, 2 * r + 1, color)
    if (r > 2) box(x - 1, y - 1, 3, 3, color)
    dot(x, y, white)
  }
  function shade(x: number, y: number, width: number, height: number, p: string[], b = 1) {
    cut(x, y, width, height, p[0], b)
    cut(x, y, width - 1, height - 2, p[1], b)
    cut(x, y, width - 2, height - 3, p[2], b)
    box(x + b, y, Math.max(1, width - 2 * b - 2), 1, p[3])
    box(x, y + b, 1, Math.max(1, height - 2 * b - 3), p[3])
  }
  function label(s: string, x: number, y: number, color: string, scale = 1) {
    for (const letter of s) {
      const glyph = marks[letter]
      if (glyph)
        for (let row = 0; row < 5; row++)
          for (let col = 0; col < 3; col++) {
            if (+glyph[row] & (4 >> col)) box(x + scale * col, y + scale * row, scale, scale, color)
          }
      x += 4 * scale
    }
  }
  // Fill a closed contour with integer scan lines. No anti-aliased canvas paths.
  function poly(color: string, ...coords: number[]) {
    const rows = coords.filter((_, i) => i % 2)
    const hits: number[] = []
    const end = Math.max(...rows)
    for (let y = Math.min(...rows); y <= end; y++) {
      hits.length = 0
      for (let i = 0, j = coords.length - 2; i < coords.length; j = i, i += 2) {
        const a = coords[i + 1],
          b = coords[j + 1]
        if (y < a !== y < b) hits.push(Math.round(coords[i] + ((coords[j] - coords[i]) * (y - a)) / (b - a)))
      }
      hits.sort((a, b) => a - b)
      for (let i = 0; i < hits.length; i += 2) box(hits[i], y, hits[i + 1] - hits[i] + 1, 1, color)
    }
    for (let i = 0, j = coords.length - 2; i < coords.length; j = i, i += 2)
      line(coords[i], coords[i + 1], coords[j], coords[j + 1], color)
  }
  return { canvas, c, box, dot, line, cut, disc, star, shade, label, diamond, poly }
}
export type Brush = ReturnType<typeof pixels>
