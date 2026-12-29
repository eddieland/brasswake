import { measure } from '../bodies.ts'
import { beatSec } from '../clock.ts'
import { index } from '../land.ts'
import type { Land } from '../land.ts'
import type { Resident, Town } from '../life.ts'
import type { Lights } from '../lights.ts'
import { fabric } from '../materials.ts'
import { blue, clamp, dice, gold, iron, linen, Mesh, oak, shade, timber } from '../mesh.ts'
import type { Batch, renderer, View } from '../renderer.ts'
import { burn, clients, highGrade, race } from './train.ts'
import type { Result, Train } from './train.ts'

type Street = Town['state']
const halfTurn = Math.PI / 2
const enamel = 0x14646b, plum = 0x772449, bread = 0xe38a28
const company = [
    [3, 7, 4, 0xed9231], [-2, -12, 2, 0x3184b4], [-6, -27, 5, 0xd54d24],
] as const
export const firstClient = 48 // Hobb keeps the preceding place on the east road.

// Reserve work space in the crowd, without fencing off any road to the traveller.
export function reserveStalls(occupied: Uint8Array) {
    occupied[index(-3, 3)] = 1
    for (const [x, z] of company) {
        for (let dz = -2; dz <= 2; dz++) {
            const i = index(x === 3 ? x - 3 : x - 1, z + dz)
            occupied.fill(1, i, i + 5)
        }
    }
}

// Set the cut once, before the wardrobe counts the required suits.
export function outfit(state: Street) {
    for (const [i, c] of clients.entries()) {
        const p = state.people[firstClient + i]!
        const [, , style, coat] = company[i]!
        p.target.name = c.name
        p.style = style
        p.hat = style < 4 ? style : 0
        p.body = measure(firstClient + i + 1, style, [6, 1, 2][i])
        p.coat = coat
        p.pants = 0x2a4652
    }
    const runner = state.people[51]!
    runner.target.name = 'Rill'
    runner.style = runner.hat = 0
    runner.body = measure(52, 0, 4)
    runner.coat = 0xbe3470
    runner.line = 'mind the mould'
}

function served(r: Result | undefined) {
    return r === 'plain' || r === 'fine' || r === 'late' || r === 'lost'
}
function shut(r: Result | undefined) {
    return r === 'missed' || r === 'refused'
}

// A thin crowd still has its cast. Include only the people actually working
// at a stall, coming down the pass or carrying lanterns beyond the slider limit.
export const endOfCrew = 62
export function onDuty(train: Train, i: number) {
    if (i < firstClient) return false
    if (i < 51) return true
    if (i === 51) return race(train) !== undefined || train.results[1] === 'lost'
    if (i < 54) return served(train.results[0])
    if (i < 56) return served(train.results[2])
    return i < endOfCrew && train.oil > 0
}

function stand(p: Resident, land: Land, x: number, z: number, angle: number, activity: string) {
    const o = p.target
    o.x = x
    o.z = z
    o.y = land.height(x, z)
    p.angle = angle
    p.tool = p.load = p.step = 0
    p.moving = false
    p.left = p.right = -0.27
    p.activity = activity
}

const wishes = ['rolls for the salt shift', 'a clapper for the fog', 'iron for our stove']
const good = ['still warm!', 'all clear!', 'thaw your boots here']
const bad = ['gone home hungry', 'too thick to see', 'snow in the grate']

