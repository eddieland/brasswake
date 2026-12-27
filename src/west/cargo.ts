import { bagSize } from '../bag/carry.ts'
import { encounters } from '../beasts/road.ts'

export const logs = 4
export const trophyStart = 9
export const fibre = trophyStart + encounters.length
export const wick = fibre + 1
export const braid = wick + 1
export const coins = braid + 1
export const itemNames = [
    'Hatchet', 'Rod', 'Pick', 'Horn', 'Log', 'Bream', 'Ore', 'Brooch', 'Apple',
    ...encounters.map((a) => a.prize), 'Bark fibre', 'Blue wick', 'Braided wick', 'Coins',
]

// Counts are by kind, including the loose part of each pile. Only money shares a place.
export function cargo() {
    const bag = itemNames.map((_, i) => Number(i < 4))
    const loose = bag.map(() => 0)
    function places() {
        return bag.reduce((n, count, i) => n + (i === coins ? Number(count > 0) : count), 0)
    }
    function add(i: number, amount = 1, owned = false) {
        const used = i === coins ? Number(!bag[i]) : amount
        if (places() + used > bagSize) return false
        bag[i] = (bag[i] ?? 0) + amount
        if (!owned) loose[i] = (loose[i] ?? 0) + amount
        return true
    }
    function take(i: number, amount = 1) {
        if ((bag[i] ?? 0) < amount) return false
        bag[i] = (bag[i] ?? 0) - amount
        loose[i] = Math.max(0, (loose[i] ?? 0) - amount)
        return true
    }
    function fall() {
        for (const [i, count] of loose.entries()) bag[i] = (bag[i] ?? 0) - count
        loose.fill(0)
        pack.shoulder = false
    }
    const pack = { bag, loose, places, full: () => places() === bagSize, add, take, fall, shoulder: false }
    return pack
}
