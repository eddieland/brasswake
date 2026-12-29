import { tickMs } from '../clock.ts'
import { distance } from '../combat/bout.ts'
import { places } from '../land.ts'
import type { Thing } from '../world.ts'

export type Page = typeof import('../main.ts')

const tidy = (s: string) => s.replace(/\s+/g, ' ').trim()
const same = (a: string, b: string) => tidy(a).toLowerCase() === tidy(b).toLowerCase()

function visible(node: HTMLElement) {
    const r = node.getBoundingClientRect()
    return r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth &&
        r.top < innerHeight && node.checkVisibility({ opacityProperty: true, visibilityProperty: true })
}
const shown = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector)).filter(visible)

function buttons() {
    return shown('button:enabled').map(button => {
        const face = tidy(button.innerText)
        const label = button.getAttribute('aria-label') ?? ''
        // Combat counters have their own element, sometimes on a second line.
        const name = button.matches('.bw-slot') ? label.split(',')[0]! : tidy(Array.from(button.childNodes).filter(n => n.nodeType === Node.TEXT_NODE)
            .map(n => n.textContent).join(' ')) || face || label
        const rect = button.getBoundingClientRect()
        const x = Math.floor(rect.left + rect.width / 2), y = Math.floor(rect.top + rect.height / 2)
        return { button, name, label, face, x, y }
    })
}

// The browser hit-tests both ends. A press can retire a control before
// release. In particular, never send that release to a detached button.
export function touch(x: number, y: number, expected: Element) {
    const down = document.elementFromPoint(x, y)
    if (!down || !expected.contains(down)) {
        const blocker = down?.closest('button, section, [id]') ?? down
        throw new Error(`Blocked at ${x},${y} by ${blocker?.id || blocker?.tagName || 'edge of screen'}`)
    }
    const send = (target: Element, type: string, buttons: number) => target.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, composed: true, pointerType: 'touch', isPrimary: true, pointerId: 2,
        button: 0, buttons, clientX: x, clientY: y, detail: type === 'click' ? 1 : 0, view: window,
    }))
    send(down, 'pointerdown', 1)
    const up = document.elementFromPoint(x, y)
    if (!up) throw new Error(`Lost release at ${x},${y}`)
    send(up, 'pointerup', 0)
    if (expected.contains(up)) send(up, 'click', 0)
}

export function press(name: string) {
    if (!name?.trim()) throw new Error('Give a button name')
    const choices = buttons()
    let options = choices.filter(b => [b.name, b.face, b.label].some(s => same(s, name)))
    if (!options.length) options = choices.filter(b => b.name.toLowerCase().startsWith(name.toLowerCase() + ' '))
    if (!options.length) throw new Error('No enabled button “' + name + '”')
    if (new Set(options.map(b => b.name)).size > 1) throw new Error('Ambiguous button “' + name + '”')
    const { button, x, y } = options[0]!
    touch(x, y, button)
}

// Hover names are public only where the normal picker will actually
// return that object. Never read an object's note or a resident's next line.
function nearby(page: Page, name?: string) {
    const { canvas, view, play, input, world } = page
    const { hero, flight } = play.state
    if (flight || play.fight || play.west.fight || input.ui.menu || input.ui.open !== -1) return []
    const candidates: { thing: Thing, distance: number }[] = []
    function consider(thing: Thing) {
        if (name && !same(thing.name, name)) return
        const d = Math.hypot(hero.x - thing.x, hero.z - thing.z)
        if (d <= (name ? 82 : 12)) candidates.push({ thing, distance: d })
    }
    for (const thing of world.objects) consider(thing)
    // The encounter camera clears passers-by from the lane even though
    // the crowd still simulates their routes for the rest of town.
    if (!play.audience) for (let i = 0, end = play.west.crowdEnd; i < end; i++) {
        const p = play.west.resident(i)
        if (p) consider(p.target)
    }
    candidates.sort((a, b) => a.distance - b.distance)
    const found = []
    const before = { ...input.ui }
    for (const { thing, distance } of candidates) {
        if (found.length >= (name ? 1 : 10)) break
        for (const fraction of [0.48, 0.73, 0.25]) {
            if (!view.project(thing.x, thing.y + thing.h * fraction, thing.z)) continue
            const x = Math.round(view.sx), y = Math.round(view.sy)
            if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight || document.elementFromPoint(x, y) !== canvas) continue
            input.pick(x, y)
            if (input.ui.hover !== thing) continue
            found.push({ name: thing.name, distance, x, y })
            break
        }
    }
    Object.assign(input.ui, before)
    return found
}

export function walk(page: Page, name: string, tap: (name: string) => void) {
    if (!name?.trim()) throw new Error('Give a destination name')
    const target = nearby(page, name)[0]
    if (target) return touch(target.x, target.y, page.canvas)
    // Check the atlas before leaving the current panel. Its opener is
    // labelled "Map" in town and "World map" at a roadside offer.
    const site = page.play.actors.find(a => same(a.site.name, name))?.site
    const atlas = document.querySelector('#atlas')?.closest('.bw-panel')
    const destination = Array.from(atlas?.querySelectorAll('button:not(#atlas, .exit)') ?? []).find(b => {
        const label = tidy(b.textContent)
        return same(label, name) || (site && (same(label, site.kind) || label.endsWith(site.name)))
    })
    if (!destination) throw new Error('No visible destination or map stop named “' + name + '”')
    if (page.input.ui.open !== 1) {
        const opener = buttons().find(b => same(b.name, 'Map') || same(b.name, 'World map'))
        if (!opener) throw new Error('Cannot walk to “' + name + '” from this view')
        tap(opener.name)
    }
    const stop = buttons().find(b => b.button === destination)
    if (!stop) throw new Error('Map stop “' + name + '” is unavailable')
    tap(stop.name)
}

export function look(page: Page, words: string[]) {
    const { play } = page
    const lines: string[] = []
    for (const node of shown('#intro, #town > header, #town .bw-panel, #town .bw-toast, #west, #road section, .well-gauge, #brass-caption, :popover-open')) {
        const text = tidy(node.innerText)
        if (text) lines.push(text)
    }
    // The combat overlay covers the town clock. Describe the light
    // and visible opponent without giving away an exact hidden hour.
    if (play.fight || play.state.flight) {
        const { time, shift, area } = play.state
        const light = 0.48 + Math.cos((time + shift) * Math.PI / 90) * 0.78
        lines.push([play.fight?.site.name, places[area]?.name, light < 0.25 ? 'Night' : 'Day'].filter(Boolean).join(' · '))
    }
    if (words.length) lines.push(words.map(word => '“' + tidy(word) + '”').join('  '))
    if (play.state.walking) lines.push('Walking')
    const g = play.fight ?? play.west.fight
    if (g && g.left.hp && g.right.hp && !play.result) {
        const fraction = play.fight ? play.fraction : play.west.fraction
        lines.push('Gap ' + distance(g.left, g.right) + ' · ' + Math.round((1 - fraction) * tickMs) + ' ms left this tick')
    }
    const near = nearby(page)
    if (near.length) lines.push('Near · ' + near.map(o => o.name + ' ' + o.distance.toFixed(1)).join(' · '))
    const controls = buttons().filter(b => b.button.contains(document.elementFromPoint(b.x, b.y)))
    const slots = controls.filter(b => b.button.matches('.bw-slot')).map(b => b.label)
    if (slots.length) lines.push('Slots · ' + slots.join(' | '))
    const names = controls.map(b => b.name)
    if (names.length) lines.push('Press · ' + [...new Set(names)].join(' | '))
    return lines.join('\n')
}