export function dress(state: Street, land: Land, train: Train) {
    const { time, people } = state
    const beat = time / beatSec
    for (let i = 0; i < company.length; i++) {
        const [x, z] = company[i]!
        const p = people[firstClient + i]!
        const r = train.results[i]
        const line = (served(r) ? good : shut(r) ? bad : wishes)[i]!
        stand(p, land, x, z + 0.46, i ? 1.88 : -1.88, line)
        p.mood = served(r) ? 1 : shut(r) ? 2 : 0
        p.line = line
        p.left = served(r) ? -1.5 + Math.cos(time * 2.3) * 0.36 : -0.51 + 0.18 * Math.sin(time)
        if (shut(r)) p.angle += i ? 1.15 : -1.15
    }
    // Rill runs the last stretch from the mould to the gate. On losing
    // the race the visitor can still find Rill beside the working bell.
    const left = race(train)
    if (left !== undefined || train.results[1] === 'lost') {
        const remaining = clamp(((left ?? 0) - beat % 1) / 22)
        const p = people[51]!
        stand(p, land, -2.26 - remaining * 0.62, -10.87 + remaining * 14.07, remaining ? Math.PI : -2.9,
            remaining ? 'Taking a clapper to Orrel' : 'Listening for carts')
        p.load = remaining ? 2 : 0
        p.moving = remaining > 0 && remaining < 1
        if (p.moving) p.step = 0.6 * Math.sin(beat * Math.PI)
    }
    if (served(train.results[0])) {
        for (let i = 0; i < 2; i++) {
            const p = people[52 + i]!
            stand(p, land, 2.74 + 1.53 * i, 5.22, 0.53 - 1.28 * i, 'Breaking bread')
            p.line = i ? 'one for the road' : 'pass the salt'
            p.right = -1 - clamp(Math.sin(time * 1.24 + i)) * 1.3
        }
    }
    if (served(train.results[2])) {
        for (let i = 0; i < 2; i++) {
            const p = people[54 + i]!
            stand(p, land, -7.04 + i * 1.31, -29.44, 0.47 - 1.31 * i, 'Warming hands')
            p.line = i ? 'dry at last' : 'room for one more'
            p.left = p.right = -1.25 + Math.sin(time * 2.8 + i) * 0.1
        }
    }
    if (!train.oil) return
    // A pair of lanes round the market and the windward shoulder of the ridge.
    // Keep the loop on the saved oil clock and interpolate the walk between ticks.
    for (let i = 56; i < endOfCrew; i++) {
        const p = people[i]!
        const phase = (burn - train.oil + beat % 1 + 144 - 4 * (i - 56)) % 144
        const north = phase < 72
        const z = 7.5 - 0.49 * Math.min(phase, 144 - phase)
        const turn = clamp((-z - 21) / 6)
        const lane = (north ? 1 : -1) * clamp(Math.min(phase, 144 - phase, Math.abs(72 - phase)) / 2)
        const x = 0.74 * lane - 4 * turn * turn * (3 - 2 * turn)
        stand(p, land, x, z, (north ? Math.PI : 0) + Math.atan(4 * turn * (1 - turn)), 'Carrying a moth lantern')
        p.line = 'light up the ridge'
        p.load = 9
        p.moving = true
        p.step = 0.55 * Math.sin(beat * Math.PI + i)
        p.left = p.right = -2.7
    }
}

function lowField() {
    const m = new Mesh()
    const seed = dice(731)
    m.at(4.8, 0, 14)
    m.surface = fabric.plank
    m.box(0, -0.18, 0, 2.35, 0.34, 3.88, timber)
    m.surface = fabric.straw
    for (let row = 0; row < 5; row++) {
        for (let j = 0; j < 13; j++) {
            const x = row * 0.46 - 0.92 + 0.12 * seed()
            const z = j * 0.29 - 1.78
            const h = 0.72 + 0.39 * seed()
            const sway = 0.14 * (seed() - 0.5)
            const c = shade(bread, 0.72 + 0.46 * seed())
            m.tri([x - 0.14, 0.1, z], [x + 0.15, 0.1, z], [x + sway, h + 0.17, z], 0x887329, 0x716d1f, gold)
            m.tri([x, 0.1, z - 0.13], [x, 0.1, z + 0.14], [x + sway, h + 0.22, z], 0x756b23, 0xa2832a, gold)
            m.tube([x + sway, h, z], [x + sway * 2, h + 0.27, z], 0.075, 0.029, c, 4)
        }
    }
    return m
}

