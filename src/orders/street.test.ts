import assert from 'node:assert/strict'
import { test } from 'node:test'
import { roadside } from '../beasts/field.ts'
import { game } from '../life.ts'
import { build } from '../world.ts'
import { appleRoll, casting, coins, oakClapper, roll, sheaf, starClapper } from '../west/cargo.ts'
import { deliver, lodgings } from '../west/lodge.ts'
import { highGrade, race, stepTrain, validTrain } from './train.ts'

function visit(saved?: string) {
    const world = build()
    const query = new URLSearchParams('skip&people=64')
    const road = roadside(world, game(world, query), query)
    const { state, west } = road
    if (saved) west.restore(saved)
    const frame = () => road.update(state.time + 0.1, 0.1)
    function settle() {
        let limit = 1200
        do {
            frame()
            assert.ok(limit--, 'Still at ' + (west.work ?? west.way))
        } while (west.work || state.walking || west.way)
    }
    function choose(...actions: string[]) {
        for (const name of actions) {
            west.act(name)
            settle()
        }
    }
    frame()
    return { frame, choose, settle, road, state, west, pack: state.pack, bag: state.bag, t: west.data.train }
}

test('Meet all three customers. Walk to each bench and back. Save once in the oven and once in the parade', () => {
    const first = visit()
    first.road.use(first.west.salt.patrons[0]!)
    first.settle()
    assert.ok(first.west.handoff)
    first.choose('reap', 'chop', 'barter')
    first.west.act('sweet')
    for (let i = 0; i < 140; i++) first.frame()
    assert.equal(first.west.work, 'sweet')
    assert.equal(first.bag[sheaf], 1)
    const { west, t, bag, choose, settle } = visit(first.west.save())
    assert.equal(t.left, first.t.left)
    settle()
    assert.equal(bag[appleRoll], 5)
    choose('fine', 'decline')
    assert.equal(t.current, 0, 'Must return to the table')
    choose('table', 'fine', 'fine')
    assert.equal(bag[appleRoll], 3)
    assert.equal(bag[coins], 12)
    choose('gateBell', 'mine', 'foundStar')
    assert.equal(bag[starClapper], 1)
    choose('gateBell', 'fine', 'ridge', 'mine', 'castIron', 'mine', 'castIron')
    assert.equal(bag[casting], 2)
    choose('ridge', 'fine', 'lanterns')
    assert.deepEqual(t.purses, [0, 0, 0])
    assert.equal(t.oil, 0)
    assert.equal(bag[coins], 48)
    choose('table', 'lanterns', 'lanterns')
    assert.ok(t.oil > 0)
    assert.equal(bag[coins], 24)
    const back = visit(west.save())
    assert.equal(back.t.oil, t.oil)
    stepTrain(back.t, back.t.oil)
    assert.equal(back.t.round, 2)
    assert.ok(validTrain(back.t))
})

test('Walking away keeps the offer. A stopped batch costs no materials. Rill can win before the return walk', () => {
    const { choose, west, t, bag, road, frame, settle } = visit()
    choose('table', 'leaveTrain')
    assert.equal(t.current, 0)
    road.use(west.salt.props[0]!)
    settle()
    choose('decline', 'gateBell', 'chop')
    west.act('bindOak')
    for (let i = 0; i < 100; i++) frame()
    assert.equal(west.work, 'bindOak')
    choose('stop')
    assert.equal(bag[oakClapper], 0)
    assert.equal(west.contact, 1)
    choose('bindOak')
    stepTrain(t, race(t)! - 1)
    choose('gateBell', 'plain')
    assert.equal(t.results[1], 'lost')
    assert.equal(bag[oakClapper], 1)
    assert.equal(bag[coins], 0)
    assert.equal(t.purses[1], 8)
})

test('The ridge stays lined when Vey pays late. The purse and lining survive the next visit', () => {
    const { pack, choose, t, west } = visit()
    choose('table', 'decline', 'gateBell', 'decline', 'ridge')
    pack.add(casting, 2)
    stepTrain(t, t.left)
    choose('fine')
    assert.equal(pack.bag[coins], 10)
    const back = visit(west.save())
    assert.equal(back.t.results[2], 'late')
    assert.ok(highGrade(back.t, 2))
    assert.equal(back.t.purses[2], 10)
})

test('Mira can use the spare rolls. Her fish offer takes over Pell’s place when the lodge opens', () => {
    const { west, pack, bag } = visit()
    const inn = lodgings()
    inn.stage = 1
    pack.add(roll)
    assert.ok(!deliver('bread', inn, pack))
    pack.add(appleRoll, 3)
    assert.ok(deliver('bread', inn, pack))
    assert.equal(bag[roll], 0)
    assert.equal(bag[appleRoll], 2)
    west.data.open = true
    for (let stage = 0; stage <= 3; stage++) {
        west.data.inn.stage = stage
        assert.ok(west.buying(0))
        assert.equal(west.buying(1), stage < 3)
        assert.equal(west.data.train.current, 0)
    }
})

test('Returning to Vey after dismissing Brinehand keeps the stove in view', () => {
    const { choose, road, west, settle } = visit()
    choose('table', 'decline', 'gateBell', 'decline', 'ridge', 'leaveTrain')
    assert.ok(road.seen)
    road.dismiss()
    road.use(west.salt.props[2]!)
    settle()
    assert.equal(west.contact, 2)
    assert.equal(road.audience, undefined)
    assert.equal(road.seen, undefined)
})
