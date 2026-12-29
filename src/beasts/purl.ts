import { fabric } from '../materials.ts'
import { Mesh, TAU, clamp } from '../mesh.ts'
import type { Point } from '../mesh.ts'
import type { Rig } from '../motion.ts'
import type { Action } from './pose.ts'
import { threadGoal } from './thread.ts'
import { bend, cut, gold, hinge, jade, lens, needle, plum, red, shell, silk, soot, wax } from './spindle.ts'

function bobbin(m: Mesh, near: boolean) {
    const n = near ? 8 : 5
    m.surface = fabric.brass
    if (near) {
        cut(m, n, [0, 0.24, 0.24, 0, plum], [0.38, 0.46, 0.46, 0, soot],
            [0.51, 0.67, 0.67, 0, gold], [0.68, 0.67, 0.67, 0, gold],
            [0.68, 0.43, 0.43, 0, wax])
    }
    m.surface = fabric.linen
    cut(m, n,
        [near ? 0.6 : 0, 0.44, 0.44, 0, red], [0.92, 0.54, 0.54, 0, silk],
        [2.66, 0.5, 0.5, 0, red], [2.94, 0.43, 0.43, 0, silk])
    if (near) {
        // The outer winding crosses the previous one. Match the eight flats
        // of the core so the ribbon disappears into the reel at the back.
        for (let i = 0; i < 4; i++) {
            const h = 1.02 + 0.47 * i
            const ribbon = (j: number, edge: number): Point => {
                const angle = ((j + 0.5) * TAU) / n
                const r = 0.565 - 0.009 * i + 0.006 * edge
                const pitch = (i % 2 ? -0.23 : 0.23) * Math.sin(angle)
                return [r * Math.sin(angle), h + pitch + edge * 0.16, r * Math.cos(angle)]
            }
            for (let j = 0; j < n; j++) {
                const tint = i === 2 ? 0xffc863 : 0xff9555
                m.quad(ribbon(j, 0), ribbon(j + 1, 0), ribbon(j + 1, 1), ribbon(j, 1), silk, silk, tint, tint)
            }
        }
    }
    m.surface = fabric.brass
    cut(m, n, [2.76, 0.46, 0.46, 0, soot], [2.81, 0.77, 0.77, 0, gold],
        [3.13, 0.77, 0.77, 0, gold], [3.13, 0, 0, 0, red])
    if (near) {
        m.surface = fabric.metal
        m.tube([0, 2.92, 0], [0, 3.04, 0], 0.787, 0.787, shell, n)
        m.tube([0, 3.13, 0], [0, 3.25, 0], 0.29, 0.25, soot)
    }
    m.surface = fabric.plain
}

function mask(m: Mesh, near: boolean) {
    m.bone = 1
    m.surface = fabric.linen
    cut(m, near ? 8 : 5,
        [-0.92, 0, 0, 0.67, red], [-0.24, 0.8, 0.63, 0.23, wax],
        [0.47, 0.97, 0.5, 0.11, wax], [1.03, 0, 0, -0.07, 0xffcf70])
    for (const s of [-1, 1]) {
        m.tube([s * 0.49, 0.36, 0.06], [s * 1.07, 0.85, -0.12], 0.32, 0, jade, 5)
        if (!near) continue
        m.at(s * 0.47, 0.074, 0.59, s * 0.31, 1.11)
        lens(m, s, red)
        m.tube([s * 0.2, 0.19, 0.9], [s * 0.97, 0.68, 0.42], 0.096, 0.13, soot, 5)
        m.tube([s * 0.19, -0.21, 0.811], [s * 0.38, -0.71, 0.83], 0.143, 0, soot, 5)
        m.tube([s * 0.55, -0.37, 0.51], [s * 0.82, -0.85, 0.47], 0.148, 0, gold, 5)
    }
    if (near) {
        m.surface = fabric.brass
        m.tube([0, 0.49, 0.54], [0, 0.49, 0.68], 0.181, 0.114, gold, 5)
        m.surface = fabric.plain
    }
}

