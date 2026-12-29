import assert from 'node:assert/strict'
import { test } from 'node:test'
import { roadside } from '../beasts/field.ts'
import { game } from '../life.ts'
import { bush, logs } from '../west/cargo.ts'
import { build } from '../world.ts'
import { milliseconds } from './time.ts'
import { plan, prepare, schema } from './visit.ts'
import type { Visit } from './visit.ts'

function start(spec: Visit) {
    const { query } = plan(spec)
    const world = build()
    const town = game(world, query)
    const seed = prepare(town, query, world)
    const road = roadside(world, town, query, undefined, seed)
    road.update(0, 0)
    return road
}

test('The desk accounts for every visit field including optional work and the pending duel', () => {
    const { west, state } = start({ creature: 'Fen latch', done: ['met'], shoulder: true })
    west.act('fight')
    const s = west.snapshot()
    const keys = (o: object) => Object.keys(o).sort()
    assert.deepEqual(keys(state), keys(schema.state))
    assert.deepEqual(keys(s), keys(schema.save))
    assert.deepEqual(keys(s.data), keys(schema.data))
    assert.deepEqual(keys(s.data.inn), keys(schema.inn))
    assert.deepEqual(keys(s.duel!), keys(schema.duel))
    assert.deepEqual(JSON.parse(west.save()), JSON.parse(JSON.stringify(s)))
})

test('Prepare the actual game before constructing roadside objects', () => {
    const road = start({ creature: 'The Uphill Well', stage: 3, hour: 6, weather: 'rain', seed: 0, bag: { log: 2 } })
    assert.equal(road.state.weather, 1)
    assert.equal(road.state.shift, 135)
    assert.equal(road.state.bag[logs], 2)
    assert.equal(road.state.pack.loose[logs], 0)
    assert.equal(road.seen?.site.id, 'well')
    road.challenge()
    road.update(0, 0)
    assert.equal(road.fight?.wheel?.stage, 2)
    const home = start({ place: 'roof', done: ['lodge', 'driven', 'nell'], bag: { 'Axle bush': 1 } })
    assert.equal(home.west.data.inn.stage, 3)
    assert.equal(home.west.data.well, 'carried')
    assert.equal(home.state.bag[bush], 1)
    assert.equal(home.west.data.east, 'driven')
    assert.ok(home.west.data.roof && home.west.data.open && home.west.data.filled[0])
})

test('Bad visits and time bounds fail before changing the game', () => {
    for (const bad of [
        { quality: 'Top' }, { typo: true }, { seed: -1 }, { seed: 2 ** 32 }, { hour: 24 }, { hour: NaN }, { weather: 'fog' },
        { weather: 'snow' }, { place: [2, -111] }, { place: 'nowhere' }, { place: 'roof' }, { people: 0 },
        { done: ['led', 'driven'] }, { done: ['missing'] }, { bag: { Log: 9 } }, { bag: { Apple: -1 } },
        { bag: { Key: 1 } }, { bag: { 'Cap truffle': 1 } }, { creature: 'sow' }, { stage: 2 },
        { creature: 'well', stage: 4 }, { creature: 'well', done: ['water'] }, { creature: 'well', place: 'fen' },
        { creature: 'rutsow', done: ['mended'] }, { done: ['fitted'], bag: { 'Axle bush': 1 } },
    ]) assert.throws(() => plan(bad as Visit), /Invalid visit/)
    for (const n of [-1, 0.5, Infinity, { ms: -5 }, { ms: NaN }]) assert.throws(() => milliseconds(n))
    assert.equal(milliseconds(10000), 6000000)
    assert.equal(milliseconds({ ms: 601 }), 601)
})
