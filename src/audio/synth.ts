// Original pulse-wave score. No recordings or external audio.
export class Synth {
  private ctx?: AudioContext
  private bus?: GainNode
  private beat = 0
  private last: Record<string, number> = {}
  volume = 0.32
  mute = false
  music = true
  combat = false
  start() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      this.ctx = new AudioContext()
      this.bus = this.ctx.createGain()
      this.bus.connect(this.ctx.destination)
      setInterval(() => this.score(), 190)
    }
    void this.ctx.resume().catch(() => {})
    this.apply()
  }
  apply() {
    if (this.bus) this.bus.gain.value = this.mute ? 0 : this.volume
  }
  private note(
    hz: number,
    duration: number,
    amp: number,
    type: OscillatorType = 'triangle',
    delay = 0,
    end = hz,
  ) {
    const c = this.ctx
    if (!c || !this.bus || this.mute || document.hidden) return
    const t = c.currentTime + delay,
      o = c.createOscillator(),
      a = c.createGain()
    o.type = type
    o.frequency.value = hz
    o.frequency.exponentialRampToValueAtTime(end, t + duration)
    a.gain.setValueAtTime(0.0001, t)
    a.gain.linearRampToValueAtTime(amp, t + 0.007)
    a.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    o.connect(a)
    a.connect(this.bus)
    o.start(t)
    o.stop(t + duration)
  }
  private score() {
    if (!this.music || this.mute || document.hidden) return
    const n = this.beat++ % 64
    const root = [146.83, 130.81, 98, 110, 146.83, 174.61, 130.81, 110][n >> 3]
    const chord = [0, 7, 12, 15, 19, 12, 7, 14]
    if (n % 4 === 0) this.note(root / 2, 0.52, 0.14)
    if (this.combat || n % 2 === 0) this.note(root * 2 ** (chord[n % 8] / 12), 0.23, 0.044, 'square')
    if (this.combat && n % 4 === 2) this.note(110, 0.11, 0.12, 'triangle', 0, 33)
    if (n % 16 === 13) this.note(root * 4, 0.36, 0.052)
  }
  sound(id: string) {
    const t = performance.now()
    if (t - (this.last[id] ?? -500) < (id === 'beam' || id === 'drop' ? 115 : 75)) return
    this.last[id] = t
    if (id === 'level' || id === 'award' || id === 'fusion') {
      const seq = id === 'award' ? [330, 495, 660, 825, 990, 1320] : [440, 554, 880, 1108]
      seq.forEach((f, i) => this.note(f, 0.35, 0.115, 'square', i * 0.084))
    } else if (id === 'break') {
      for (let i = 0; i < 4; i++) this.note(820 + i * 570, 0.16, 0.085, 'triangle', 0.017 * i, 400 + i * 250)
    } else if (id === 'hurt') this.note(150, 0.21, 0.11, 'sawtooth', 0, 39)
    else if (id === 'beam' || id === 'wave')
      this.note(id === 'beam' ? 760 : 280, 0.095, 0.055, 'square', 0, 85)
    else if (id === 'drop') this.note(960, 0.09, 0.05, 'triangle', 0, 1320)
    else if (id === 'stamp') {
      this.note(200, 0.14, 0.25, 'triangle', 0, 52)
      this.note(810, 0.23, 0.09, 'square', 0.11)
    } else if (id === 'phone') {
      for (let i = 0; i < 8; i++) this.note(i % 2 ? 760 : 940, 0.12, 0.11, 'square', i * 0.125)
    } else this.note(420, 0.095, 0.085, 'square', 0, 660)
  }
}
export const audio = new Synth()