function supper(style: 'bare' | 'plain' | 'fine' | 'empty') {
    const m = new Mesh()
    m.at(4.24, 0, 7.93, -halfTurn)
    m.surface = fabric.stone
    m.box(0, -0.08, 0, 1.59, 0.93, 1.53, 0x875b46, 0.93)
    m.box(0, 0.82, 0.07, 1.78, 0.15, 1.78, 0xcfa471)
    m.surface = fabric.plaster
    m.tube([0, 0.96, 0], [0, 1.63, 0], 0.84, 0.69, 0xcc5929, 10)
    m.tube([0, 1.63, 0], [0, 2, 0], 0.69, 0.24, 0xdb693a, 10)
    m.tube([0, 1.9, 0], [0, 2.56, 0], 0.21, 0.18, 0x863f2b)
    m.tube([0, 2.47, 0], [0, 2.63, 0], 0.24, 0.24, linen)
    m.surface = fabric.stone
    m.box(0, 0.97, 0.814, 0.99, 0.4, 0.12, 0x411e18)
    for (let j = 0; j < 9; j++) {
        const a = j * Math.PI / 9, b = a + Math.PI * 0.108
        const x = Math.cos(a), y = Math.sin(a)
        const u = Math.cos(b), v = Math.sin(b)
        m.tri([0, 1.32, 0.85], [x * 0.5, 1.32 + y * 0.5, 0.85], [u * 0.5, 1.32 + v * 0.5, 0.85], 0x411e18)
        m.quad([x * 0.44, 1.32 + y * 0.44, 0.9], [u * 0.44, 1.32 + v * 0.44, 0.9],
            [u * 0.61, 1.32 + v * 0.61, 0.9], [x * 0.61, 1.32 + y * 0.61, 0.9], j % 2 ? 0xdf9f64 : linen)
    }
    for (const s of [-1, 1]) m.box(s * 0.526, 0.97, 0.79, 0.17, 0.36, 0.23, 0xdf9f64)
    m.part = 1
    for (let i = 0; i < 5; i++) {
        m.tube([0.14 * (i - 2), 1, 0.89], [0.1 * (i - 2), 1.47 - 0.07 * Math.abs(i - 2), 0.89], 0.088, 0, gold, 4)
    }
    m.at(3.65, 0, 6.12, -halfTurn)
    m.part = 0
    m.surface = fabric.plank
    for (const s of [-1, 1]) {
        for (const k of [-1, 1]) m.box(0.55 * s, -0.04, 0.34 * k, 0.095, 0.93, 0.095, timber)
    }
    m.box(0, 0.85, 0, 1.43, 0.11, 1.05, oak)
    if (style === 'bare') return m
    const sides = [-1, 1]
    m.surface = fabric.linen
    const c = style === 'empty' ? plum : style === 'fine' ? 0x2db7aa : blue
    m.box(0, 0.96, 0, 1.4, 0.06, 1.11, c)
    m.box(0, 0.53, 0.54, 1.4, 0.45, 0.04, c)
    for (const s of sides) m.box(0, 0.61 + s * 0.036, 0.56, 1.4, 0.028, 0.02, linen)
    if (style === 'empty') {
        for (const s of sides) m.box(s * 0.318, 0.53, 0.58, 0.05, 0.45, 0.04, linen, 1, -s * 0.63)
        return m
    }
    for (const s of sides) {
        m.tube([0.33 * s, 1.01, 0], [0.33 * s, 1.12, 0], 0.2, 0.32, linen, 10)
        m.tube([0.33 * s, 1.11, 0], [0.33 * s, 1.24, 0], 0.21, 0.26, bread, 8)
        m.tube([0.33 * s, 1.24, 0], [0.33 * s, 1.36, 0], 0.26, 0.17, bread, 8)
        for (const j of [-1, 0, 1]) m.box(s * 0.33 + j * 0.086, 1.36, 0, 0.032, 0.012, 0.21, linen)
        if (style === 'fine') {
            m.tube([s * 0.41, 1.02, 0.35], [s * 0.41, 1.16, 0.35], 0.07, 0.13, 0xe22914, 7)
            m.tube([s * 0.41, 1.16, 0.35], [s * 0.41, 1.24, 0.35], 0.13, 0.07, 0xed3a20, 7)
            m.tube([s * 0.41, 1.23, 0.35], [s * 0.4, 1.32, 0.35], 0.014, 0.01, oak, 4)
            m.tri([s * 0.41, 1.24, 0.35], [s * 0.26, 1.35, 0.35], [s * 0.38, 1.36, 0.35], 0x7da624)
        }
    }
    return m
}

