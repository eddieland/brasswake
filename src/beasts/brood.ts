import { fabric } from '../materials.ts'
import { Mesh, clamp } from '../mesh.ts'
import type { Rig } from '../motion.ts'
import type { Action } from './pose.ts'
import { bend, cut, gold, hinge, jade, lens, needle, plum, red, shell, silk, soot, wax } from './spindle.ts'

// These workers cast an eyed pin on a line. One has a sprung tail, the other
// grips the blunt end between her claws. The point lands in the same footprint.
const pinLength = 0.58
function cast(r: Rig, a: Action, x: number, y: number, z: number, pitch: number, hit: number) {
    const angle = pitch * (1 - hit)
    const wx = x * (1 - hit)
    const wy = y * (1 - hit) + (2.48 * pinLength + 0.03) * hit
    const wz = z + (a.mark - z) * hit
    const pin = a.site.id === 'pinlouse' ? 6 : 9
    hinge(r, pin, wx, wy, wz, 0, angle)
    r.segment(pin + 1, 0, 0, 0, 1, x, y, z, wx, wy, wz, hit > 0 ? 1 : 0)
    a.wrists[3] = wx
    a.wrists[4] = wy
    a.wrists[5] = wz
}

function pinAndLine(m: Mesh, near: boolean, j: number) {
    m.bone = j
    needle(m, near, pinLength)
    m.bone++
    m.surface = fabric.linen
    m.tube([0, 0, 0], [0, -1, 0], 0.043, 0.043, silk, 4)
    m.surface = fabric.plain
}

export function louse(near = true) {
    const m = new Mesh()
    // Three overlapping shields, with turned rims along the back.
    if (near) {
        for (let i = 0; i < 3; i++) {
            const h = 0.12 * (i % 2), z = (i - 1) * 0.53
            cut(m, 8,
                [-0.39, 0.49, 0.43, z, plum], [0, 0.93, 0.52, z, shell],
                [0.14 + h, 0.89, 0.52, z - 0.04, jade], [0.57 + h, 0.56, 0.39, z - 0.12, shell],
                [0.78 + h, 0, 0, z - 0.15, jade])
            m.surface = fabric.brass
            m.tube([0, 0.48 + h, z], [0, 0.93 + h, z - 0.41], 0.18, 0, gold, 5)
            m.surface = fabric.plain
        }
    } else {
        cut(m, 6, [-0.43, 0, 0, 0, soot], [0.09, 1, 1.1, 0, shell], [0.79, 0, 0, 0, jade])
    }
    m.bone = 1
    cut(m, near ? 8 : 5, [-0.38, 0, 0, 0.28, soot], [-0.18, 0.65, 0.53, 0.03, plum],
        [0.24, 0.58, 0.43, 0, shell], [0.41, 0, 0, 0, jade])
    for (const s of [-1, 1]) {
        m.tube([s * 0.41, -0.12, 0.34], [s * 0.17, -0.34, 0.63], 0.139, 0, wax, 5)
        if (!near) continue
        m.at(s * 0.27, 0.01, 0.42, s * 0.2, 0.67)
        lens(m, s, gold)
        m.tube([s * 0.15, 0.23, 0.21], [s * 0.62, 0.55, 0.68], 0.044, 0.032, soot, 4)
        m.tube([s * 0.56, 0.51, 0.61], [s * 0.71, 0.66, 0.81], 0.077, 0, silk, 4)
    }
    // Hinge and spring on the final segment of the shell.
    for (let i = 0; i < 2; i++) {
        m.bone = i + 2
        m.tube([0, 0.09, 0], [0, -1.08, 0], 0.2, 0.125, plum, near ? 6 : 4)
        if (near) {
            m.tube([0, -0.38, 0], [0, -0.52, 0], 0.204, 0.186, red)
            m.tube([0, -0.55, 0], [0, -0.66, 0], 0.179, 0.165, gold)
        }
    }
    pinAndLine(m, near, 6)
    for (let i = 0; i < 6; i++) {
        m.bone = 10 + i * 3
        m.tube([0, 0.04, 0], [0, -1.11, 0], 0.113, 0.102, red, 4)
        m.bone++
        m.tube([0, 0.05, 0], [0, -1, 0], 0.109, 0.058, plum, 4)
        m.bone++
        m.box(0, 0, 0, 0.181, 0.15, 0.282, gold, 0.68)
    }
    return m
}

