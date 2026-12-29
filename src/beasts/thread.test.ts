import assert from 'node:assert/strict'
import { test } from 'node:test'

import { flareCharge, rollHealth, styles } from '../combat/bout.ts'
import type { Order } from '../combat/bout.ts'
import { dice } from '../mesh.ts'
import { fallLesson, guidance, orderAvailable } from './guidance.ts'
import { contest, kits, pinlouse, purl, seam, skeinling, threadGoal } from './road.ts'
import type { Contest } from './road.ts'

function toward(g: Contest, tile: number) {
    return g.left.tile === tile ? 'wait' : g.left.tile < tile ? 'close' : 'back'
}

function markAt(site: (typeof seam)[number], tile: number, seed = 42) {
    const g = contest(site, kits[0], 'Bow', seed)
    g.step(toward(g, tile))
    assert.equal(g.thread!.mark, undefined)
    g.step(toward(g, tile))
    assert.equal(g.thread!.mark, tile)
    assert.equal(g.right.due - g.tick, 2)
    return g
}

test('Same gap, different remembered boots. Only a real collision lets Answer go first', () => {
    for (const site of seam) {
        for (const onMark of [false, true]) {
            const g = markAt(site, onMark ? 2 : 3)
            g.step(toward(g, 2))
            assert.equal(g.left.tile, 2)
            assert.equal(g.right.tile, 5)
            assert.equal(g.move, 'pin')
            assert.equal(g.canAnswer, onMark)
            const hit = g.step('answer')
            assert.equal(hit.a.first, onMark)
            assert.equal(g.left.bells, 1)
            assert.equal(hit.b.damage > 0, onMark)
            assert.equal(hit.stitch, onMark ? 'pierced' : 'clear')
            assert.ok(g.left.hp)
            assert.equal(g.thread!.move === 'pull', !onMark && site !== pinlouse)
        }
    }
})

test('Pinlouse aims anew for the other heel. A wide second jab exposes the belly for two ticks', () => {
    const g = markAt(pinlouse, 2)
    g.step('wait')
    assert.equal(g.step('back').stitch, 'clear')
    assert.equal(g.thread!.mark, 1)
    assert.equal(g.right.due, 6)
    assert.equal(g.open, 0)
    g.step('wait')
    assert.equal(g.step('close').stitch, 'clear')
    assert.equal(g.thread!.mark, undefined)
    assert.equal(g.right.due, 11)
    assert.equal(g.open, 2)
    g.step('wait')
    g.step('wait')
    assert.equal(g.open, 0)
})

test('Every reachable first stitch, both widths and both directions. Only Mother sheds thread', () => {
    for (const site of [skeinling, purl]) {
        for (const seed of site === purl ? [42, 631] : [42]) {
            const fork = seed === 631
            for (let mark = 0; mark <= 4; mark++) {
                for (let step = 0; step <= 4; step++) {
                    const width = Math.abs(step - mark)
                    if (width > 2) continue
                    for (let end = 0; end <= 4; end++) {
                        const g = markAt(site, mark, seed)
                        assert.equal(g.move, fork ? 'fork' : 'pin')
                        g.step(toward(g, step))
                        const key = toward(g, step)
                        const clear = width >= (fork ? 2 : 1)
                        assert.equal(g.projectedTile(key), step)
                        assert.equal(g.match.preview(key, 'wait').b.inside, !clear)
                        assert.equal(g.thread!.mark, mark)
                        const jab = g.step(key)
                        assert.equal(g.left.tile, step)
                        if (!clear) {
                            assert.ok(jab.b.damage > 0 && g.left.hp > 0)
                            assert.equal(g.thread!.mark, undefined)
                            assert.equal(g.open, 0)
                            break
                        }
                        assert.equal(jab.b.damage, 0)
                        assert.equal(g.move, 'pull')
                        const n = g.right.due - g.tick
                        assert.equal(n, fork ? 4 : 3)
                        if (Math.abs(end - step) > n) continue
                        for (let i = 1; i < n; i++) g.step(toward(g, end))
                        assert.equal(g.thread!.mark, mark)
                        const bind = end === mark
                        const snap = site === purl && Math.abs(end - mark) >= 3
                        const pull = g.step(toward(g, end))
                        assert.equal(g.left.tile, end)
                        assert.equal(g.thread!.mark, undefined)
                        assert.equal(pull.b.damage === 0, bind || snap)
                        assert.equal(pull.stitch, bind ? 'bound' : snap ? 'snapped' : 'missed')
                        assert.equal(g.thread!.broken, Number(snap))
                        assert.equal(g.open, bind ? 4 : 0)
                    }
                }
            }
        }
    }
})