function belfry() {
    const m = new Mesh()
    m.at(-2.85, 0, -13.4, halfTurn)
    for (const s of [-1, 1]) {
        m.surface = fabric.stone
        m.box(0.89 * s, -0.08, 0, 0.48, 0.48, 0.81, 0x8c8370, 0.86)
        m.surface = fabric.plank
        m.box(0.89 * s, 0.33, 0, 0.19, 2.76, 0.19, timber)
        m.tube([0.89 * s, 2.42, 0], [0.32 * s, 3.12, 0], 0.072, 0.08, oak, 4)
        for (const y of [0.5, 2.44, 2.56]) m.box(0.89 * s, y, 0, 0.23, 0.074, 0.23, gold)
    }
    m.box(0, 3.06, 0, 2.58, 0.16, 0.28, oak)
    // A watch light on the near post keeps the mouth of the bell in view at night.
    m.box(-0.89, 2.56, 0.29, 0.105, 0.09, 0.54, timber)
    m.box(-0.89, 2.44, 0.48, 0.31, 0.13, 0.31, iron, 0.56)
    m.box(-0.89, 2.04, 0.48, 0.3, 0.08, 0.3, iron)
    m.part = 1
    m.box(-0.89, 2.12, 0.48, 0.24, 0.32, 0.24, 0xffcd62)
    m.part = 0
    m.surface = fabric.tile
    m.box(0, 3.21, 0, 2.61, 0.35, 0.86, enamel, 0.47)
    m.box(0, 3.56, 0, 1.34, 0.13, 0.48, gold)
    return m
}

function bell(style: 'oak' | 'star' | 'empty' | 'tied') {
    const m = new Mesh()
    m.surface = fabric.brass
    const c = style === 'empty' || style === 'tied' ? 0x799181 : 0xfdb333
    m.tube([0, -0.21, 0], [0, 0, 0], 0.084, 0.09, iron)
    m.tube([0, -0.43, 0], [0, -0.16, 0], 0.39, 0.24, c, 12)
    m.tube([0, -1.1, 0], [0, -0.43, 0], 0.5, 0.39, c, 12)
    m.tube([0, -1.32, 0], [0, -1.1, 0], 0.68, 0.50, c, 12)
    m.tube([0, -1.41, 0], [0, -1.32, 0], 0.68, 0.68, c, 12)
    m.tube([0, -1.41, 0], [0, -1.39, 0], 0.63, 0.6, iron, 12)
    for (const y of [-0.98, -0.61]) {
        const r = 0.338 - y * 0.17
        m.tube([0, y, 0], [0, y + 0.072, 0], r, r - 0.01, style === 'star' ? linen : enamel, 12)
    }
    if (style === 'tied') {
        m.surface = fabric.cloth
        m.tube([0, -1.46, 0], [0, -1.13, 0], 0.71, 0.62, plum, 12)
        for (const side of [-1, 1]) m.tri([0, -1.35, 0.72], [side * 0.17, -1.3, 0.73], [side * 0.31, -1.96, 0.71], plum)
    } else if (style !== 'empty') {
        const finish = style === 'star' ? 0x8ad9f6 : oak
        m.tube([0, -1.81, 0], [0, -1.36, 0], 0.065, 0.066, iron)
        m.tube([0, -1.85, 0], [0, -1.72, 0], 0.09, 0.2, finish, 8)
        m.tube([0, -1.72, 0], [0, -1.56, 0], 0.2, 0.1, finish, 8)
    }
    return m
}

