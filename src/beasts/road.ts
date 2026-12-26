import { distance, exchange, fighter, spendRoll } from '../combat/bout.ts'
import type { Order, Style, Stroke } from '../combat/bout.ts'

export const encounters = [
    {
        id: 'ape',
        name: 'Brinehand',
        kind: 'Giant ape',
        x: 0,
        z: -29,
        height: 5.7,
        radius: 2.25,
        hp: 101,
        note: 'The salt bell sounds like his missing troop.',
        prize: 'Salt bell',
    },
    {
        id: '2',
        name: 'Sievewing',
        kind: 'Salt fisher',
        x: -7,
        z: -41,
        height: 6.1,
        radius: 2.3,
        hp: 105,
        note: 'She still feeds the empty nest.',
        prize: 'Sieve plume',
    },
    {
        id: '3',
        name: 'Ninth Toll',
        kind: 'Road shrine',
        x: -10,
        z: -54,
        height: 6.4,
        radius: 2.3,
        hp: 91,
        note: 'He takes bread for eight sealed mouths.',
        prize: 'Toll weight',
    },
] as const
export type Site = (typeof encounters)[number]
export const [gate, bird, shrine] = encounters

// Trained visitors can also borrow the yard’s one-bell mail. The town saves no progression.
export const kits = [
    { name: 'New', level: 1, build: 'Pure' },
    { name: '5 h pure', level: 15, build: 'Pure' },
    { name: '15 h pure', level: 40, build: 'Pure' },
    { name: '5 h mail', level: 15, build: 'Half' },
    { name: '15 h mail', level: 40, build: 'Half' },
] as const
export type Kit = (typeof kits)[number]
export const moves = {
    sweep: { reach: 2, low: 7, spread: 5, speed: 4 },
    scoop: { reach: 2, low: 7, spread: 5, speed: 4 },
    pound: { reach: 1, low: 21, spread: 6, speed: 5 },
    fan: { reach: 7, minimum: 2, low: 15, spread: 6, speed: 5 },
    bill: { reach: 2, planted: true, low: 16, spread: 6, speed: 4 },
    hook: { reach: 7, blindSpot: 2, low: 14, spread: 5, speed: 4 },
    knell: { reach: 7, low: 5, spread: 4, speed: 4 },
    vow: { reach: 7, low: 17, spread: 5, speed: 5 },
    toll: { reach: 7, low: 17, spread: 5, speed: 5 },
} satisfies Record<string, Stroke>
export type Move = keyof typeof moves
export const shelteredSalt = 9
const light = { ...moves.sweep, low: 1, spread: 4 }
const sequence: Move[] = ['sweep', 'pound', 'scoop', 'pound']

export function contest(site: Site, kit: Kit, style: Style, seed: number) {
    const left = fighter(style, kit.build, 2)
    left.level = kit.level
    const right = fighter('Hoof', 'Round', 5)
    right.max = right.hp = site.hp
    right.due = 4
    const match = exchange(left, right, seed)
    // Pick a shoulder without advancing the four combat draws. Same rolls keeps the opening.
    let count = seed & 0x20000000 ? 2 : 0
    let move: Move = site === bird ? 'fan' : site === shrine ? 'toll' : count ? 'scoop' : 'sweep'
    let changed = false
    let caught = false
    let cart = true
    let intact = true
    let bowed = false
    function setStroke() {
        right.stroke = (move === 'sweep' && !changed) || (move === 'scoop' && changed) ? light : moves[move]
    }
    setStroke()
    function pursuit(): Order {
        if (site === shrine) {
            return 'wait'
        }
        if (move === 'fan') {
            return right.due - match.tick === 2 ? 'back' : 'wait'
        }
        // Leave a pocket for the hook even if the previous retreat ended at the wall.
        if (move === 'hook' && !left.tile && right.tile <= 2 && right.due - match.tick > 2) {
            return right.tile === 1 ? 'back' : 'wait'
        }
        // Feet planted for both ticks of the stab and the hook.
        if (site === bird && right.due - match.tick <= 2) return 'wait'
        return distance(left, right) > 1 ? 'close' : 'wait'
    }
    function step(order: Order) {
        const incoming = move
        const bell = right.stroke === light
        const beats = right.due - match.tick
        const payment = left.food > 0 && order === 'eat' && move === 'toll' && beats === 1
        const kept = move === 'vow' && beats === 1 && bowed && order === 'wait'
        if (move === 'vow' && beats === 2) bowed = order === 'close'
        // A whole roll may be given away even in perfect health. The yard only eats when hurt.
        if (payment && left.hp === left.max) {
            spendRoll(left, match.tick + 1)
        }
        if (payment || kept) {
            right.due++
        }
        const result = match.step(order, pursuit())
        const { a, b, tick } = result
        // One tile shelters the visitor from the full gust. The salt still lands.
        const salted = incoming === 'fan' && b.contact === 'Short'
        if (salted) {
            b.damage = shelteredSalt
            left.hp = Math.max(0, left.hp - shelteredSalt)
        }
        let aid = 0
        let burst = false
        let turn = false
        let intervention = false
        if (b.attempt || payment || kept) {
            if (payment || kept) {
                right.due = tick + moves[incoming].speed
            }
            if (right.hp > 0 && left.hp > 0) {
                if (bell && a.first && !caught) {
                    // The two gate archers get one clear shot apiece when the brass wrist rings.
                    aid = 10
                    caught = true
                    right.due += 2
                }
                if (incoming === 'pound' && b.contact === 'Short' && cart && right.tile === 4) {
                    cart = false
                    burst = true
                    aid = 7
                    right.due += 3
                }
                if (intact && ((incoming === 'bill' && b.contact === 'Short') || (incoming === 'knell' && a.first))) {
                    intervention = true
                    intact = false
                    aid = 12
                    right.due += 3
                }
                right.hp = Math.max(0, right.hp - aid)
            }
            count++
            if (site === gate) {
                move = sequence[count % sequence.length] ?? 'sweep'
            }
            if (site === bird) {
                move = incoming === 'fan' ? 'bill' : incoming === 'bill' ? 'hook' : 'fan'
            }
            if (site === shrine) {
                bowed = false
                move = incoming === 'toll' ? 'knell' : incoming === 'knell' ? 'vow' : 'toll'
            }
        }
        // Never change the wager during a tell. Finish it, then move the cuff during the display.
        if (site === gate && !changed && right.hp > 0 && right.hp <= right.max / 2 && right.due - tick > 2) {
            turn = true
            changed = true
            caught = false
            right.due += 2
        }
        setStroke()
        return { ...result, incoming, aid, turn, burst, payment, kept, intervention, bell, salted }
    }
    return {
        site,
        kit,
        match,
        left,
        right,
        step,
        // Preview the same simultaneous steps, including her hop and automatic pursuit.
        projectedGap(order: Order) {
            const { left, right } = match.preview(order, pursuit())
            return distance(left, right)
        },
        get canAnswer() {
            return match.preview('answer', pursuit()).a.first
        },
        get tick() {
            return match.tick
        },
        get move() {
            return move
        },
        get changed() {
            return changed
        },
        get bell() {
            return right.stroke === light
        },
        get cart() {
            return cart
        },
        get intact() {
            return intact
        },
        get bowed() {
            return bowed
        },
        get caught() {
            return caught
        },
    }
}
export type Contest = ReturnType<typeof contest>
