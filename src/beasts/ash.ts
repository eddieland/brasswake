import type { Land } from '../land.ts'
import { fabric } from '../materials.ts'
import { gold, linen, oak, timber } from '../mesh.ts'
import type { Mesh } from '../mesh.ts'
import { purl, seam } from './thread.ts'

// A line of brass stitches bridges the crack between the three sewing frames.
// Bake the whole run into the existing landscape sectors, including the lamps.
export function ashRoad(m: Mesh, land: Land, lamps: {x: number, y: number, z: number}[]) {
    const y = land.height(purl.x, purl.z)
    m.at(purl.x, y, purl.z)
    const edge = (i: number) => 1 + 0.23 * Math.sin(7.8 * i)
    m.surface = fabric.stone
    for (let i = -4; i < 31; i++) {
        const a = edge(i), b = edge(i + 1)
        m.quad([i, 0.016, a - 0.19], [i, 0.016, a + 0.22],
            [i + 1, 0.016, b + 0.22], [i + 1, 0.016, b - 0.19], 0x442635, 0x301526, 0x441626, 0x321426)
        m.quad([i, 0.022, a], [i, 0.022, a + 0.09],
            [i + 1, 0.022, b + 0.09], [i + 1, 0.022, b], 0xdf3a19, 0xf19b41, 0xa02f2f, 0xba3727)
        if (i % 4 !== 2) m.tube([i, -0.04, a - 0.5], [i + 0.42, 0.04, b + 0.5], 0.071, 0.052, 0xfcd683, 4)
    }
    for (const site of seam) {
        m.at(site.x, y, site.z)
        m.surface = fabric.stone
        for (let i = 2; i <= 6; i++) {
            m.box(0, -0.16, i, 1.9, 0.174, 0.97, i % 2 ? 0x887572 : 0x796966, 0.96)
            for (const s of [-1, 1]) m.box(s * 0.81, 0.016, i, 0.08, 0.012, 0.39, 0xf1b65c)
        }
        // Upstream the strips are flax, then cloth, then red silk on the largest spindles.
        for (const s of [-1, 1]) {
            const x = s * (site === purl ? 4.6 : 3.35)
            const color = site === purl ? 0xc03623 : site === seam[1] ? 0x1e8790 : 0xea913b
            const h = site === purl ? 3.7 : 2.7
            m.surface = fabric.plank
            m.box(x, -0.17, 0, 0.22, h + 0.34, 0.22, timber)
            m.box(x + 0.41 * s, h - 0.2, 0, 1.8, 0.13, 0.19, oak)
            m.surface = fabric.brass
            m.box(x, h, 0, 0.36, 0.54, 0.36, gold, 0)
            m.box(x - 0.25 * s, h - 0.74, 0, 0.36, 0.49, 0.36, 0xffdf85)
            m.box(x - 0.25 * s, h - 0.31, 0, 0.51, 0.26, 0.51, 0x492539, 0.46)
            lamps.push({x: site.x + x - 0.25 * s, y: y + h - 0.55, z: site.z})
            m.surface = fabric.linen
            const l = x + s * 0.25
            for (let j = 0; j < 4; j++) {
                const x1 = l + j * s * 0.23, x2 = x1 + s * 0.235
                const z = j % 2 ? 0.18 : 0.34
                const end = (j === 1 || j === 2 ? 0.75 : 1.06) + 0.13 * s
                m.quad([x1, h - 0.18, 0], [x2, h - 0.18, 0], [x2, end, 0.52 - z], [x1, end, z], color)
                m.tri([x1, end, z], [x2, end, 0.52 - z], [x1 + s * 0.09, end - 0.36, 0.31], linen)
            }
            land.fence(site.x + x, site.z, 0.55, 0.4)
        }
    }
    m.surface = fabric.plain
    m.at()
}