export function prick(r: Rig, a: Action, time: number) {
    const t = a.still ? 0 : time
    const hit = a.hit
    const lift = Math.min(a.wind, 1 - hit)
    const beat = a.lastTick ? lift : 0
    const scratch = a.active ? 0 : clamp(1.8 * Math.cos(t * 0.87))
    const y = 0.81 + 0.022 * Math.sin(3 * t) - 0.21 * hit - 0.13 * a.recoil + 0.089 * lift
    const z = 0.22 * hit - 0.12 * lift - 0.14 * a.recoil
    const arch = 0.18 * (hit - lift)
    r.trunk(0, 1, 1, 1, 0, 0, y, z, 1, 0, Math.cos(arch), Math.sin(arch))
    const look = a.turn + 0.29 * scratch * Math.sin(5 * t)
    const nod = 0.19 * scratch - 0.15 * lift + 0.16 * hit
    r.trunk(1, 1, 1, 1, 0, 0, y - 0.04, z + 0.85, Math.cos(look), Math.sin(look), Math.cos(nod), Math.sin(nod))

    const x = 1.26 - 0.39 * lift - 0.46 * hit + 0.19 * Math.sin(2.1 * t)
    const high = 1.96 + 0.06 * Math.cos(1.4 * t) + 1.18 * lift + 0.16 * beat - 0.11 * hit
    const out = 0.16 + 0.31 * lift + 0.88 * hit
    bend(r, 2, 1.57, 0, y + 0.17, z - 0.77, x, high + 0.3, out, 1, 1.15, -1)
    cast(r, a, x, high, out, -0.08 - 0.31 * lift, hit)
    a.wrists.copyWithin(0, 3)
    for (let i = 0; i < 6; i++) {
        const s = i % 2 ? 1 : -1
        const j = 10 + i * 3
        const footZ = (1 - (i >> 1)) * 0.92, footX = s * (footZ ? 1.04 : 1.29)
        bend(r, j, 0.643, s * 0.48, y - 0.01, z + footZ * 0.56, footX, 0.08, footZ, s, 1, footZ * 0.37)
        r.ring(j + 2, footX, 0, footZ)
    }
}

const rust = 0xbc5130
export function runner(near = true) {
    const m = new Mesh()
    m.surface = fabric.linen
    cut(m, near ? 8 : 5, [-0.83, 0, 0, -0.12, red], [-0.51, 0.52, 0.66, -0.17, rust],
        [0.43, 0.47, 0.42, 0, silk], [0.66, 0, 0, 0, gold])
    if (near) {
        for (let i = -1; i <= 1; i++) {
            m.tube([i * 0.17, 0.43, 0.28], [i * 0.28, -0.28 + 0.14 * Math.abs(i), 0.49], 0.22, 0, wax)
        }
    }
    // A long counterweight swings behind her as she reels in the silk.
    m.bone = 19
    m.tube([0, 0, 0], [0, -1, 0], 0.082, 0.128, rust, 5)
    m.bone = 17
    const sides = near ? 7 : 4
    cut(m, sides, [-0.62, 0, 0, 0, plum], [-0.51, 0.43, 0.43, 0, gold],
        [-0.39, 0.39, 0.39, 0, red], [0.39, 0.39, 0.39, 0, silk],
        [0.51, 0.43, 0.43, 0, gold], [0.62, 0, 0, 0, plum])
    if (near) {
        m.tube([0, -0.22, 0], [0, -0.11, 0], 0.4, 0.4, wax)
        m.tube([0, 0.09, 0], [0, 0.19, 0], 0.4, 0.4, wax)
    }
    m.bone = 1
    cut(m, near ? 8 : 5, [-0.42, 0, 0, 0.31, rust], [-0.16, 0.54, 0.53, 0.074, wax],
        [0.16, 0.58, 0.48, 0, silk], [0.39, 0, 0, -0.09, rust])
    m.tube([0, -0.081, 0.46], [0, -0.091, 0.66], 0.134, 0.068, soot, 5)

    for (let i = 0; i < 2; i++) {
        const s = i * 2 - 1
        if (near) {
            m.bone = 1
            m.at(s * 0.265, 0.075, 0.406, 0.37 * s, 0.59)
            lens(m, s, soot)
            m.tube([s * 0.32, 0, 0.11], [s * 0.73, -0.07, -0.13], 0.19, 0, wax, 4)
            m.tube([s * 0.17, -0.19, 0.34], [s * 0.32, -0.45, 0.26], 0.121, 0, wax, 4)
        }
        m.bone = 2 + i
        cut(m, near ? 6 : 4, [-0.1, 0.109, 0.09, 0, plum], [0.61, 0.24, 0.14, 0.01, red],
            [1.06, 0, 0, -0.04, soot])
        if (near) m.tube([0, 0.64, 0.093], [0, 0.2, 0.07], 0.124, 0, wax, 5)
        m.bone = 4 + i * 3
        m.tube([0, 0.085, 0], [0, -1.06, 0], 0.197, 0.116, rust, near ? 6 : 4)
        m.bone++
        m.tube([0, 0.087, 0], [0, -1.19, 0], 0.149, 0.164, soot, near ? 6 : 4)
        if (near) {
            m.surface = fabric.brass
            m.tube([0, -0.55, 0], [0, -0.79, 0], 0.169, 0.179, gold)
            m.surface = fabric.plain
        }
        if (!i) {
            m.bone = 6
            m.box(0, -0.13, 0, 0.35, 0.36, 0.36, shell, 1.17)
            if (near) {
                m.tube([-0.22, 0, 0], [-0.18, 0.32, 0], 0.063, 0, gold, 4)
                m.tube([0.22, 0, 0], [0.18, 0.32, 0], 0.063, 0, gold, 4)
            }
        } else pinAndLine(m, near, 9)
        m.bone = 11 + 3 * i
        m.tube([0, 0.12, 0], [0, -1.08, 0], 0.26, 0.219, rust, near ? 6 : 4)
        m.bone++
        m.tube([0, 0.06, 0], [0, -1, 0], 0.148, 0.094, plum, 5)
        m.bone++
        m.box(0, 0, 0.21, 0.39, 0.27, 0.83, wax, 0.67, 0, -0.18)
        if (near) m.box(0, 0.03, -0.03, 0.36, 0.23, 0.49, red, 0.84)
    }
    // A span of silk between the paw and the pin.
    m.bone = 18
    m.tube([0, 0, 0], [0, -1, 0], 0.036, 0.036, gold, 4)
    return m
}

