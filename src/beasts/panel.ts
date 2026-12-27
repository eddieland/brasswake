import { text } from '../art.ts'
import { fighter, baseDamage, distance, maxDamage, styles } from '../combat/bout.ts'
import type { Order } from '../combat/bout.ts'
import type { Input } from '../input.ts'
import type { Icon } from '../menus/icons.ts'
import { picture } from '../menus/roll.ts'
import type { View } from '../renderer.ts'
import { gateAdvice, names } from './field.ts'
import { guidance, orderAvailable } from './guidance.ts'
import type { Road } from './field.ts'
import { trophy } from './prizes.ts'
import type { Contest } from './road.ts'
import { bird, encounters, gate, shelteredSalt, shrine } from './road.ts'
import { effects } from './spray.ts'

import './road.css'

function add(tag: string, parent: HTMLElement, cls = '') {
    const node = document.createElement(tag)
    node.className = cls
    parent.append(node)
    return node
}
function label(node: HTMLElement, value: string) {
    if (node.textContent !== value) {
        node.textContent = value
    }
}
const orders: Order[] = [...styles, 'answer', 'eat', 'flare', 'back', 'close']
const icons: Icon[] = ['knife', 'bow', 'rod', 'bell', 'roll', 'flare', 'back', 'close']
const labels = [...styles, 'Answer', 'Eat', 'Flare', 'Back', 'Close']

