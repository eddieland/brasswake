import type { Town } from '../life.ts'
import { thing } from '../world.ts'
import type { Thing, World } from '../world.ts'
import type { Batch } from './bench.ts'
import { firstClient } from './scenery.ts'
import { clients } from './train.ts'

export const stops = ['table', 'gateBell', 'ridge'] as const
export type Stop = (typeof stops)[number]
export const isStop = (s: string): s is Stop => stops.some(stop => stop === s)

// Work and handoffs both require a real walk to the near side of the fixture.
export const stands: Record<Batch | Stop, [number, number]> = {
    table: [2, 7], gateBell: [-1, -12], ridge: [-5, -27],
    reap: [3, 14], bake: [3, 8], sweet: [3, 8], chop: [5, 5], barter: [5, 2],
    mine: [-14, 33], bindOak: [-9, 0], foundStar: [-4, 3], castIron: [-4, 3],
}

export function street(world: World, state: Town['state'], jig: Thing) {
    const at = (x: number, z: number, h: number, name: string) => {
        const o = thing(x, world.land.height(x, z), z, 0.86, h, name, 'Visit', 'Part of the salt train.')
        world.objects.push(o)
        return o
    }
    const table = at(3.65, 6.12, 1.2, 'Shift table')
    const bell = at(-2.85, -13.4, 3.4, 'Gate bell')
    const stove = at(-6.65, -28.3, 2.8, 'Ridge stove')
    const oven = at(4.2, 7.9, 2.2, 'Common oven')
    const field = at(4, 14, 1.2, 'Low field')
    const patrons = clients.map((_, i) => state.people[firstClient + i]!.target)
    function bystander(i: number, o: Thing) {
        return (i < firstClient || i > firstClient + 7) &&
            Math.abs(o.z - state.hero.z) < 3.6 && Math.abs(o.x - state.hero.x) < 4
    }
    const props = [table, bell, stove]
    function stopFor(o: Thing) {
        if (o === oven || o === field) return 'table'
        return stops[Math.max(patrons.indexOf(o), props.indexOf(o))]
    }
    const anvil = world.anvil
    const stations: Record<Batch, Thing> = {
        reap: field, bake: oven, sweet: oven, bindOak: jig, foundStar: anvil, castIron: anvil,
        mine: world.jobs.find(o => o.verb === 'Mine' && o.x === -14 && o.z === 34)!,
        chop: world.trees.find(o => o.x === 5 && o.z === 6)!,
        barter: world.objects.find(o => o.verb === 'Trade' && o.x === 7 && o.z === 1)!,
    }
    return { stopFor, props, patrons, stations, bystander }
}