function hearth(base: number, style: 'base' | 'snow' | 'single' | 'double') {
    const m = new Mesh()
    m.at(-6.65, base, -28.3, halfTurn)
    m.surface = fabric.stone
    m.box(0, -0.34, 0, 1.82, 0.55, 1.47, 0x686670, 0.89)
    m.box(0, 0.2, 0, 1.82, 0.13, 1.47, 0xa1968b)
    if (style === 'base') return m
    if (style === 'snow') {
        m.surface = fabric.snow
        m.box(0, 0.29, 0, 1.87, 0.24, 1.54, 0xfbfcff, 0.93)
        m.tube([0.11, 0.43, -0.08], [-0.14, 0.91, -0.08], 0.72, 0.22, 0xffffff, 9)
        m.box(0.1, 0.14, 0.68, 0.64, 0.4, 0.21, 0xbcd5e6, 0.83)
        return m
    }
    m.surface = fabric.metal
    const c = style === 'double' ? 0x287777 : iron
    m.box(0, 0.33, 0, 1.37, 1.24, 1.13, c, 0.91)
    for (const h of [0.39, 1.42]) m.box(0, h, 0, 1.44, 0.1, 1.22, 0xc26937)
    m.box(0, 0.65, 0.58, 0.97, 0.61, 0.12, 0x271d1d)
    m.part = 1
    for (let j = -2; j <= 2; j++) m.box(j * 0.16, 0.71, 0.644, 0.108, 0.46, 0.024, 0xff712a)
    m.part = 0
    m.tube([-0.29, 1.54, -0.1], [-0.29, 2.93, -0.1], 0.18, 0.17, iron, 8)
    for (const h of [1.55, 2.42, 2.83]) m.tube([-0.29, h, -0.1], [-0.29, h + 0.09, -0.1], 0.24, 0.23, gold, 8)
    if (style === 'double') {
        m.tube([0.29, 1.56, 0], [0.29, 1.98, 0], 0.31, 0.34, 0xd5803d, 9)
        m.tube([0.29, 1.98, 0], [0.29, 2.12, 0], 0.36, 0.066, linen, 9)
        m.tube([0.29, 2.12, 0], [0.29, 2.2, 0], 0.096, 0.097, iron, 6)
    }
    m.part = 15
    for (let i = 0; i < 5; i++) {
        m.dye = i / 5
        m.tube([-0.29, 2.33, -0.1], [-0.27, 2.56, -0.1], 0.097, 0.17, 0xe1d7cc, 5)
    }
    return m
}

// The glowing body is a ribbed paper lantern. Each wing folds into a dark
// lower lobe and a bright upper one with the same eye on the return walk.
function moth() {
    const m = new Mesh()
    m.surface = fabric.plank
    m.tube([-0.39, 0, 0], [0.39, 0, 0], 0.043, 0.043, oak)
    m.tube([0, 0, 0], [0, 0.57, 0], 0.054, 0.041, timber)
    m.part = 1
    m.tube([0, 0.49, 0], [0, 0.87, 0], 0.084, 0.214, 0xffde63, 8)
    m.tube([0, 0.87, 0], [0, 1.21, 0], 0.214, 0.1, 0xffeda5, 8)
    m.part = 0
    for (const h of [0.48, 0.85, 1.18]) {
        const r = h === 0.85 ? 0.224 : 0.147
        m.tube([0, h, 0], [0, h + 0.05, 0], r, r, gold, 8)
    }
    for (const s of [-1, 1]) {
        m.tube([s * 0.035, 1.24, 0], [s * 0.18, 1.49, 0], 0.024, 0.016, iron, 4)
        m.surface = fabric.linen
        m.quad([0, 0.89, 0], [0.65 * s, 0.97, 0], [0.74 * s, 0.57, -0.06], [0.42 * s, 0.34, -0.06], plum, plum, 0xe34c41, gold)
        m.quad([0, 0.91, 0], [0.81 * s, 1.57, 0], [1.03 * s, 1.26, 0], [0.68 * s, 0.79, 0], enamel, 0x43cbbb, enamel, 0x0e314c)
        m.tri([0, 0.81, 0], [0.68 * s, 0.79, 0], [0, 1, 0], gold)
        m.part = 1
        m.tube([s * 0.67, 1.17, -0.012], [s * 0.67, 1.17, 0.012], 0.135, 0.135, linen, 8)
        m.tube([s * 0.67, 1.17, 0.019], [s * 0.67, 1.17, -0.019], 0.135, 0.135, linen, 8)
        m.part = 0
        m.tube([s * 0.67, 1.17, -0.026], [s * 0.67, 1.17, 0.026], 0.071, 0.071, plum, 8)
        m.tube([s * 0.67, 1.17, 0.033], [s * 0.67, 1.17, -0.033], 0.071, 0.071, plum, 8)
        m.part = 2
        m.dye = 0.47
        m.tri([s * 0.49, 0.47, -0.05], [s * 0.62, 0.47, -0.05], [s * 0.52, -0.06, -0.17], 0xff7717)
        m.part = m.dye = 0
    }
    return m
}