export function heave(r: Rig, a: Action, time: number) {
    const t = a.still ? 0 : time
    const pull = a.move === 'pull'
    const castPin = pull ? 0 : a.hit
    const tug = pull ? a.hit : 0
    const lift = Math.min(a.wind, 1 - a.hit)
    const spread = pull ? lift : 0
    const rise = lift - spread
    const bound = a.snag * (1 - a.hit)
    const clean = a.active ? 0 : clamp(2 * Math.sin(t * 1.6) - 0.73)
    const y = 1.28 + 0.064 * Math.sin(3.4 * t) + 0.18 * lift - 0.19 * tug - 0.24 * bound - 0.088 * a.recoil
    const z = -0.06 - 0.19 * lift + 0.22 * castPin + 0.19 * bound
    const lean = 0.07 * Math.sin(2.3 * t) + 0.18 * rise - 0.16 * castPin
    const nod = 0.29 * clean + 0.17 * bound - 0.24 * rise
    const turn = 0.31 * clean + a.turn
    hinge(r, 0, 0, y, z, lean, nod)
    r.trunk(1, 1, 1, 1, 0, -0.66 * lean, y + 0.72, z + 0.27, Math.cos(turn), Math.sin(turn), Math.cos(nod), Math.sin(nod))
    const tail = 1.22 + 0.15 * Math.cos(t * 2.3)
    r.segment(19, 0, 0, 0, 1, 0, y - 0.51, z - 0.57, tail, y, z - 0.8)
    hinge(r, 17, tail, y, z - 0.8, 0.46 + 0.49 * lift + 0.23 * Math.sin(t * 3), 0)
    let leftX = 0, leftY = 0, leftZ = 0
    for (let i = 0; i < 2; i++) {
        const s = i * 2 - 1
        const ear = 0.32 + 0.13 * Math.cos(3 * t + s) + 0.78 * spread + 0.49 * clean
        hinge(r, 2 + i, s * 0.226 - 0.66 * lean, y + 0.92, z + 0.14, -s * ear, -0.16 - 0.16 * rise)
        const j = 4 + 3 * i
        const wx = s * (0.95 + (i ? 0.23 : -1.06) * rise + 0.56 * spread - 1.22 * tug - 1.04 * bound - 0.53 * clean)
        const wy = 1.64 + 0.09 * s * Math.sin(t * 3) + (i ? 1.36 : -0.33) * rise
            + 0.89 * spread - 0.14 * bound + 0.19 * clean
        const wz = 0.47 + (1 - i) * 0.2 * rise + 0.36 * castPin + (0.42 + 0.18 * s) * (tug + bound)
        const pitch = -0.58 + rise * 0.32
        bend(r, j, 0.78, s * 0.36, y + 0.32, z, wx,
            wy + i * 0.31 * Math.cos(pitch), wz + i * 0.31 * Math.sin(pitch), s, -1, -0.74)
        if (i) {
            cast(r, a, wx, wy, wz, pitch, castPin)
            r.segment(18, 0, 0, 0, 1, leftX, leftY, leftZ, a.wrists[3]!, a.wrists[4]!, a.wrists[5]!)
        } else {
            r.ring(6, wx, wy, wz)
            a.wrists[0] = leftX = wx
            a.wrists[1] = leftY = wy
            a.wrists[2] = leftZ = wz
        }
        const k = 11 + 3 * i
        bend(r, k, 0.72, s * 0.29, y - 0.44, z - 0.06, s * 0.51, 0.17, -0.16, s, 0, 1)
        r.ring(k + 2, s * 0.51, 0, -0.16)
    }
}
