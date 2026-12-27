import { tickMs } from '../clock.ts'

export type Duration = number | { ms: number }
export function milliseconds(amount: Duration) {
    const n = typeof amount === 'number' ? amount * tickMs : amount?.ms
    if (!Number.isSafeInteger(n) || n < 0 || (typeof amount === 'number' && !Number.isInteger(amount))) {
        throw new Error('Expected nonnegative whole ticks or {ms: whole milliseconds}')
    }
    return n
}

// Only the disposable game frame uses this queue. The parent still has
// real animation frames for presentation and measuring elapsed wall time.
export function timeline() {
    let now = 0
    let id = 0
    const jobs = new Map<number, { due: number, run: () => void }>()
    function add(run: () => void, ms: number) {
        jobs.set(++id, { due: now + Math.max(1, ms), run })
        return id
    }
    const frame: Window = window
    frame.setTimeout = (fn: TimerHandler, delay = 0, ...args: unknown[]) => {
        if (typeof fn !== 'function') throw new Error('Expected a timer callback')
        return add(() => fn(...args), delay)
    }
    frame.clearTimeout = (key = 0) => { jobs.delete(key) }
    window.requestAnimationFrame = fn => add(() => fn(now), 16)
    frame.cancelAnimationFrame = frame.clearTimeout

    const starts = new WeakMap<Animation, number>()
    function styles() {
        for (const a of document.getAnimations()) {
            if (!starts.has(a)) {
                a.pause()
                starts.set(a, now)
            }
            a.currentTime = now - starts.get(a)!
        }
    }
    function advance(ms: number, update: (t: number, dt: number) => void, stop?: () => boolean) {
        const end = now + ms
        // One tenth of a second samples both the warning and the impact.
        // Never feed a full beat to a resolver that can resolve only once.
        while (now < end) {
            let next = Math.min(end, now + 100)
            for (const job of jobs.values()) next = Math.min(next, job.due)
            const dt = (next - now) / 1000
            now = next
            update(now / 1000, dt)
            for (const [key, job] of jobs) {
                if (job.due > now) continue
                jobs.delete(key)
                job.run()
            }
            if (stop?.()) break
        }
    }
    return { advance, styles, get ms() { return now }, pending: () => Array.from(jobs.values(), j => j.due) }
}