export function mother(near = true) {
    const m = new Mesh()
    cut(m, near ? 9 : 5,
        [-1.81, 0, 0, -0.2, soot], [-1.15, 0.84, 0.77, -0.13, plum],
        [0.05, 1.03, 0.86, -0.07, shell], [0.7, 0.69, 0.65, 0, jade], [1.1, 0, 0, 0, jade])
    if (near) {
        m.surface = fabric.linen
        // The last two pairs of plates hang like a skirt below her head.
        for (let i = 0; i < 2; i++) {
            const h = -1.1 + i * 0.57, w = 0.85 + i * 0.14
            cut(m, 9, [h - 0.48, w * 0.69, 0.67, -0.02, red],
                [h - 0.03, w, w, 0, gold], [h + 0.41, w + 0.04, w + 0.04, 0, shell])
        }
        for (const s of [-1, 1]) {
            m.tube([s * 0.72, 0.22, 0], [s * 1.29, -1.1, -0.46], 0.34, 0, 0x339596)
            m.tube([s * 0.63, -0.01, 0.63], [s * 0.91, -1.53, 0.34], 0.36, 0, jade)
            m.tube([s * 0.11, -0.29, 0.82], [s * 0.36, -1.22, 0.93], 0.121, 0, red, 5)
        }
        m.surface = fabric.plain
    }
    mask(m, near)
    for (let i = 0; i < 2; i++) {
        m.bone = 2 + i
        bobbin(m, near)
        m.bone = 4 + 3 * i
        m.tube([0, 0.11, 0], [0, -1.1, 0], 0.38, 0.24, shell, near ? 7 : 4)
        if (near) m.tube([0, -0.16, 0], [0, -0.43, 0], 0.4, 0.32, jade)
        m.bone++
        m.tube([0, 0.08, 0], [0, -1, 0], 0.234, 0.15, plum, near ? 6 : 4)
        if (near) {
            m.surface = fabric.brass
            m.tube([0, 0.09, 0], [0, -0.17, 0], 0.3, 0.28, gold)
            m.tube([0, -0.72, 0], [0, -0.91, 0], 0.18, 0.226, gold)
        }
        m.bone++
        needle(m, near, 1)
    }
    for (let leg = 0; leg < 4; leg++) {
        m.bone = 10 + leg * 3
        m.tube([0, 0.1, 0], [0, -1.1, 0], 0.36, 0.24, leg < 2 ? shell : plum, near ? 6 : 4)
        m.bone++
        m.tube([0, 0.14, 0], [0, -1, 0], 0.191, 0.089, soot, near ? 6 : 4)
        if (near) {
            m.tube([0, 0, 0], [0, -0.26, 0], 0.231, 0.186, jade, 5)
            m.surface = fabric.brass
            m.tube([0, -0.26, 0], [0, -0.34, 0], 0.194, 0.178, gold, 5)
            m.surface = fabric.plain
        }
        m.bone++
        m.box(0, 0, 0.12, 0.416, 0.36, 0.62, plum, 0.43, 0, -0.12)
        if (near) m.box(0, 0, 0.35, 0.36, 0.16, 0.25, gold, 0.8, 0, -0.07)
    }
    // Three skeins between her spindles, two curved threads reaching the needles.
    m.surface = fabric.linen
    for (let j = 22; j < 32; j++) {
        m.bone = j
        if (!near && (j < 26 || j > 27)) continue
        m.tube([0, 0.012, 0], [0, -1.012, 0], 0.055, 0.055, j < 24 ? wax : 0xff9358, 4)
    }
    return m
}

const arc = 0.424
const length = 2.48

