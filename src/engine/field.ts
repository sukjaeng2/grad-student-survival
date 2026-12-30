// Coordinates are relative to the researcher. One grid cell spans 64 world pixels.
export class Unit {
  x = 0
  y = 0
  dx = 0
  dy = 0
  dist = 0
  kind = 0
  id = 0
  hp = 0
  max = 0
  shield = 0
  speed = 0
  age = 0
  elite = false
  slow = 0
  chill = 0
  burn = 0
  weak = 0
  guard = 0
  hidden = 0
  flash = 0
  flag = 0
  pulse = 0
  paid = 0
  resist = -1
  contact = 0
  last = -1
  dead = false
  child = false
  init(id: number, kind: number, angle: number, distance: number, hp: number, speed: number, elite: boolean) {
    this.dx = Math.cos(angle)
    this.dy = Math.sin(angle)
    this.dist = distance
    this.x = this.dx * distance
    this.y = this.dy * distance
    this.kind = kind
    this.id = id
    this.max = this.hp = hp
    this.speed = speed
    this.elite = elite
    this.slow =
      this.chill =
      this.burn =
      this.weak =
      this.guard =
      this.hidden =
      this.flash =
      this.flag =
      this.paid =
      this.age =
      this.shield =
        0
    this.dead = this.child = false
    this.resist = this.last = -1
    this.contact = 0
    this.pulse = 90
    return this
  }
}
export class Pool<T> {
  free: T[] = []
  constructor(private factory: () => T) {}
  get() {
    return this.free.pop() ?? this.factory()
  }
  put(item: T) {
    this.free.push(item)
  }
}
export class Grid {
  private cells = Array.from({ length: 256 }, () => [] as Unit[])
  private used: Unit[][] = []
  clear() {
    for (const cell of this.used) cell.length = 0
    this.used.length = 0
  }
  add(e: Unit) {
    const cell = this.cells[8 + (e.x >> 6) + 16 * (8 + (e.y >> 6))]
    if (!cell.length) this.used.push(cell)
    cell.push(e)
  }
  near(x: number, y: number, r: number, fn: (e: Unit) => void) {
    const left = Math.max(0, 8 + ((x - r) >> 6)),
      right = Math.min(15, 8 + ((x + r) >> 6))
    const bottom = Math.min(15, 8 + ((y + r) >> 6))
    for (let j = Math.max(0, 8 + ((y - r) >> 6)); j <= bottom; j++)
      for (let i = left; i <= right; i++) {
        const cell = this.cells[i + j * 16]
        for (let k = 0; k < cell.length; k++) {
          const u = cell[k]
          if (!u.dead && (u.x - x) ** 2 + (u.y - y) ** 2 <= r * r) fn(u)
        }
      }
  }
}
export class Missile {
  x = 0
  y = 0
  target!: Unit
  uid = 0
  power = 0
  gun = 0
}
export type Visual = (
  type: string,
  x: number,
  y: number,
  n?: number,
  label?: string,
  fromX?: number,
  fromY?: number,
) => void