function put(b: Batch, x: number, y: number, z: number, yaw: number, angle = 0, size = 1) {
    const i = b.size++ * 12
    b.data[i] = x
    b.data[i + 1] = y
    b.data[i + 2] = z
    b.data[i + 3] = yaw
    b.data[i + 4] = size
    b.data[i + 5] = angle
    b.data[i + 6] = 1
}

export function trainView(gpu: ReturnType<typeof renderer>, view: View, land: Land, state: Street, train: Train) {
    const base = land.height(-6.65, -28.3)
    const field = gpu.upload(lowField())
    const covers = {
        bare: gpu.upload(supper('bare')), plain: gpu.upload(supper('plain')),
        fine: gpu.upload(supper('fine')), empty: gpu.upload(supper('empty')),
    }
    const frame = gpu.upload(belfry())
    const bells = {
        oak: gpu.upload(bell('oak'), 1), star: gpu.upload(bell('star'), 1),
        empty: gpu.upload(bell('empty'), 1), tied: gpu.upload(bell('tied'), 1),
    }
    const stove = {
        base: gpu.upload(hearth(base, 'base')), snow: gpu.upload(hearth(base, 'snow')),
        single: gpu.upload(hearth(base, 'single')), double: gpu.upload(hearth(base, 'double')),
    }
    const moths = gpu.upload(moth(), 9)
    function light(pools: Lights, t: number, day: number) {
        pools.add(view, 3.23, 1.34, 7.91, 1.14 - 0.71 * day)
        pools.add(view, -2.17, 2.27, -12.51, 0.93 - 0.49 * day)
        if (served(train.results[2])) pools.add(view, -5.85, base + 1.05, -28.3, 1.54 - 0.61 * day + 0.08 * Math.cos(11 * t))
        if (!train.oil) return
        for (let i = 56; i < endOfCrew; i++) {
            const o = state.people[i]!.target
            pools.add(view, o.x, o.y + 2.6, o.z, 1.73 * (1 - day))
        }
    }
    function draw(depth: boolean, still: boolean) {
        const t = still ? 0 : state.time
        const [meal, warning, heat] = train.results
        if (gpu.visible(4.8, 0.74, 14, 2.65)) gpu.draw(field)
        if (gpu.visible(4, 1.43, 7, 2.76)) {
            gpu.draw(served(meal) ? highGrade(train, 0) ? covers.fine : covers.plain : shut(meal) ? covers.empty : covers.bare)
            if (train.oil) put(moths, 4.24, 2.57, 7.93, -halfTurn)
        }
        if (gpu.visible(-2.85, 1.85, -13.4, 2.7)) {
            gpu.draw(frame)
            const shell = served(warning) ? highGrade(train, 1) ? bells.star : bells.oak : shut(warning) ? bells.tied : bells.empty
            const tilt = served(warning) ? 0.49 * Math.sin(3.15 * t) : 0
            put(shell, -2.85, 3.08, -13.4, halfTurn, tilt)
            gpu.draw(shell, 2)
            if (train.oil) put(moths, -2.85, 3.64, -13.4, halfTurn)
        }
        if (gpu.visible(-6.65, base + 1.93, -28.3, 2.7)) {
            gpu.draw(served(heat) ? highGrade(train, 2) ? stove.double : stove.single : shut(heat) ? stove.snow : stove.base)
            if (train.oil) {
                const perch = highGrade(train, 2) ? 2.2 : served(heat) ? 1.57 : 0.9
                put(moths, -6.65, base + perch, -28.59, halfTurn, 0, 0.73)
            }
        }
        if (!train.oil) return
        for (let i = 56; i < endOfCrew; i++) {
            const p = state.people[i]!
            const o = p.target
            if (p.load !== 9 || !gpu.visible(o.x, o.y + 2.89, o.z, 1.34)) continue
            if (!depth && view.obstructs(o.x, o.z, 0.83, view.treeDepth)) continue
            put(moths, o.x + 0.17 * Math.sin(p.angle), o.y + 1.97, o.z + 0.17 * Math.cos(p.angle), p.angle, 0.074 * Math.sin(4 * t + i))
        }
        gpu.draw(moths, 2)
    }
    return { light, draw }
}
