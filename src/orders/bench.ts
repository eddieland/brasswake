import { bagSize } from '../bag/carry.ts'
import { appleRoll, casting, logs, oakClapper, roll, sheaf, starClapper } from '../west/cargo.ts'
import type { Pack } from '../west/cargo.ts'

const ore = 6, apple = 8
// Hooks, peels, jigs and moulds belong to their stations. Only the hatchet and pick travel.
export const recipes = {
    reap: { inputs: [], item: sheaf, count: 1, ticks: 20, tool: -1, name: 'Cut a sheaf', place: 'Low field · Hook' },
    bake: { inputs: [sheaf], item: roll, count: 5, ticks: 50, tool: -1, name: 'Bake 5 rolls', place: 'Common oven · Peel' },
    sweet: { inputs: [sheaf, apple], item: appleRoll, count: 5, ticks: 50, tool: -1, name: 'Bake 5 apple rolls', place: 'Common oven · Peel' },
    chop: { inputs: [], item: logs, count: 1, ticks: 20, tool: 0, name: 'Cut a log', place: 'Crook oak · Hatchet' },
    barter: { inputs: [logs], item: apple, count: 1, ticks: 1, tool: -1, name: 'Trade log for apple', place: 'Apple stand' },
    mine: { inputs: [], item: ore, count: 1, ticks: 20, tool: 2, name: 'Mine star ore', place: 'Cinder Scar · Pick' },
    bindOak: { inputs: [logs], item: oakClapper, count: 1, ticks: 40, tool: -1, name: 'Bind oak clapper', place: 'Binding jig' },
    foundStar: { inputs: [ore], item: starClapper, count: 1, ticks: 50, tool: -1, name: 'Cast star clapper', place: 'Anvil · Mould' },
    castIron: { inputs: [ore], item: casting, count: 1, ticks: 100, tool: -1, name: 'Pour casting', place: 'Anvil · Ladle' },
} as const
export type Batch = keyof typeof recipes
export const isBatch = (name: string): name is Batch => Object.hasOwn(recipes, name)

export function missing(job: Batch, pack: Pack) {
    const { inputs, count, tool } = recipes[job]
    if (pack.shoulder) return 'Set the load down to free both hands.'
    if (tool >= 0 && !pack.bag[tool]) return 'Bring your tool.'
    for (const i of inputs) if (!pack.bag[i]) return 'Bring the ingredients first.'
    const need = pack.places() - inputs.length + count - bagSize
    if (need > 0) return 'Free ' + need + (need === 1 ? ' place' : ' places') + ' in the bag.'
    return ''
}

export function finishBatch(job: Batch, pack: Pack) {
    if (missing(job, pack)) return false
    const { inputs, item, count } = recipes[job]
    for (const i of inputs) pack.take(i)
    return pack.add(item, count, job !== 'mine')
}
