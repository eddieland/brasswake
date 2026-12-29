import { photograph, size } from './photo.ts'
import type { Size } from './photo.ts'
import { look, press, walk } from './player.ts'
import type { Page } from './player.ts'
import { milliseconds, timeline } from './time.ts'
import type { Duration } from './time.ts'
import type { Visit } from './visit.ts'

type Entry = { population: string } | { ms: number } | { press: string } | { walk: string } | { size: Size }
    | { event: string, init: PointerEventInit & KeyboardEventInit & WheelEventInit, target: string }
export interface Replay {
    version: 1
    visit: Visit
    size: Size
    tape: Entry[]
}
export interface Snapshot extends Replay {
    time: number
    progress: ReturnType<Page['play']['west']['snapshot']>
    state: Page['play']['state']
    fight: Page['play']['fight'] | Page['play']['west']['fight'] | null
    order: string
    fraction: number
}
type Condition = 'end' | 'arrive' | 'fight' | { line: string } | ((visible: string) => boolean)
const plain = (value: unknown) => JSON.parse(JSON.stringify(value))

export function session(page: Page, initial: Replay) {
    const { play, input, song } = page
    const { state, west } = play
    const clock = timeline()
    // The checkpoint is readable JSON. The tape is the lossless part:
    // it recreates private routes, timers, pending work and RNG positions
    // without a second implementation of any of those state machines.
    const tape: Entry[] = []
    function checkpoint() {
        return {
            version: initial.version, visit: initial.visit, size: initial.size, tape,
            time: clock.ms, progress: west.snapshot(), state: { ...state, people: state.people.slice(0, state.count) },
            fight: play.fight ?? west.fight ?? null, order: play.fight ? play.order : west.order,
            fraction: west.fight ? west.fraction : play.fraction,
        } satisfies Snapshot
    }
    const words: string[] = []
    let dimensions = initial.size
    function sync(dt = 0, draw = false) {
        words.length = 0
        page.present(clock.ms / 1000, dt, false, 0, words)
        if (draw) page.present(clock.ms / 1000, 0, true)
        clock.styles()
    }
    function settle() {
        page.update(clock.ms / 1000, 0)
        sync()
    }
    function resize(next: Size) {
        dimensions = size(dimensions, next)
        const frame = window.frameElement as HTMLIFrameElement
        frame.width = String(dimensions.width)
        frame.height = String(dimensions.height)
        frame.getBoundingClientRect()
        page.resize()
        sync()
    }
    function advance(ms: number, draw = false, stop?: () => boolean) {
        const before = clock.ms
        clock.advance(milliseconds({ ms }), page.update, stop)
        const elapsed = clock.ms - before
        sync(elapsed / 1000, draw)
        if (elapsed) tape.push({ ms: elapsed })
    }
    function tap(name: string) {
        press(name)
        tape.push({ press: name })
        settle()
    }
    function go(name: string) {
        const before = tape.length
        walk(page, name, tap)
        if (tape.length === before) {
            tape.push({ walk: name })
            settle()
        }
    }
    function visible() {
        return look(page, words)
    }
    function until(test: Condition, limit: Duration = 300) {
        const max = milliseconds(limit)
        const start = clock.ms
        function check() {
            const g = play.fight ?? west.fight
            if (typeof test === 'function') return test(visible())
            if (test === 'end') return !!play.result || !g || !g.left.hp || !g.right.hp
            if (test === 'arrive') return !state.walking && !play.destination && !west.way && !state.flight
            if (test === 'fight') return !!g
            if (typeof test?.line === 'string' && test.line) return visible().includes(test.line)
            throw new Error('Use end, arrive, fight, {line: text} or a predicate')
        }
        while (!check()) {
            const remaining = max - (clock.ms - start)
            if (remaining <= 0) return { met: false, ms: max }
            // These predicates need no layout, poses or panel refresh.
            if (typeof test === 'string') advance(remaining, false, check)
            else advance(Math.min(100, remaining))
        }
        return { met: true, ms: clock.ms - start }
    }

    // Trusted input during a live visit must survive a restore too. Re-dispatch
    // at the saved point or keyboard focus, never invoke a game command.
    function track(e: Event) {
        if (!e.isTrusted || !(e.target instanceof Element)) return
        const target = e.target.id
        if (e.type === 'input' && e.target instanceof HTMLInputElement) {
            tape.push({ population: e.target.value })
        } else if (e instanceof KeyboardEvent) {
            tape.push({ event: e.type, target, init: { key: e.key, repeat: e.repeat } })
        } else if (e instanceof MouseEvent) {
            const { clientX, clientY, button, buttons, detail } = e
            const init = { clientX, clientY, button, buttons, detail,
                ...(e instanceof PointerEvent && { pointerId: e.pointerId, pointerType: e.pointerType, isPrimary: e.isPrimary }),
                ...(e instanceof WheelEvent && { deltaY: e.deltaY }) }
            tape.push({ event: e.type, target, init })
        } else return
        queueMicrotask(settle)
    }
    function replay(entry: Entry) {
        if ('press' in entry) tap(entry.press)
        else if ('walk' in entry) go(entry.walk)
        else if ('ms' in entry) advance(entry.ms)
        else if ('population' in entry) {
            const slider = document.querySelector<HTMLInputElement>('#population')!
            slider.value = entry.population
            slider.dispatchEvent(new Event('input', { bubbles: true }))
            tape.push(entry)
            settle()
        } else if ('size' in entry) {
            resize(entry.size)
            tape.push(entry)
        } else {
            const { event, target, init } = entry
            const options = { ...init, bubbles: true, cancelable: true }
            const key = event === 'keydown' || event === 'keyup'
            const node = document.getElementById(target) ?? (key ? document.activeElement :
                document.elementFromPoint(init.clientX ?? 0, init.clientY ?? 0))
            node?.dispatchEvent(key ? new KeyboardEvent(event, options) : event === 'wheel' ?
                new WheelEvent(event, options) : new PointerEvent(event, options))
            tape.push(entry)
            settle()
        }
    }
    settle()
    for (const entry of initial.tape) replay(entry)
    for (const type of ['input', 'pointerdown', 'pointerup', 'pointermove', 'pointercancel', 'click', 'keydown', 'keyup', 'wheel']) {
        document.addEventListener(type, track, true)
    }

    return {
        step(amount: Duration) { advance(milliseconds(amount)) },
        frame(ms: number) { advance(ms, true) },
        sample(duration: Duration) {
            const start = performance.now()
            advance(milliseconds(duration), true)
            return { ...page.counts, ms: performance.now() - start }
        },
        look: visible, press: tap, walk: go, until,
        save(): Snapshot { return plain(checkpoint()) },
        inspect() {
            return plain({
                ...play, ...checkpoint(), objects: page.world.objects, ui: input.ui,
                audio: song.out, quality: page.quality, size: dimensions, timers: clock.pending(), visible: visible(),
            })
        },
        async shot(options: Partial<Size>) {
            const next = size(dimensions, options)
            if (next.width !== dimensions.width || next.height !== dimensions.height || next.dpr !== dimensions.dpr) {
                resize(next)
                tape.push({ size: next })
            }
            return photograph(page, dimensions, () => sync(0, true))
        },
    }
}
export type Session = ReturnType<typeof session>
