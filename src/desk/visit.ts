import { finishes, sites, sow } from '../beasts/road.ts'
import { well } from '../beasts/well.ts'
import { index, places, region } from '../land.ts'
import type { Game } from '../life.ts'
import { levels } from '../quality.ts'
import { limit } from '../life.ts'
import { bush, cargo, itemNames, truffle } from '../west/cargo.ts'
import { foot, fork } from '../west/places.ts'
import type { World } from '../world.ts'
import type { Snapshot } from './session.ts'

export { track } from './sound.ts'

type Save = ReturnType<Game['west']['snapshot']>
type Fields<T> = { [P in keyof T]-?: true }

// Include even the fields omitted by JSON on an idle visit. The replay also
// covers live closures (e.g. a half-resolved step or an unseen combat draw).
export const schema = {
    desk: {
        version: true, visit: true, size: true, tape: true, time: true, progress: true, state: true,
        fight: true, order: true, fraction: true,
    } satisfies Fields<Snapshot>,
    state: {
        hero: true, time: true, angle: true, yaw: true, pitch: true, distance: true, altitude: true, flight: true,
        count: true, area: true, line: true, end: true, pop: true, rise: true, call: true, bag: true, pack: true,
        dance: true, walking: true, tool: true, step: true, people: true, destination: true, sound: true, lastStep: true,
        started: true, lastHit: true, hits: true, target: true, weather: true, shift: true,
    } satisfies Fields<Game['state']>,
    save: {
        data: true, x: true, z: true, bag: true, stride: true, loose: true, shoulder: true, way: true,
        work: true, step: true, twisted: true, duel: true, buyer: true, yaw: true, pitch: true, distance: true, time: true,
    } satisfies Fields<Save>,
    data: {
        inn: true, wellStage: true, well: true, east: true, dug: true, baked: true, met: true, open: true,
        roof: true, resting: true, cleared: true, fell: true, build: true, style: true, ground: true,
        purses: true, filled: true,
    } satisfies Fields<Save['data']>,
    inn: { stage: true, nightRate: true, bell: true, chest: true, bed: true, served: true } satisfies Fields<Save['data']['inn']>,
    duel: { turns: true, order: true } satisfies Fields<NonNullable<Save['duel']>>,
    visit: {
        place: [...places.map(p => p.id), 'lodge', 'roof', 'fork', '[x,z]'],
        hour: '0 to <24', weather: ['clear', 'rain', 'snow'], seed: 'uint32', people: '1 to ' + limit,
        done: ['met', 'cleared', 'lamp', 'stove', 'supper', 'lodge', 'nell', 'pell', 'mended', 'led',
            'driven', 'baked', 'water', 'fitted'],
        bag: itemNames.slice(4), creature: [...sites.map(s => s.name), 'Fen latch'], stage: '1, 2 or 3 at the Well',
        flight: 'boolean', shoulder: 'boolean', quality: levels,
    } satisfies Record<keyof Visit, unknown>,
}

export interface Visit {
    place?: string | [number, number]
    hour?: number
    weather?: string
    seed?: number
    people?: number
    done?: string[]
    bag?: Record<string, number>
    creature?: string
    stage?: number
    flight?: boolean
    shoulder?: boolean
    quality?: string
}

function requireVisit(condition: unknown, message: string): asserts condition {
    if (!condition) throw new Error('Invalid visit — ' + message)
}

const match = (s: string, name: string) => s.toLowerCase() === name.toLowerCase()

