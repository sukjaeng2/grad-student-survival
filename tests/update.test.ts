import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Updates } from '../src/ui/update'

const current = '1.0.0-mt000000'
const newer = '1.0.0-mu000000'
const older = '1.0.0-ms000000'
const reload = vi.fn()
const request = vi.fn<typeof fetch>()
const changed = vi.fn()
const response = (build: string) => Response.json({ build })
const flush = () => vi.advanceTimersByTimeAsync(0)
let updater: Updates
let title: boolean

function memory() {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  }
}
function open() {
  updater = new Updates(current, () => title, changed)
}

describe('release checks', () => {
  beforeEach(() => {
    title = true
    vi.useFakeTimers()
    vi.stubGlobal('window', new EventTarget())
    vi.stubGlobal('document', Object.assign(new EventTarget(), { hidden: false }))
    vi.stubGlobal('localStorage', memory())
    vi.stubGlobal('sessionStorage', memory())
    vi.stubGlobal('location', { reload })
    vi.stubGlobal('navigator', { onLine: true })
    vi.stubGlobal('fetch', request)
    request.mockImplementation(async () => response(current))
  })
  afterEach(() => {
    updater?.dispose()
    vi.unstubAllGlobals()
    vi.resetAllMocks()
    vi.useRealTimers()
  })

  it('checks relative to a Pages subdirectory on load, foreground and interval', async () => {
    open()
    await flush()
    expect(request).toHaveBeenCalledWith(
      './version.json',
      expect.objectContaining({
        cache: 'no-store',
        redirect: 'error',
        mode: 'same-origin',
      }),
    )
    expect(updater.enabled).toBe(true)
    expect(updater.status).toContain('최신')
    document.dispatchEvent(new Event('visibilitychange'))
    await flush()
    expect(request).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(300_000)
    expect(request).toHaveBeenCalledTimes(3)
    expect(reload).not.toHaveBeenCalled()
  })

  it('waits for the title, applying only once even when the CDN still serves old HTML', async () => {
    title = false
    request.mockImplementation(async () => response(newer))
    open()
    await flush()
    expect(updater.pending).toBe(true)
    updater.applyIfSafe()
    expect(reload).not.toHaveBeenCalled()
    title = true
    updater.applyIfSafe()
    expect(reload).toHaveBeenCalledOnce()
    updater.dispose()
    open()
    await flush()
    expect(updater.pending).toBe(false)
    expect(reload).toHaveBeenCalledOnce()
  })

  it('cancels a queued update and persists opt-out even across another visit', async () => {
    title = false
    request.mockImplementation(async () => response(newer))
    open()
    await flush()
    expect(updater.pending).toBe(true)
    updater.setEnabled(false)
    title = true
    updater.applyIfSafe()
    updater.dispose()
    open()
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(900_000)
    expect(updater.enabled).toBe(false)
    expect(request).toHaveBeenCalledOnce()
    expect(reload).not.toHaveBeenCalled()
    await updater.check(true)
    expect(reload).toHaveBeenCalledOnce()
    expect(updater.enabled).toBe(false)
  })

  it('aborts in-flight checks, ignoring results even when transport completes late', async () => {
    let done!: (r: Response) => void
    request.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          done = resolve
        }),
    )
    open()
    await flush()
    const signal = request.mock.calls[0][1]?.signal
    updater.setEnabled(false)
    expect(signal?.aborted).toBe(true)
    done(response(newer))
    await flush()
    expect(updater.pending).toBe(false)
    expect(reload).not.toHaveBeenCalled()
    updater.setEnabled(true)
    await flush()
    expect(request).toHaveBeenCalledTimes(2)
    updater.dispose()
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(900_000)
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('recovers from network failures, bad payloads and stale manifests', async () => {
    request
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockResolvedValueOnce(new Response('404', { status: 404 }))
      .mockResolvedValueOnce(Response.json({ build: {} }))
      .mockResolvedValueOnce(response(older))
    open()
    await flush()
    expect(updater.status).toContain('실패')
    await updater.check(true)
    await updater.check(true)
    await updater.check(true)
    expect(updater.pending).toBe(false)
    expect(reload).not.toHaveBeenCalled()
    await updater.check(true)
    expect(updater.status).toContain('최신')
  })

  it('does not loop when browser storage is blocked', async () => {
    vi.stubGlobal('sessionStorage', {
      getItem() {
        throw new Error('blocked')
      },
    })
    request.mockImplementation(async () => response(newer))
    open()
    await flush()
    expect(reload).not.toHaveBeenCalled()
    expect(updater.status).toContain('직접')
  })
})