export function darn(r: Rig, a: Action, time: number) {
    const t = a.still ? 0 : time
    const pull = a.move === 'pull'
    const last = Number(a.lastTick)
    const ease = a.fellAt === undefined ? 1 : 1 - clamp((time - a.fellAt) * 3)
    const hit = a.hit * ease
    const tug = pull ? hit : 0, strike = pull ? 0 : hit
    const wind = Math.min(a.wind, 1 - hit) * ease
    const spread = pull ? wind : 0
    const bound = a.snag * (1 - hit) * ease
    // With the third thread gone the reels flop out and she bows, alive.
    const free = a.broken === threadGoal && a.fellAt === undefined ? 1 - hit : 0
    const idle = a.active ? 0 : clamp(Math.sin(0.82 * t) * 2 - 0.72)
    const weave = idle * Math.sin(4.7 * t)
    const crouch = 0.49 * strike + 0.36 * tug + 0.76 * bound + 0.71 * free
    const x = 0.092 * Math.sin(1.39 * t) + 0.23 * weave + 0.19 * wind * Number(a.move === 'pin')
    const y = 3.91 + 0.06 * Math.sin(t * 2.1) + 0.17 * wind - crouch - 0.12 * a.recoil
    const z = 0.91 * strike + 0.34 * bound + 0.36 * free - 0.21 * wind - 0.22 * a.recoil
    const nod = 0.13 + 0.15 * idle + 0.24 * bound + 0.17 * strike + 0.58 * free
    const yaw = a.turn + 0.21 * weave
    r.trunk(0, 1, 1, 1, 0, x, y, z, 1, 0, Math.cos(nod), Math.sin(nod))
    r.trunk(1, 1, 1, 1, 0, x, y + 0.7, z + 0.59, Math.cos(yaw), Math.sin(yaw), Math.cos(nod), Math.sin(nod))
    for (let i = 0; i < 2; i++) {
        const s = 2 * i - 1
        const pitchReel = -0.1 + 0.24 * strike
        const rest = arc + 0.36 * spread + 0.43 * bound - 0.087 * wind + 0.52 * free
        const tilt = rest + 0.09 * Math.sin(t * 1.8 + i)
        const base = x + s * 0.45
        const crest = y + 0.96
        hinge(r, 2 + i, base, crest, z, -s * tilt, pitchReel)
        for (let h = 0; h < 3; h++) {
            const len = 1.69 + h * 0.44
            const radius = len * Math.cos(pitchReel)
            const endX = base + s * radius * Math.sin(tilt)
            const endY = crest + radius * Math.cos(tilt)
            const endZ = z + len * Math.sin(pitchReel)
            const drop = (1 - spread) * (0.28 + Math.sin(3 * t + h) * 0.073)
            const intact = h >= a.broken ? 1 : 0
            r.segment(22 + h * 2 + i, 0, 0, 0, 1, endX, endY, endZ,
                x, crest + radius * Math.cos(rest) - drop, endZ + 0.2, intact)
        }

        // She raises the point nearest the advancing foot or both for the fork.
        // For a pull the points stay low while the arms go out to the sides.
        const pin = a.move === 'fork' || (a.move === 'pin' && i === 1)
        const lift = pin ? wind : 0
        const down = pin ? strike : 0
        const roll = s * (0.04 + 0.11 * lift + 0.23 * free - 0.99 * spread - 0.61 * (tug + bound)) * (1 - down)
        const pitch = -0.12 - 0.09 * lift - 0.08 * spread - down * (0.14 + 0.14 * (a.mark - 2))
        const freeX = s * (2.61 + 0.26 * lift + 0.77 * spread - 3.52 * tug - 3.05 * bound - 1.13 * idle)
        const freeY = 2.97 + 0.073 * Math.sin(2.6 * t + i) + (2.54 + 0.42 * last) * lift + 0.54 * spread
            - 0.71 * tug - 0.6 * bound + idle * 0.66 + s * weave * 0.26
        const freeZ = 0.55 + 0.37 * lift + 0.82 * idle + (0.94 + 0.24 * s) * (tug + bound)
        // The point lands exactly on the marked stone. A fork straddles it.
        const wx = freeX * (1 - down) + (i ? 0.4 : -0.4) * down * Number(a.move === 'fork')
        const wy = freeY * (1 - down) + (length * Math.cos(pitch) + 0.03) * down
        const wz = freeZ * (1 - down) + (a.mark + length * Math.sin(pitch)) * down
        const j = 4 + i * 3
        bend(r, j, 1.76, x + s * 0.74, y, z + 0.14, wx - 0.54 * Math.sin(roll) * Math.cos(pitch),
            wy + 0.54 * Math.cos(roll) * Math.cos(pitch), wz + 0.54 * Math.sin(pitch),
            s * (0.58 + 0.92 * lift), 1 - 1.58 * lift, -0.54)
        hinge(r, j + 2, wx, wy, wz, roll, pitch)
        const k = i * 3
        a.wrists[k] = wx
        a.wrists[k + 1] = wy
        a.wrists[k + 2] = wz
        const mx = (x + wx) / 2, my = (y + wy) / 2 - 1.17 * (1 - spread)
        const mz = (z + 1.11 + wz) / 2
        r.segment(28 + i * 2, 0, 0, 0, 1, x + s * 0.18, y - 0.72, z + 0.82, mx, my, mz)
        r.segment(29 + i * 2, 0, 0, 0, 1, mx, my, mz, wx, wy, wz)
    }
    for (let i = 0; i < 4; i++) {
        const s = i % 2 ? 1 : -1
        const front = i < 2
        const j = 10 + i * 3
        const legX = s * (front ? 1.97 : 0.65), legZ = front ? 0.86 : -1.06
        bend(r, j, 1.6, x + 0.46 * s, y - 1.14, z + (front ? 0.32 : -0.41),
            legX, 0.23, legZ, s * (front ? 0.83 : 0.44), 0, front ? 1 : -1)
        r.ring(j + 2, legX, 0, legZ)
    }
}