export function plan(spec: Visit) {
    requireVisit(spec && typeof spec === 'object' && !Array.isArray(spec), 'expected an object')
    for (const key of Object.keys(spec)) requireVisit(Object.hasOwn(schema.visit, key), 'unknown field ' + key)
    const { hour = 12, weather = 'clear', seed = 1539, people = 1200, done = [], bag = {},
        creature = '', stage, flight = false, shoulder = false } = spec
    requireVisit(Number.isFinite(hour) && hour >= 0 && hour < 24, 'hour must be in [0,24)')
    requireVisit(schema.visit.weather.includes(weather), 'weather must be clear, rain or snow')
    requireVisit(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff, 'seed must be an unsigned 32-bit integer')
    requireVisit(Number.isInteger(people) && people >= 1 && people <= limit, 'people must be 1 to ' + limit)
    requireVisit(typeof flight === 'boolean' && typeof shoulder === 'boolean', 'flight and shoulder are booleans')
    requireVisit(Array.isArray(done) && new Set(done).size === done.length, 'done must be a list without duplicates')
    for (const flag of done) requireVisit(schema.visit.done.includes(flag), 'unknown completion ' + flag)
    const has = (key: string) => done.includes(key)
    const east = finishes.filter(f => has(f))
    requireVisit(east.length <= 1, 'choose just one Rutsow ending')
    const site = sites.find(s => typeof creature === 'string' && (
        match(s.id, creature) || match(s.name, creature) || match(s.name.replace(/^The /, ''), creature)))
    const latch = typeof creature === 'string' && (creature === 'latch' || match(creature, 'Fen latch'))
    requireVisit(creature === '' || site || latch, 'unknown creature ' + creature)
    requireVisit(stage === undefined || (site === well && [1, 2, 3].includes(stage)), 'stage 1–3 requires the Well')
    requireVisit(!creature || spec.place === undefined, 'a creature already sets the place')
    requireVisit(site !== sow || !east.length, 'Rutsow has already left')
    const { place = latch ? 'fork' : 'town' } = spec
    const area = places.find(p => typeof place === 'string' && (p.id === place || match(p.name, place)))
    const spot = place === 'lodge' || place === 'roof' ? [foot, 0] : place === 'fork' ? [fork, 0] : place
    requireVisit(area || (Array.isArray(spot) && spot.length === 2 && spot.every(v => Number.isFinite(v) && Math.abs(v) <= 68)),
        'unknown or out-of-bounds place ' + place)
    const [x, z] = area ? [area.x, area.z] as const : [Number(spot[0]), Number(spot[1])] as const
    const frost = region(site?.x ?? x, site?.z ?? z) === 1
    requireVisit(weather !== (frost ? 'rain' : 'snow'), frost ? 'it snows in Crownfrost' : 'snow requires Crownfrost')
    requireVisit(!flight || (!site && area?.id === 'town'), 'the flight starts in Bellwick')
    requireVisit(bag && typeof bag === 'object' && !Array.isArray(bag), 'bag must contain item counts')
    const pack = cargo()
    for (const [name, count] of Object.entries(bag)) {
        const item = itemNames.findIndex(n => match(n, name))
        requireVisit(item >= 4, 'unknown or built-in item ' + name)
        requireVisit(!pack.bag[item] && Number.isSafeInteger(count) && count > 0, 'give one positive count for ' + name)
        requireVisit(pack.add(item, count, true), 'bag exceeds twelve places including tools')
    }
    const ring = pack.bag[bush]!
    const cap = pack.bag[truffle]!
    requireVisit(ring <= 1 && cap <= 1, 'only one axle bush or truffle exists')
    requireVisit(!(cap && has('baked')) && (!(cap || has('baked')) || east.length), 'a truffle needs a cleared road and is used by baking')
    const flow: Save['data']['well'] = has('fitted') ? 'fitted' : ring ? 'carried' : has('water') ? 'water' : 'dry'
    requireVisit(!(ring && has('fitted')) && !(site === well && flow !== 'dry'), 'the Well or axle bush is already in use')
    const inn = has('lodge') ? 3 : has('supper') ? 2 : has('stove') ? 1 : 0
    const lamp = !!inn || has('lamp') || has('nell') || has('pell')
    requireVisit(!latch || (!lamp && !has('cleared')), 'the latch has already gone')
    requireVisit(place !== 'roof' || (lamp && !shoulder), 'the roof needs an installed ladder and empty shoulder')
    requireVisit(!shoulder || !lamp || inn === 2, 'a bar can only be carried after supper and before the door')
    const query = new URLSearchParams({ desk: '', people: String(people), visit: JSON.stringify(spec) })
    if (spec.quality !== undefined) {
        requireVisit(levels.includes(spec.quality), 'quality must be Low, Medium or High')
        query.set('quality', spec.quality.toLowerCase())
    }
    if (!flight) query.set('region', area?.id ?? 'town')
    if (site) query.set('boss', site.id)
    return { query, seed, x, z, hour, weather, pack, shoulder, inn, lamp, cap, flow, east: east[0] ?? 'ruts', has }
}

// Run before roadside builds actors, fences and the pump from the visit.
export function prepare(game: Game, query: URLSearchParams, world: World) {
    const spec: Visit = JSON.parse(query.get('visit') ?? '{}')
    const p = plan(spec)
    if (Array.isArray(spec.place)) {
        const tile = index(p.x, p.z)
        requireVisit(!world.land.blocked[tile] && !world.land.wet[tile], 'the starting tile must be walkable')
    }
    const s = game.west.snapshot()
    const { data } = s
    data.inn.stage = p.inn
    data.cleared = p.has('cleared')
    data.open = p.lamp
    data.met = p.lamp || data.cleared || p.has('met') || p.shoulder
    data.roof = spec.place === 'roof'
    data.east = p.east
    data.baked = p.has('baked')
    data.dug = data.baked || !!p.cap
    data.well = p.flow
    data.wellStage = p.flow !== 'dry' || spec.stage === 3 ? 2 : spec.stage === 2 ? 1 : 0
    data.filled = [p.has('nell'), p.has('pell')]
    data.filled.forEach((filled, i) => { if (filled) data.purses[i] = 0 })
    s.x = p.x
    s.z = p.z
    s.time = ((p.hour + 12) % 24) * 7.5
    s.shoulder = p.shoulder
    s.bag = p.pack.bag
    if (p.x === fork && !p.z) {
        s.yaw = -1.04
        s.pitch = 0.22
        s.distance = 9.6
    } else if (data.roof || spec.place === 'lodge') {
        s.yaw = -1.38
        s.distance = data.roof ? 6.4 : 9
    }
    game.west.restore(JSON.stringify(s))
    game.state.flight = !!spec.flight
    game.state.weather = Number(p.weather !== 'clear')
    return p.seed
}
