import assert from 'node:assert/strict'
import { test } from 'node:test'
import { appleRoll, cargo, casting, coins, logs, roll, sheaf, starClapper } from '../west/cargo.ts'
import { finishBatch } from './bench.ts'
import { burn, clients, grace, lampCost, light, quote, race, refuse, sell, stepTrain, train, validTrain } from './train.ts'

test('A full satchel can exchange a single clapper for its first coins. No second claim.', () => {
    const t = train(), p = cargo()
    refuse(t)
    p.add(logs, 8)
    assert.equal(finishBatch('bindOak', p), true)
    assert.ok(p.full())
    assert.equal(sell(t, p, true), 0)
    assert.equal(sell(t, p, false), 8)
    assert.equal(sell(t, p, false), 0)
    assert.deepEqual(t.purses, [12, 8, 20])
    p.fall()
    assert.equal(p.bag[coins], 8)
    assert.equal(p.places(), 5)
    assert.ok(validTrain(t))
})

test('Make room for the whole bake. A sweet lot costs an apple and leaves three rolls after the sale', () => {
    const p = cargo(), t = train()
    p.add(logs, 4, true)
    assert.ok(finishBatch('reap', p))
    assert.ok(!finishBatch('bake', p))
    assert.ok(!finishBatch('sweet', p))
    assert.equal(p.bag[sheaf], 1)
    assert.ok(finishBatch('barter', p))
    p.shoulder = true
    assert.ok(!finishBatch('sweet', p))
    p.shoulder = false
    assert.ok(finishBatch('sweet', p))
    assert.equal(p.places(), 12)
    assert.equal(sell(t, p, false), 0)
    assert.equal(sell(t, p, true), 12)
    assert.equal(p.bag[appleRoll], 3)
    assert.ok(!p.eat(coins))
    assert.ok(p.eat(appleRoll))
    assert.equal(p.bag[coins], 12)
    assert.ok(validTrain(t))
})

test('Rill brings oak exactly at the announced tick. Even a star clapper cannot displace it', () => {
    for (const wins of [true, false]) {
        const p = cargo(), t = train()
        refuse(t)
        assert.ok(finishBatch('mine', p))
        assert.ok(finishBatch('foundStar', p))
        stepTrain(t, race(t)! - Number(wins))
        assert.equal(sell(t, p, true), wins ? 16 : 0)
        assert.equal(t.results[1], wins ? 'fine' : 'lost')
        assert.equal(t.purses[1], wins ? 0 : 8)
        assert.equal(p.bag[starClapper], Number(!wins))
        assert.ok(validTrain(t))
    }
})

test('The shift ends on time. Stragglers get half for one minute, then keep everything', () => {
    for (const offset of [-1, 0, grace - 1, grace]) {
        const p = cargo(), t = train()
        p.add(roll, 2)
        stepTrain(t, clients[0].ticks + offset)
        assert.equal(sell(t, p, false), offset < 0 ? 8 : offset < grace ? 4 : 0)
        assert.equal(t.results[0], offset < 0 ? 'plain' : offset < grace ? 'late' : 'missed')
        assert.equal(p.bag[roll], offset === grace ? 2 : 0)
        assert.ok(validTrain(t))
    }
})

test('Worn lamps bring another caravan, never a daily refill. Compare single steps and a whole hour', () => {
    const p = cargo(), t = train()
    p.add(coins, lampCost)
    assert.ok(!light(t, p))
    stepTrain(t, 6000)
    assert.deepEqual(t.results, ['missed', 'lost', 'missed'])
    assert.equal(quote(t, false), undefined)
    assert.deepEqual(t.purses, [12, 8, 20])
    assert.ok(light(t, p))
    assert.equal(p.bag[coins], 0)
    assert.ok(!light(t, p))
    stepTrain(t, burn - 1)
    assert.equal(t.oil, 1)
    const copy = structuredClone(t)
    stepTrain(t, 1)
    assert.equal(t.round, 2)
    assert.deepEqual(t.purses, [12, 16, 20])
    stepTrain(t, 5999)
    for (let i = 0; i < 6000; i++) stepTrain(copy, 1)
    assert.deepEqual(t, copy)
    assert.deepEqual(t.results, ['missed', 'missed', 'missed'])
    assert.ok(validTrain(t))
})

test('Vey accepts the chosen grade, even when carrying enough to line the stove', () => {
    for (const fine of [true, false]) {
        const p = cargo(), t = train()
        refuse(t)
        refuse(t)
        p.add(casting, 2)
        assert.equal(sell(t, p, fine), fine ? 20 : 12)
        assert.equal(p.bag[casting], fine ? 0 : 1)
        assert.equal(t.purses[2], fine ? 0 : 8)
        assert.ok(validTrain(t))
        t.purses[2] = 20
        assert.ok(!validTrain(t))
    }
})

test('A coat is optional for a single procession. Short purses keep every coin and can still buy plain oil', () => {
    for (const amount of [83, 84]) {
        const t = train(), p = cargo()
        stepTrain(t, 6000)
        p.add(coins, amount)
        assert.equal(light(t, p, true), amount === 84)
        if (amount === 83) {
            assert.equal(p.bag[coins], amount)
            assert.equal(t.oil, 0)
            assert.ok(light(t, p))
        }
        assert.ok(!light(t, p, true))
        assert.equal(p.bag[coins], amount === 84 ? 0 : 59)
        stepTrain(t, burn - 1)
        assert.equal(t.coat, amount === 84)
        assert.ok(validTrain(t))
        stepTrain(t, 1)
        assert.equal(t.coat, false)
        t.coat = true
        assert.ok(!validTrain(t))
    }
})
