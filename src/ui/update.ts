const prefKey = 'grad-survival:auto-update'
const attemptedKey = 'grad-survival:last-reload'
const intervalMs = 5 * 60_000
const off = '자동 확인 꺼짐'

// The suffix is Date.now().toString(36) in vite.config.ts. Ignore older CDN copies.
function timestamp(build: string): number {
  const suffix = /^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.]+)*-([a-z0-9]{8,10})$/.exec(build)
  if (!suffix) throw new Error('Invalid release ID')
  return parseInt(suffix[1], 36)
}

export class Updates {
  enabled = false
  status = off
  private target = ''
  private request?: AbortController
  private timer?: ReturnType<typeof setInterval>
  private disposed = false

  constructor(
    private build: string,
    private safe: () => boolean,
    private changed: () => void,
  ) {
    if (typeof location !== 'undefined' && location.protocol === 'file:') {
      this.status = '오프라인 파일 · 웹에서만 업데이트 가능'
      return
    }
    window.addEventListener('storage', this.storage)
    try {
      if (localStorage.getItem(prefKey) !== 'off') this.start()
    } catch {
      this.status = '설정 저장 불가 · 자동 확인 꺼짐'
    }
  }

  get pending() {
    return this.target !== ''
  }

  private storage = (event: StorageEvent) => {
    if (event.key === prefKey) this.configure(event.newValue !== 'off')
  }

  private refresh = () => {
    if (document.hidden) return
    if (this.pending) this.applyIfSafe()
    else void this.check()
  }

  private start() {
    this.enabled = true
    this.status = '새 버전 확인 중'
    this.timer = setInterval(this.refresh, intervalMs)
    document.addEventListener('visibilitychange', this.refresh)
    void this.check()
  }

  private stop() {
    this.enabled = false
    this.status = off
    clearInterval(this.timer)
    document.removeEventListener('visibilitychange', this.refresh)
    this.request?.abort()
    this.request = undefined
    this.target = ''
  }

  private configure(on: boolean) {
    this.stop()
    if (on) this.start()
    this.changed()
  }

  setEnabled(on: boolean) {
    if (this.disposed) return
    try {
      localStorage.setItem(prefKey, on ? 'on' : 'off')
    } catch {
      this.stop()
      this.status = '저장 실패 · 이 탭에서만 끔'
      this.changed()
      return
    }
    this.configure(on)
  }

  async check(manual = false) {
    if (this.disposed || (!manual && (!this.enabled || this.request))) return
    this.request?.abort()
    const controller = new AbortController()
    this.request = controller
    const timeout = setTimeout(() => controller.abort(), 10_000)
    if (manual) {
      this.status = '새 버전 확인 중'
      this.changed()
    }
    try {
      const response = await fetch('./version.json', {
        cache: 'no-store',
        mode: 'same-origin',
        redirect: 'error',
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('Manifest unavailable')
      const { build } = await response.json()
      if (controller !== this.request) return
      if (controller.signal.aborted || typeof build !== 'string' || build.length > 80) {
        throw new Error('Invalid update')
      }
      this.target = timestamp(build) > timestamp(this.build) ? build : ''
      this.status = this.pending ? '타이틀 복귀 시 업데이트' : '최신 버전입니다'
    } catch {
      if (controller !== this.request) return
      this.status = '확인 실패 · 연결을 확인하세요'
      this.target = ''
    } finally {
      clearTimeout(timeout)
    }
    this.request = undefined
    this.changed()
    this.applyIfSafe()
  }

  applyIfSafe() {
    if (!this.pending || this.disposed || document.hidden || !navigator.onLine || !this.safe()) return
    const target = this.target
    this.target = ''
    // A stale index.html must not send the game into a reload loop.
    try {
      if (sessionStorage.getItem(attemptedKey) === target) {
        this.status = '배포 반영 중 · 잠시 후 새로고침'
        this.changed()
        return
      }
      sessionStorage.setItem(attemptedKey, target)
    } catch {
      this.status = '직접 새로고침해 주세요'
      this.changed()
      return
    }
    location.reload()
  }

  dispose() {
    this.disposed = true
    this.stop()
    window.removeEventListener('storage', this.storage)
  }
}
