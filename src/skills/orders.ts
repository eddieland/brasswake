import { beatSec } from '../clock.ts'
import { dice } from '../mesh.ts'
import { finishBatch, recipes } from '../orders/bench.ts'
import type { Batch } from '../orders/bench.ts'
import { clients, coatCost, lampCost, light, refuse, sell, stepTrain, train } from '../orders/train.ts'
import { appleRoll, cargo, casting, coins, itemNames, oakClapper, roll, starClapper } from '../west/cargo.ts'
import type { Pack } from '../west/cargo.ts'
import type { Life } from './market.ts'

// Visitor choices are assumptions. Quantities, space, work, handoff and rival timing use the playable rules.
const willingness = { pure: 0.7, half: 0.7, round: 0.7, maker: 0.55, fighter: 0.6, short: 0.35 }
const paths: Record<number, Batch[]> = {
    [roll]: ['reap', 'bake'],
    [appleRoll]: ['reap', 'chop', 'barter', 'sweet'],
    [oakClapper]: ['chop', 'bindOak'],
    [starClapper]: ['mine', 'foundStar'],
    [casting]: ['mine', 'castIron'],
}

export function saltTrade(life: Life, seed: number, minutes: number, patron: boolean, dressUp: boolean) {
    const t = train()
    // Adjacent seeds put all fifty first decisions in the same tenth with the town's linear generator.
    const choice = dice(Math.imul(seed + 49175, 0x9e3779b1))
    const ticks = (minutes * 60) / beatSec
    const buyers = clients.map(() => ({
        plain: 0, fine: 0, late: 0, lost: 0, missed: 0, refused: 0, paid: 0, rival: 0, receipts: 0,
    }))
    const stores = itemNames.map(() => ({ made: 0, input: 0, delivered: 0, home: 0 }))
    const totals = { turns: 0, paid: 0, lights: 0, coats: 0, spent: 0, stranded: 0 }
    function make(load: Pack, item: number) {
        let elapsed = 0
        for (const job of paths[item]!) {
            if (!finishBatch(job, load)) throw new Error('Failed batch ' + job)
            const recipe = recipes[job]
            for (const i of recipe.inputs) stores[i]!.input++
            stores[recipe.item]!.made += recipe.count
            elapsed += recipe.ticks
        }
        return elapsed
    }

    function visit(purse: number, travelling: boolean) {
        // Four independent decisions per slot, even on the slow return or when the lamps are lit.
        const response = choice()
        const fine = choice() < 0.5
        const walk = 50 + Math.floor(200 * choice())
        const back = choice() < willingness[life]
        const i = t.current
        const customer = clients[i]
        const willing = life !== 'fighter' && (life !== 'maker' || i === 0)
        let elapsed = 0
        if (!travelling && customer && willing && response < 0.3) {
            // One whole outing, including the return. Bring leftovers from the personal store before baking.
            const { item, count } = fine ? customer.fine : customer.plain
            const row = stores[item]!
            const load = cargo()
            if (purse) load.add(coins, purse, true)
            const saved = Math.min(row.home, count)
            if (saved && !load.add(item, saved, true)) throw new Error('Cannot carry previous batch')
            row.home -= saved
            elapsed = walk
            while (load.bag[item]! < count) elapsed += make(load, item)
            if (elapsed > ticks) throw new Error('Overlong delivery')
            stepTrain(t, elapsed)
            const paid = t.current === i ? sell(t, load, fine) : 0
            totals.turns++
            if (paid) row.delivered += count
            else totals.stranded++
            row.home += load.bag[item]!
            buyers[i]!.paid += paid
            totals.paid += paid
            purse = load.bag[coins]!
        } else if (!travelling && customer && response >= 0.3 && response < 0.4) {
            refuse(t)
        } else if (!travelling && !customer && !t.oil && patron && back && purse >= 120 + lampCost) {
            const load = cargo()
            load.add(coins, purse, true)
            const coat = dressUp && totals.lights % 3 === 2 && purse >= 120 + lampCost + coatCost
            if (!light(t, load, coat)) throw new Error('Lights unavailable')
            if (coat) totals.coats++
            totals.spent += lampCost + (coat ? coatCost : 0)
            totals.lights++
            purse = load.bag[coins]!
        }
        if (t.oil && t.oil <= ticks - elapsed) {
            for (const [j, buyer] of buyers.entries()) buyer.receipts += clients[j]!.budget - t.purses[j]!
        }
        stepTrain(t, ticks - elapsed)
        // A five-minute slot is shorter than the quickest race and the first order on a new run.
        if (customer && t.current !== i) {
            const result = t.results[i]!
            if (result === 'waiting' || result === 'open') throw new Error('Unsettled handoff')
            const buyer = buyers[i]!
            buyer[result]++
            if (result === 'lost') {
                const load = cargo()
                const { item, count, price } = customer.plain
                make(load, item)
                if (!load.take(item, count)) throw new Error('Missing rival cargo')
                stores[item]!.delivered += count
                buyer.rival += price
            }
        }
        return { purse, worked: elapsed > 0 }
    }
    return { visit, report: { buyers, stores, totals, train: t } }
}
