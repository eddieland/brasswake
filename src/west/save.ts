import { beatSec } from '../clock.ts'
import type { Game } from '../life.ts'

const key = 'brasswake.bellwick.1'

// The visit is local to this browser. Keep inspection spawns separate from a player's road.
export function remember(game: Game, query: URLSearchParams) {
    if (['boss', 'region', 'pose'].some((k) => query.has(k))) return () => {}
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
    // The sky advances even when nobody is playing. It does not claim the save.
    let saved = west.save(false)
    function write(force = false) {
        const now = Math.floor(state.time / beatSec)
        if (stale || state.flight || (!force && tick === now)) return
        tick = now
        const progress = west.save(false)
        if (progress === saved) return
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