test('The near edge, an automatic step and an occupied shoulder all change the advice', () => {
    const g = markAt(purl, 3)
    g.step('back')
    g.step('back')
    assert.equal(g.move, 'pull')
    g.step('Blade')
    g.step('back')
    assert.equal(g.thread!.mark, 3)
    assert.equal(g.left.tile, 1)
    assert.equal(guidance(g)?.order, 'back')
    assert.equal(g.step('back').stitch, 'snapped')

    for (const bow of [false, true]) {
        const edge = markAt(purl, 3)
        edge.step('back')
        edge.step('Spark')
        edge.step('back')
        edge.step('back')
        assert.equal(edge.left.tile, 0)
        assert.equal(edge.projectedTile('wait'), 1)
        assert.equal(edge.thread!.mark, 3)
        assert.equal(edge.right.due - edge.tick, 1)
        const cue = guidance(edge, bow)!
        assert.equal(cue.order, bow ? 'Bow' : 'wait')
        assert.match(fallLesson(edge, 'wait', 0), /three stones/)
        assert.equal(edge.step(cue.order).stitch, bow ? 'snapped' : 'missed')
    }
})

type Reader = 'slow' | 'greedy' | 'careful' | 'expert'

// Watch only the displayed countdown, mark, forecast and available keys.
// The expert aims from one edge to the other, setting up the next mark
// during recovery. Keeping the current style leaves automatic steps live.
function choose(g: Contest, reader: Reader): Order {
    const { left, right, tick } = g
    if (reader === 'expert' && g.site === purl) {
        const mark = g.thread!.mark
        if (mark === undefined ? left.tile >= 2 : mark <= 2) return 'close'
        return left.tile ? 'back' : 'wait'
    }
    const due = right.due - tick === 1
    if (reader === 'greedy' && due && orderAvailable(g, 'answer')) return 'answer'
    const flare = left.charge === flareCharge && !left.armed
    if (reader === 'careful' || reader === 'expert' || (reader === 'slow' && due)) {
        const key = guidance(g)?.order ?? 'wait'
        return reader === 'expert' && key === 'wait' && flare ? 'flare' : key
    }
    if (flare) return 'flare'
    if (left.food && left.max - left.hp >= rollHealth) return 'eat'
    return 'wait'
}

test('Take the first needle, then win by binding or snapping on the same dice', () => {
    for (const seed of [42, 631]) {
        for (const style of styles) {
            for (const reader of ['careful', 'expert'] as const) {
                const g = contest(purl, kits[0], style, seed)
                while (g.tick < 3) g.step('wait')
                const hit = g.step('wait')
                assert.equal(hit.stitch, 'pierced')
                assert.ok(hit.b.damage >= 10 && g.left.hp > 0)
                assert.equal(g.thread!.mark, undefined)
                while (g.tick < 160 && g.left.hp && g.right.hp && !g.thread!.freed) {
                    const key = choose(g, reader)
                    assert.ok(orderAvailable(g, key))
                    assert.equal(g.step(key).b.damage, 0)
                }
                assert.ok(g.left.hp)
                if (reader === 'careful') {
                    assert.ok(g.thread!.bound > 0)
                    assert.equal(g.right.hp, 0)
                } else {
                    assert.equal(g.thread!.broken, threadGoal)
                    assert.ok(g.right.hp && g.thread!.freed)
                }
            }
        }
    }
})

function median(ticks: number[]) {
    ticks.sort((a, b) => a - b)
    return ticks[Math.floor(ticks.length / 2)] ?? '—'
}

test('Ash road on the north road dice, 2,000 starts per weapon for each reader and loan', () => {
    const rows = []
    for (const site of seam) {
        for (const kit of kits) {
            for (const reader of ['slow', 'greedy', 'careful', 'expert'] as const) {
                const random = dice(631)
                const wins: number[] = []
                const falls: number[] = []
                const fatal = { pin: 0, fork: 0, pull: 0 }
                let freed = 0
                for (let i = 0; i < 6000; i++) {
                    const g = contest(site, kit, styles[i % 3]!, Math.floor(random() * 2 ** 32))
                    while (g.tick < 160 && g.left.hp && g.right.hp && !g.thread!.freed) {
                        const r = g.step(choose(g, reader))
                        if (!g.left.hp) {
                            assert.ok(r.incoming === 'pin' || r.incoming === 'fork' || r.incoming === 'pull')
                            fatal[r.incoming]++
                            falls.push(g.tick)
                        }
                    }
                    if (g.left.hp && (!g.right.hp || g.thread!.freed)) wins.push(g.tick)
                    if (g.thread!.freed) {
                        assert.ok(g.right.hp && g.thread!.broken === threadGoal)
                        freed++
                    }
                }
                rows.push({ site: site.name, kit: kit.name, reader, wins: wins.length, freed,
                    winTick: median(wins), fallTick: median(falls), ...fatal })
                assert.equal(wins.length + falls.length, 6000)
                if (reader === 'careful' || reader === 'expert') assert.equal(wins.length, 6000)
                if (site !== purl) continue
                if (reader === 'greedy') assert.equal(wins.length, 0)
                if (reader === 'expert') {
                    assert.equal(freed, 6000)
                    assert.ok(wins.every(t => t >= 21 && t <= 26))
                } else assert.equal(freed, 0)
            }
        }
    }
    console.table(rows)
})
