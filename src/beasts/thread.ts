import type { Bout, Stroke } from '../combat/bout.ts'
import { dice } from '../mesh.ts'

export const pinlouse = {
    id: 'pinlouse',
    name: 'Pinlouse',
    kind: 'Pin beetle',
    x: -8,
    z: 38,
    height: 2.45,
    radius: 1.27,
    hp: 38,
    note: 'He pins the crack shut, two stitches at a time.',
    prize: 'Eye pin',
} as const
export const skeinling = {
    id: 'skeinling',
    name: 'Skeinling',
    kind: 'Silk runner',
    x: -21,
    z: 38,
    height: 3.2,
    radius: 1.45,
    hp: 56,
    note: 'She runs fresh silk up to the split in the road.',
    prize: 'Silk tuft',
} as const
export const purl = {
    id: 'purl',
    name: 'Mother Purl',
    kind: 'Ash weaver',
    x: -35,
    z: 38,
    height: 8.06,
    radius: 2.4,
    hp: 104,
    note: 'She sews the crack shut before the hot ash rises.',
    prize: 'Cinder spool',
} as const
export const seam = [pinlouse, skeinling, purl] as const
export const threadGoal = 3

export type Needle = 'pin' | 'fork' | 'pull'
type Stitch = 'bound' | 'snapped' | 'missed' | 'pierced' | 'clear'

// Each needle marks the boots two ticks out. The same footprint belongs
// to the returning thread, even if the visitor crossed it in the meantime.
export function sewing(site: (typeof seam)[number], match: Bout, seed: number) {
    const { left, right } = match
    const pair = dice(seed ^ 0xaced)
    const rethread = dice(seed ^ 0xc1de)
    let move: Needle = 'pin'
    let mark: number | undefined
    let broken = 0
    let bound = 0
    let count = 0
    let first: 'pin' | 'fork' = 'pin'

    function stroke(): Stroke {
        const low = site === pinlouse ? 4 : site === skeinling ? 6 : move === 'pin' ? 7 : 10
        const base = { planted: true, sure: true, low, spread: 4, speed: 4 }
        if (mark === undefined) return { ...base, reach: 7 }
        // The tailors stay planted. This turns the marked tile into
        // the ordinary exchange's inclusive near and far limits. Answer
        // only wins priority when the two attacks really meet.
        const gap = right.tile - mark
        if (move === 'pull') {
            // As at Sievewing, an automatic step won't spoil the pocket.
            if (site === skeinling) return { ...base, reach: 7, blindSpot: gap }
            return { ...base, minimum: Math.max(1, gap - 2), reach: gap + 2, blindSpot: gap }
        }
        const width = move === 'fork' ? 1 : 0
        return { ...base, minimum: Math.max(1, gap - width), reach: gap + width }
    }

    function needle(delay: number) {
        mark = undefined
        // Each pair uses both hands once in shuffled order. Its draw
        // never changes the yard's four rolls per tick.
        move = 'pin'
        if (site === purl) {
            if (!(count % 2)) first = pair() < 0.5 ? 'pin' : 'fork'
            move = count % 2 === 0 ? first : first === 'pin' ? 'fork' : 'pin'
        }
        count++
        right.due = match.tick + delay
    }
    needle(4)
    right.stroke = stroke()

    function resolve({ b, tick }: ReturnType<Bout['step']>): Stitch | undefined {
        let result: Stitch | undefined
        if (b.contact) {
            const clear = b.contact === 'Short'
            const tight = site === purl && (bound + broken >= 2 || right.hp <= right.max / 2)
            if (move === 'pull') {
                if (!clear) {
                    result = 'missed'
                    needle(tight ? 3 : 4)
                } else if (left.tile === mark) {
                    result = 'bound'
                    bound++
                    right.openUntil = tick + 4
                    needle(6)
                } else {
                    result = 'snapped'
                    broken++
                    // Wait for the next needle. A snapped end takes a
                    // variable time to thread, without shortening its tell.
                    needle(4 + Math.floor(rethread() * 3))
                }
            } else {
                result = clear ? 'clear' : 'pierced'
                if (site === pinlouse) {
                    // A jab at each heel, then a longer rest. Let the
                    // second jab go wide to get two ticks at the belly.
                    if (clear && !(count % 2)) right.openUntil = tick + 2
                    needle(count % 2 ? 2 : 5)
                } else if (clear) {
                    right.due = tick + (move === 'fork' ? 4 : 3) - Number(tight)
                    move = 'pull'
                } else {
                    // A needle through a boot leaves no free loop to bind.
                    needle(tight ? 3 : 4)
                }
            }
        }
        const lock = move !== 'pull' && right.due - tick === 2
        if (lock) mark = left.tile
        if (b.contact || lock) right.stroke = stroke()
        return result
    }
    return {
        resolve,
        get move() { return move },
        get mark() { return mark },
        get bound() { return bound },
        get broken() { return broken },
        get freed() { return broken >= threadGoal && right.hp > 0 },
    }
}
