// The three silk workers share a cut for their enamel, the pins and their eyes.
import { fabric } from '../materials.ts'
import { Mesh, shade, TAU } from '../mesh.ts'
import type { Point } from '../mesh.ts'
import type { Rig } from '../motion.ts'

export const soot = 0x251a35, plum = 0x503553, shell = 0x267881, jade = 0x58cbbe
export const gold = 0xffc750, wax = 0xffefbc, silk = 0xff6832, red = 0xa32c36

// A cross section is its height, width and depth radii, forward offset and pigment.
// Joining the sections once avoids lids inside the many overlapping shell plates.
type Section = [number, number, number, number, number]
export function cut(m: Mesh, sides: number, ...profile: Section[]) {
    function corner([y, w, d, z]: Section, i: number): Point {
        const a = ((i + 0.5) * TAU) / sides
        return [w * Math.sin(a), y, z + d * Math.cos(a)]
    }
    let lo = profile[0]!
    for (const hi of profile.slice(1)) {
        for (let i = 0; i < sides; i++) {
            const a = corner(lo, i), b = corner(lo, i + 1)
            const c = corner(hi, i + 1), d = corner(hi, i)
            const light = 0.91 + 0.13 * Math.cos(((i + 1) * TAU) / sides)
            const down = shade(lo[4], light * 0.93)
            const up = shade(hi[4], light)
            if (lo[1] === 0) m.tri(a, c, d, down, up, up)
            else if (hi[1] === 0) m.tri(a, b, c, down, down, up)
            else m.quad(a, b, c, d, down, down, up, up)
        }
        lo = hi
    }
}

export function lens(m: Mesh, s: number, trim: number) {
    m.surface = fabric.brass
    m.tube([0, 0, 0], [0, 0, 0.22], 0.33, 0.28, trim)
    m.surface = fabric.metal
    m.tube([0, 0, 0.21], [0, 0, 0.32], 0.235, 0.188, 0x141127)
    m.surface = fabric.plain
    m.box(-s * 0.038, 0.01, 0.322, 0.125, 0.12, 0.025, 0xfffbd8)
    m.at()
}

// An open diamond at the blunt end of a tapered needle. A full size pin points
// along -Y and is held 0.54 above the thread. The very tip is 2.48 below it.
export function needle(m: Mesh, near: boolean, scale: number) {
    m.at(0, 0, 0, 0, scale)
    m.surface = fabric.brass
    for (const s of [-1, 1]) {
        const hi: Point = [0, 0.54, 0]
        const mid: Point = [s * 0.29, 0, 0]
        const lo: Point = [0, -0.54, 0]
        if (near) {
            m.tube(hi, mid, 0.117, 0.107, gold, 5)
            m.tube(mid, lo, 0.107, 0.135, gold, 5)
        } else {
            m.quad(hi, mid, [s * 0.46, 0, 0], [0, 0.75, 0], gold)
            m.quad(lo, mid, [s * 0.46, 0, 0], [0, -0.75, 0], gold)
        }
    }
    m.surface = fabric.metal
    m.tube([0, -0.52, 0], [0, -2.48, 0], 0.21, 0, 0xfff2d7, near ? 7 : 4)
    if (near) {
        m.surface = fabric.linen
        m.tube([0, -0.68, 0], [0, -0.48, 0], 0.2, 0.2, silk)
    }
    m.at()
    m.surface = fabric.plain
}

// A limb lies on the intersection of two equally long bones. Project an
// outward pole onto the circle to keep elbows apart even when wrists cross.
export function bend(
    r: Rig, j: number, length: number,
    x: number, y: number, z: number, tx: number, ty: number, tz: number,
    px: number, py: number, pz: number,
) {
    const dx = tx - x, dy = ty - y, dz = tz - z
    const d2 = dx * dx + dy * dy + dz * dz
    const along = (dx * px + dy * py + dz * pz) / (d2 || 1)
    const ux = px - along * dx, uy = py - along * dy, uz = pz - along * dz
    const h = Math.sqrt(Math.max(0, length * length - d2 / 4)) / (Math.hypot(ux, uy, uz) || 1)
    const ex = (x + tx) / 2 + h * ux, ey = (y + ty) / 2 + h * uy, ez = (z + tz) / 2 + h * uz
    r.segment(j, 0, 0, 0, 1, x, y, z, ex, ey, ez)
    r.segment(j + 1, 0, 0, 0, 1, ex, ey, ez, tx, ty, tz)
}

// Roll in the picture plane, then pitch the point toward the visitor.
export function hinge(r: Rig, j: number, x: number, y: number, z: number, roll: number, pitch: number) {
    const c = Math.cos(roll), s = Math.sin(roll)
    const cp = Math.cos(pitch), sp = Math.sin(pitch)
    const d = r.data, k = r.offset + j * 12
    d[k] = c
    d[k + 1] = -s * cp
    d[k + 2] = s * sp
    d[k + 3] = x
    d[k + 4] = s
    d[k + 5] = c * cp
    d[k + 6] = -c * sp
    d[k + 7] = y
    d[k + 8] = 0
    d[k + 9] = sp
    d[k + 10] = cp
    d[k + 11] = z
}
