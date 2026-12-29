import { appleRoll, casting, coins, oakClapper, roll, starClapper } from '../west/cargo.ts'
import type { Pack } from '../west/cargo.ts'

// A shift passes the word up the salt road. Only one of its three purses is bidding at a time.
export const clients = [
    {
        name: 'Tansy', budget: 12, ticks: 1200,
        plain: { item: roll, count: 2, label: '2 rolls', price: 8 },
        fine: { item: appleRoll, count: 2, label: '2 apple rolls', price: 12 },
    },
    {
        name: 'Orrel', budget: 16, ticks: 1500,
        plain: { item: oakClapper, count: 1, label: 'oak clapper', price: 8 },
        fine: { item: starClapper, count: 1, label: 'star clapper', price: 16 },
    },
    {
        name: 'Vey', budget: 20, ticks: 1800,
        plain: { item: casting, count: 1, label: '1 casting', price: 12 },
        fine: { item: casting, count: 2, label: '2 castings', price: 20 },
    },
] as const

export const lampCost = 24
export const coatCost = 60
export const burn = 1000
export const grace = 100
export type Result = 'waiting' | 'open' | 'plain' | 'fine' | 'late' | 'lost' | 'missed' | 'refused'

export function train() {
    return {
        round: 1, current: 0, left: Number(clients[0].ticks), oil: 0, coat: false,
        purses: clients.map((c): number => c.budget),
        results: clients.map((_, i): Result => i === 0 ? 'open' : 'waiting'),
    }
}
export type Train = ReturnType<typeof train>

// Rill reaches the gate six minutes into every other run. A tie goes to the runner already there.
export function race(t: Train) {
    return t.current === 1 && t.round % 2 === 1 ? t.left - 900 : undefined
}

function close(t: Train, result: Result, payment = 0) {
    const i = t.current
    t.purses[i] = t.purses[i]! - payment
    t.results[i] = result
    const next = clients[++t.current]
    t.left = next?.ticks ?? 0
    if (next) t.results[t.current] = 'open'
}

export function refuse(t: Train) {
    if (clients[t.current]) close(t, 'refused')
}

// A single clock for absence, lateness, the rival and the light. It runs in played ticks only.
export function stepTrain(t: Train, ticks: number) {
    while (ticks > 0) {
        const customer = clients[t.current]
        if (!customer) {
            if (!t.oil) return
            const used = Math.min(t.oil, ticks)
            t.oil -= used
            ticks -= used
            // A lit caravan brought fresh salt to market. Top up the three bids from its proceeds.
            if (!t.oil) Object.assign(t, train(), { round: t.round + 1 })
            continue
        }
        const arrival = race(t)
        const wait = arrival ?? t.left + grace
        const elapsed = Math.min(ticks, wait)
        t.left -= elapsed
        ticks -= elapsed
        if (elapsed < wait) return
        if (arrival !== undefined && t.purses[t.current]! >= customer.plain.price) {
            close(t, 'lost', customer.plain.price)
        } else close(t, 'missed')
    }
}

export function quote(t: Train, fine: boolean) {
    const customer = clients[t.current]
    if (!customer) return
    const offer = fine ? customer.fine : customer.plain
    const price = t.left > 0 ? offer.price : offer.price / 2
    return price <= t.purses[t.current]! ? { ...offer, price } : undefined
}

// Recheck the exact grade at handoff. Every delivery frees at least one whole place for coins.
export function sell(t: Train, pack: Pack, fine: boolean) {
    const bid = quote(t, fine)
    if (!bid || !pack.take(bid.item, bid.count)) return 0
    pack.add(coins, bid.price, true)
    close(t, t.left <= 0 ? 'late' : fine ? 'fine' : 'plain', bid.price)
    return bid.price
}

export function light(t: Train, pack: Pack, coat = false) {
    if (t.current !== clients.length || t.oil || !pack.take(coins, lampCost + (coat ? coatCost : 0))) return false
    t.coat = coat
    t.oil = burn
    return true
}

// The bell and the stove keep their actual fittings even if they arrived after the shift.
export function highGrade(t: Train, i: number) {
    const client = clients[i]!
    return t.results[i] === 'fine' ||
        (t.results[i] === 'late' && t.purses[i] === client.budget - client.fine.price / 2)
}

export function validTrain(t: Train) {
    if (!Number.isSafeInteger(t?.round) || t.round < 1 ||
        !Number.isInteger(t.current) || t.current < 0 || t.current > clients.length ||
        !Number.isInteger(t.left) || !Number.isInteger(t.oil) || t.oil < 0 || t.oil > burn ||
        (t.coat !== undefined && (typeof t.coat !== 'boolean' || (t.coat && !t.oil))) ||
        !Array.isArray(t.results) || !Array.isArray(t.purses) ||
        t.results.length !== clients.length || t.purses.length !== clients.length) return false
    const current = clients[t.current]
    if (current ? t.left > current.ticks || t.left <= -grace || t.oil || (race(t) ?? 1) <= 0 : t.left !== 0) return false
    return clients.every((c, i) => {
        if (!Number.isSafeInteger(t.purses[i])) return false
        const result = t.results[i]
        const paid = c.budget - t.purses[i]!
        if (i >= t.current) return paid === 0 && result === (i === t.current ? 'open' : 'waiting')
        switch (result) {
            case 'plain': return paid === c.plain.price
            case 'fine': return paid === c.fine.price
            case 'refused': case 'missed': return paid === 0
            case 'lost': return i === 1 && t.round % 2 === 1 && paid === c.plain.price
            case 'late': return paid === c.plain.price / 2 || paid === c.fine.price / 2
            default: return false
        }
    })
}