export function panel(
    ink: HTMLCanvasElement,
    view: View,
    road: Road,
    ui: Input,
    unlock: () => void,
    clearSound: () => void,
) {
    const c = ink.getContext('2d')
    if (!c) {
        throw new Error('Missing road overlay')
    }
    const root = document.createElement('div')
    root.id = 'road'
    document.body.append(root)
    function button(parent: HTMLElement, run: () => void, cls = '') {
        const b = document.createElement('button')
        b.className = cls
        parent.append(b)
        // Combat commits on press. The release may land on the far side of a tick.
        if (parent.tagName === 'NAV') {
            b.addEventListener('pointerdown', (e) => {
                if (e.isPrimary && e.button === 0 && !b.disabled && !document.hidden) {
                    unlock()
                    run()
                }
            })
            b.addEventListener('keydown', (e) => {
                if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
            })
        }
        b.addEventListener('click', (e) => {
            if (document.hidden || (parent.tagName === 'NAV' && e.detail > 0)) {
                return
            }
            unlock()
            run()
        })
        return b
    }
    const card = add('section', root, 'offer')
    const header = add('header', card)
    const title = add('h2', header)
    const kind = add('small', header)
    const close = button(header, () => road.dismiss(), 'dismiss')
    label(close, '×')
    close.setAttribute('aria-label', 'Leave in peace')
    const line = add('p', card)
    const offerTip = add('small', card, 'road-tip')
    const aside = add('aside', card)
    const jewel = document.createElement('canvas')
    jewel.height = jewel.width = 30
    jewel.setAttribute('aria-hidden', 'true')
    aside.append(jewel)
    const jewelInk = jewel.getContext('2d')
    let prizeIndex = -1
    const prize = add('b', aside)
    const risk = add('span', aside)
    const footer = add('footer', card)
    const gear = button(footer, () => road.changeKit())
    gear.setAttribute('aria-label', 'Change kit')
    const weapon = button(footer, () => {
        road.command(styles[(styles.indexOf(road.style) + 1) % styles.length] ?? 'Blade')
    })
    weapon.setAttribute('aria-label', 'Change weapon')
    gear.className = weapon.className = 'cycle'
    const start = button(footer, () => road.challenge(), 'challenge')
    const travel = add('footer', card, 'travel')
    const onward = button(travel, () => road.walkOn(), 'onward')
    const map = button(travel, () => {
        ui.open = 1
    })
    label(map, 'World map')
    const scores = add('section', root, 'scores')
    function score() {
        const side = add('div', scores, 'health')
        const caption = add('b', side)
        const bar = add('em', add('i', side))
        return (name: string, hp: number, max: number) => {
            label(caption, `${name}   ${hp} / ${max}`)
            bar.style.transform = `scaleX(${hp / max})`
        }
    }
    const mine = score()
    const theirs = score()
    function leaveFight() {
        clearSound()
        road.leaveFight()
        requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('#tool-1')?.focus())
    }
    const leave = button(scores, leaveFight, 'leave-fight')
    label(leave, 'Leave fight')
    globalThis.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && road.fight && !document.hidden) {
            leaveFight()
        }
    })
    const deck = add('section', root, 'orders')
    const read = add('div', deck)
    const warning = add('b', read, 'warning')
    const clock = add('i', add('div', read, 'clock'))
    const prompt = add('span', read)
    const ledger = add('small', read)
    const keys = add('nav', deck)
    const buttons = orders.map((order, i) => {
        const b = button(keys, () => road.command(order))
        picture(b, icons[i] ?? 'knife')
        b.append(labels[i] ?? '')
        const count = add('b', b)
        return { order, b, count }
    })
    const again = button(deck, () => road.retry(), 'again')
    label(again, 'Retry · same dice')
    const range = add('div', deck, 'range')
    let last: Contest | undefined
    let lastTick = -1
    let lastOrder: Order = 'wait'
    let lastTurn = false
    function fightPanel(g: Contest) {
        const { left: a, right: b, site, move, tick } = g
        const shifting = road.turn < 1.55
        clock.style.transform = `scaleX(${road.fraction})`
        if (g === last && lastTick === tick && road.order === lastOrder && lastTurn === shifting) {
            return
        }
        last = g
        lastTick = tick
        lastOrder = road.order
        lastTurn = shifting
        mine('You', a.hp, a.max)
        theirs(site.name, b.hp, b.max)
        const done = Boolean(road.result)
        again.hidden = !done
        range.hidden = done || site !== bird
        if (!range.hidden) {
            const now = distance(a, b)
            const after = g.projectedGap(road.order)
            const goal = move === 'fan' ? 'Shelter at 1' : move === 'bill' ? 'Safe at 3+' : 'Safe at 2'
            label(range, `Gap ${now} → ${after}  ·  ${goal}`)
        }
        keys.hidden = done
        clock.hidden = done
        ledger.hidden = !done
        if (done) {
            label(ledger, `Spent · ${road.spent}`)
            label(warning, road.result)
            label(prompt, road.lesson)
            return
        }

        const n = b.due - tick
        let hint = gateAdvice(move)
        if (move === 'pound') {
            if (a.tile === 0) {
                hint = 'At the wall · no room to Back'
            } else if (n === 2) {
                hint = 'Hold · Back next tick'
            } else {
                hint = g.cart && b.tile === 4 ? 'Back now · tip the cart' : 'Back now · dodge both fists'
            }
        } else if (g.bell) {
            if (!a.bells || a.muted || a.weapon !== a.home || g.caught) {
                hint = 'Brass wrist · light hit'
            } else if (n === 2) {
                hint = 'Brass wrist · Answer next tick'
            } else {
                const low = baseDamage(b)
                hint = `Answer now · risk ${low}–${maxDamage(b)}`
            }
        }
        const signal = shifting
            ? a.bells && !a.muted && a.weapon === a.home
                ? 'Other wrist · Answer the scoop!'
                : 'Brass now on the scoop'
            : n <= 2
              ? `${names[move]} · ${n === 1 ? 'next tick' : '2 ticks'}`
              : road.message || `Tick ${tick + 1}  ·  ${distance(a, b)} apart`
        label(warning, signal)
        const due = Math.max(1, a.due - tick)
        const next = road.order === 'wait' ? 'Auto' : labels[orders.indexOf(road.order)]
        const pursuing = site === bird && move !== 'fan' && n > 2 && g.projectedGap('wait') < distance(a, b)
        const timing = pursuing
            ? `She closes · ${names[move]} in ${n}`
            : `${next}  ·  Your swing in ${due}  ·  Theirs in ${n}`
        if (site === gate) {
            label(prompt, n <= 2 ? hint : timing)
        } else {
            const cue = guidance(g)
            label(prompt, road.order !== 'wait' ? `${next} queued · press again to clear` : cue?.text ?? timing)
        }
        for (const { order, b: btn, count } of buttons) {
            const num = order === 'answer' ? a.bells : order === 'eat' ? a.food : order === 'flare' ? a.charge : -1
            label(count, num < 0 ? '' : String(num))
            btn.disabled = !orderAvailable(g, order) || (order === 'Bow' && road.state.pack.shoulder)
            btn.setAttribute('aria-pressed', String(order === a.weapon))
            btn.dataset['queued'] = String(order === road.order)
        }
    }
    let lastStyle = ''
    let lastKit = ''
    let lastResult = ''
    const tap = ui.tap
    ui.tap = (x, y, held) => Boolean(road.fight) || tap(x, y, held)
    return () => {
        const { seen, fight, state } = road
        if (!fight) last = undefined
        const busy = ui.open !== -1 || ui.menu || state.flight
        if (root.hidden !== (!seen || busy)) {
            root.hidden = !seen || busy
        }
        if (!seen || busy) {
            return
        }
        if (card.hidden !== Boolean(fight)) {
            card.hidden = Boolean(fight)
        }
        if (deck.hidden !== !fight) {
            deck.hidden = scores.hidden = !fight
        }
        const { site } = seen
        if (fight) {
            fightPanel(fight)
            effects(c, view, road, fight)
            state.hits.draw(c, view, state.time, state.hero)
        } else {
            if (
                encounters[prizeIndex] === site &&
                road.style === lastStyle &&
                road.kit.name === lastKit &&
                road.result === lastResult
            ) {
                return
            }
            lastKit = road.kit.name
            lastResult = road.result
            label(title, road.result || site.name)
            label(kind, site.kind)
            label(line, road.lesson || site.note)
            const tip = site === shrine ? 'Two rolls. Save them for the tolls.' :
                site === bird ? `Get under Salt wind to take only ${shelteredSalt} damage.` : ''
            label(offerTip, tip)
            offerTip.hidden = !tip || Boolean(road.result)
            const index = encounters.indexOf(site)
            if (index !== prizeIndex && jewelInk) {
                jewelInk.clearRect(0, 0, 30, 30)
                trophy(jewelInk, index, 14, 14)
                prizeIndex = index
            }
            label(onward, road.nextSite ? `Walk on · ${road.nextSite.kind} →` : 'Road’s end · Crownfrost')
            label(prize, `Win · ${site.prize}`)
            const { build, level } = road.kit
            const loan = fighter(road.style, build, 2)
            loan.level = level
            label(
                risk,
                `Free · ${loan.hp} HP · ${loan.bells} bell${loan.bells === 1 ? '' : 's'} · Hit ${baseDamage(loan)}–${maxDamage(loan)}`,
            )
            label(gear, level === 1 ? 'Starter kit' : `Lv ${level} ${build === 'Half' ? 'mail' : 'light'}`)
            if (lastStyle !== road.style) {
                lastStyle = road.style
                label(weapon, road.style)
                picture(weapon, icons[styles.indexOf(road.style)] ?? 'knife')
            }
            label(start, road.result ? 'Fight again' : 'Fight')
        }
        if (site === gate && fight && fight.tick < 4) {
            text(
                c,
                view.width < 520 ? '“Ring when the brass swings!”' : 'Wall watch · “Ring when the brass swings!”',
                view.width / 2,
                view.height < 500 ? 116 : 95,
                '#ffe19a',
                14,
            )
        }
    }
}
