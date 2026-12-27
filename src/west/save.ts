import { beatSec } from '../clock.ts'
import type { Game } from '../life.ts'

const key = 'brasswake.bellwick.1'

// The visit is local to this browser. Keep inspection spawns separate from a player's road.
export function remember(game: Game, query: URLSearchParams) {
    if (['boss', 'region', 'pose'].some((k) => query.has(k))) return () => {}
    const { west, state } = game
    let last: string | null = null
    let tick = -1
    let failed = false
    try {
        last = localStorage.getItem(key)
        if (last) west.restore(last)
    } catch {
        game.tell('Could not read the last visit.')
    }
    function write(force = false) {
        const now = Math.floor(state.time / beatSec)
        if (failed || state.flight || (!force && tick === now)) return
        tick = now
        const text = west.save()
        if (text === last) return
        try {
            // An older tab must never put an installed ladder back on a shoulder.
            if (localStorage.getItem(key) !== last) {
                failed = true
                game.tell('Another tab saved a newer visit. Reload this one to continue.')
                return
            }
            localStorage.setItem(key, text)
            last = text
        } catch {
            failed = true
            game.tell('No room to save this visit in your browser.')
        }
    }
    window.addEventListener('pagehide', () => write(true))
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) write(true)
    })
    return write
}
