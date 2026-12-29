import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Land } from '../land.ts'
import { Rig } from '../motion.ts'
import { thing } from '../world.ts'
import { louse, runner } from './brood.ts'
import { Action, articulate, skins } from './pose.ts'
import { mother } from './purl.ts'
import { pinlouse, purl, seam, threadGoal } from './thread.ts'

const land = new Land()
const rig = new Rig()

function actor(site: (typeof seam)[number]) {
    const { x, z } = site
    const a = new Action(site, thing(x, land.height(x, z), z, site.radius, site.height, site.name, '', ''))
    a.active = true
    return a
}

function pose(a: Action, time: number) {
    rig.count = 0
    articulate(rig, a, time, land)
}

function joint(bone: number, row: number, height = 0) {
    const i = rig.offset + 12 * bone + 4 * row
    return rig.data[i + 3]! + height * rig.data[i + 1]!
}

for (const site of seam) {
    const make = site === pinlouse ? louse : site === purl ? mother : runner
    const skin = skins[site.id].mesh
    const small = make(false)
    const pin = site === pinlouse ? 6 : 9
    test(site.name + ' casts the actual needle point onto every mark, including at distance', () => {
        assert.ok(skin.indices.length / 3 <= (site === purl ? 1948 : 900))
        assert.ok(small.indices.length / 3 <= (site === purl ? 450 : 330))
        const a = actor(site)
        a.hit = 1
        for (const move of ['pin', 'fork'] as const) {
            if (move === 'fork' && site !== purl) continue
            a.move = move
            for (a.mark = 2; a.mark <= 6; a.mark++) {
                pose(a, 0.3 * a.mark)
                for (const j of move === 'pin' ? [pin] : [6, 9]) {
                    for (const mesh of [skin, small]) {
                        const v = mesh.vertices
                        let low = Infinity
                        for (let k = 0; k < v.length; k += 9) {
                            if (Math.floor(v[k + 8]! / 32) === j) low = Math.min(low, v[k + 1]!)
                        }
                        assert.ok(Math.abs(joint(j, 0, low)) < 0.45)
                        assert.ok(Math.abs(joint(j, 1, low) - 0.03) < 0.001)
                        assert.ok(Math.abs(joint(j, 2, low) - a.mark) < 0.001)
                    }
                }
            }
        }
    })
    test(site.name + ' holds the warning in reduced motion and keeps its feet through impact', () => {
        const a = actor(site)
        const feet = site === pinlouse ? [12, 15, 18, 21, 24, 27] : site === purl ? [12, 15, 18, 21] : [13, 16]
        const position = () => feet.map(j => [joint(j, 0), joint(j, 1), joint(j, 2)])
        pose(a, 0)
        const planted = position()
        for (const move of ['pin', 'fork', 'pull'] as const) {
            if (move === 'fork' && site !== purl || move === 'pull' && site === pinlouse) continue
            a.move = move
            a.hit = a.wind = 0
            a.still = true
            pose(a, 0)
            const rest = joint(pin, 1)
            a.wind = 1
            pose(a, 0)
            const left = joint(6, 1)
            if (move === 'pull') {
                assert.ok(joint(pin, 0) - joint(6, 0) > (site === purl ? 6 : 2.8))
            } else {
                assert.ok(joint(pin, 1) > rest + 1)
                if (site === purl) assert.equal(left > rest + 1, move === 'fork')
            }
            const held = a.wrists.slice()
            pose(a, 8.9)
            assert.deepEqual(a.wrists, held)
            a.still = false
            for (let i = 0; i <= 24; i++) {
                a.wind = 1 - i / 24
                a.hit = i / 24
                pose(a, 0.75 + i / 60)
                assert.deepEqual(position(), planted)
            }
        }
    })
}

test('each snapped strand leaves a gap between the two spools, and the last frees the wrists', () => {
    const a = actor(purl)
    for (a.broken = 0; a.broken <= threadGoal; a.broken++) {
        pose(a, 1)
        for (let i = 0; i < threadGoal; i++) {
            const j = 22 + 2 * i
            for (let axis = 0; axis < 3; axis++) {
                assert.ok(Math.abs(joint(j, axis, -1) - joint(j + 1, axis, -1)) < 0.001)
            }
            // A collapsed cross-section removes the thread from both passes.
            const k = rig.offset + 12 * j
            const width = Math.hypot(rig.data[k]!, rig.data[k + 4]!, rig.data[k + 8]!)
            assert.equal(width > 0.9, i >= a.broken)
        }
        if (a.broken === threadGoal) {
            assert.ok(joint(1, 1) < 4 && joint(9, 0) - joint(6, 0) > 4)
        }
    }
})
