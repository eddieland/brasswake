import { beatSec } from '../clock.ts'
import type { Game } from '../life.ts'

// The visit is local to this browser. Keep inspection spawns separate from a player's road.
export function remember(game: Game, query: URLSearchParams) {
    const boss = query.get('boss')
    const east = boss === 'rutsow' || boss === 'well'
    if ((query.has('boss') && !east) || query.has('region') || query.has('pose')) return () => {}
    // Try the newly lit road without touching the player's Bellwick visit.
    const trial = !east && query.has('lodge')
    const key = east ? `brasswake.${boss}.1` : trial ? 'brasswake.lodge.1' : 'brasswake.bellwick.1'
    const { west, state } = game
    let last: string | null = null
    let tick = -1
    let stale = false
    let unavailable = false
    try {
        last = localStorage.getItem(key)
        if (last) west.restore(last)
    } catch {
        game.tell('Could not read the last visit.')
    }
    west.wake(trial && !last)
    // Avoid competing writes on every idle tick. Record a crossed deadline at
    // once and the exact remaining ticks with any action or when hiding the tab.
    function stamp() {
        const s = west.snapshot(false)
        const { train } = s.data
        return JSON.stringify({ ...s, data: { ...s.data, train: { ...train, left: train.left > 0, oil: train.oil > 0 } } })
    }
    const remaining = () => west.data.train.left + west.data.train.oil
    let saved = stamp()
    let left = remaining()
    function write(force = false) {
        const now = Math.floor(state.time / beatSec)
        if (stale || state.flight || (!force && tick === now)) return
        tick = now
        const progress = stamp()
        if (progress === saved && (!force || left === remaining())) return
        try {
            // An older tab must never put an installed ladder back on a shoulder.
            if (localStorage.getItem(key) !== last) {
                stale = true
                game.tell('Another tab saved a newer visit. Reload this one to continue.')
                return
            }
            const text = west.save()
            localStorage.setItem(key, text)
            last = text
            saved = progress
            left = remaining()
            if (unavailable) game.tell('Visit saved.')
            unavailable = false
        } catch (error) {
            if (!unavailable) {
                const full = error instanceof DOMException && error.name === 'QuotaExceededError'
                game.tell(full ? 'No room to save this visit in your browser.' : 'Browser storage is unavailable.')
                unavailable = true
            }
        }
    }
    window.addEventListener('pagehide', () => write(true))
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) write(true)
    })
    return write
}
