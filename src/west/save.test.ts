import assert from 'node:assert/strict'
import { test } from 'node:test'
import { beatSec } from '../clock.ts'
import { game } from '../life.ts'
import { build } from '../world.ts'
import { logs } from './cargo.ts'
import { remember } from './save.ts'

const key = 'brasswake.bellwick.1'

test('An idle tab leaves the shared save alone, and a stale tab cannot overwrite it', (t) => {
    const storage = browser(t)
    const first = visit()
    const original = first.west.save()
    storage.values.set(key, original)
    const saveFirst = remember(first, query)
    const second = visit()
    const saveSecond = remember(second, query)

    first.state.time = 2 * beatSec
    second.state.time = 2 * beatSec
    saveFirst()
    saveSecond(true)
    assert.equal(storage.values.get(key), original)

    second.state.pack.add(logs, 1, true)
    saveSecond(true)
    const newer = storage.values.get(key)
    assert.equal(newer, second.west.save())

    first.state.pack.add(logs, 2, true)
    saveFirst(true)
    assert.equal(storage.values.get(key), newer)
    assert.match(first.state.line, /Another tab saved/)
})

test('A full or unavailable browser can save the same visit when storage recovers', (t) => {
    const storage = browser(t)
    storage.values.set('brasswake.sound', '0.5,0.5,yes')
    for (const name of ['QuotaExceededError', 'SecurityError']) {
        storage.values.delete(key)
        storage.error = name
        const play = visit()
        const write = remember(play, query)
        play.state.pack.add(logs, 1, true)
        write()
        assert.match(play.state.line, name === 'QuotaExceededError' ? /No room/ : /unavailable/)
        assert.equal(storage.values.has(key), false)

        storage.error = undefined
        play.state.time += beatSec
        write()
        assert.equal(storage.values.get(key), play.west.save())
        assert.equal(play.state.line, 'Visit saved.')
        assert.equal(storage.values.get('brasswake.sound'), '0.5,0.5,yes')
    }
})

const query = new URLSearchParams('skip&people=5')

function visit() {
    return game(build(), query)
}

function browser(t: { after(fn: () => void): void }) {
    const values = new Map<string, string>()
    const storage = { values, error: undefined as string | undefined }
    const events = new EventTarget()
    const replacements = {
        window: events,
        document: events,
        localStorage: {
            getItem(key: string) { return values.get(key) ?? null },
            setItem(key: string, value: string) {
                if (storage.error) throw new DOMException('Cannot write', storage.error)
                values.set(key, value)
            },
        },
    }
    for (const [key, value] of Object.entries(replacements)) {
        const prior = Object.getOwnPropertyDescriptor(globalThis, key)
        Object.defineProperty(globalThis, key, { configurable: true, value })
        t.after(() => {
            if (prior) Object.defineProperty(globalThis, key, prior)
            else Reflect.deleteProperty(globalThis, key)
        })
    }
    return storage
}

test('The dusk start has its own continuing visit, separate from Nell in Bellwick', (t) => {
    const { values } = browser(t)
    const ordinary = visit()
    const saveTown = remember(ordinary, query)
    ordinary.state.pack.add(logs)
    saveTown(true)
    const town = values.get(key)
    const dusk = new URLSearchParams('lodge')
    const first = visit()
    const saveHouse = remember(first, dusk)
    assert.ok(first.west.outside())
    assert.equal(first.west.data.inn.stage, 0)
    assert.equal(first.state.bag[logs], 0)
    first.state.pack.add(logs, 5)
    first.west.act('stack')
    first.update(10, 0.1)
    saveHouse(true)
    const resumed = visit()
    const saveAgain = remember(resumed, dusk)
    assert.equal(resumed.west.work, 'stack')
    resumed.update(15, 0.1)
    assert.equal(resumed.west.data.inn.stage, 1)
    saveAgain(true)
    const next = visit()
    remember(next, dusk)
    assert.equal(next.west.data.inn.stage, 1)
    assert.equal(next.state.bag[logs], 0)
    assert.equal(values.get(key), town)
    const bellwick = visit()
    remember(bellwick, query)
    assert.ok(!bellwick.west.data.open)
    assert.equal(bellwick.state.bag[logs], 1)
})
