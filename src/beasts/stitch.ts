import { purl } from './thread.ts'
import type { Road } from './field.ts'
import type { Contest } from './road.ts'
import type { View } from '../renderer.ts'

// Chalk sits just beside the near edge of the stones so a boot can't cover its mark.
// Crosses are the needle's reach. The loop and the cut ends are both safe on Pull.
export function stitch(c: CanvasRenderingContext2D, v: View, road: Road, g: Contest) {
    const a = road.focus
    if (!a || !g.thread || road.result) return
    const { x, y, z } = a.body
    const mark = g.thread.mark
    const pulling = g.move === 'pull'
    const after = g.projectedTile(road.order)
    const dark = '#2e1624'
    const gold = '#ffdc78'
    const silk = '#ff7653'
    const loop = '#68ffe7'
    c.save()
    c.lineCap = c.lineJoin = 'round'
    if (mark !== undefined && pulling) {
        // The slack runs from the two real needle eyes through the old footprint.
        v.project(x, y + 0.09, z + 6 - mark)
        const mx = v.sx, my = v.sy
        const slack = a.still ? 0 : Math.min(40, 18 * (g.right.due - g.tick - road.fraction))
        c.beginPath()
        for (let i = 0; i <= 3; i += 3) {
            v.project(x + a.wrists[i]!, y + a.wrists[i + 1]!, z + a.wrists[i + 2]!)
            c.moveTo(v.sx, v.sy)
            c.quadraticCurveTo((v.sx + mx) / 2, (v.sy + my) / 2 + slack, mx, my)
        }
        c.strokeStyle = dark
        c.lineWidth = 3.6
        c.stroke()
        c.strokeStyle = gold
        c.lineWidth = 1.8
        c.stroke()
    }
    for (let tile = 0; tile < g.right.tile; tile++) {
        v.project(x + 0.89, y + 0.08, z + 6 - tile)
        const d = mark === undefined ? Infinity : Math.abs(tile - mark)
        const danger = !pulling && d < (g.move === 'fork' ? 2 : 1)
        const safe = pulling && d === 0
        const cut = pulling && g.site === purl && d >= 3
        const r = Math.max(6, Math.min(10, 0.16 * v.f / v.depth))
        c.save()
        c.translate(v.sx, v.sy)
        c.beginPath()
        if (safe || danger) {
            c.arc(0, 0, r, 0, Math.PI * 2)
            c.fillStyle = dark
            c.fill()
            if (danger) {
                c.moveTo(-r * 0.46, r * 0.46)
                c.lineTo(r * 0.46, -r * 0.46)
                c.moveTo(-r * 0.46, -r * 0.46)
                c.lineTo(r * 0.46, r * 0.46)
            }
        } else if (cut) {
            c.moveTo(-r, -r * 0.8)
            c.lineTo(0, -1)
            c.lineTo(r, -r * 0.8)
            c.moveTo(-r, r * 0.8)
            c.lineTo(0, 2)
            c.lineTo(r, r * 0.8)
        } else {
            c.arc(0, 0, 2.2, 0, 2 * Math.PI)
        }
        c.strokeStyle = dark
        c.lineWidth = 5
        c.stroke()
        c.strokeStyle = danger ? silk : safe ? loop : cut ? gold : '#ffeece'
        c.lineWidth = 2.4
        c.stroke()
        if (tile === after) {
            c.beginPath()
            c.moveTo(r + 3, -6)
            c.lineTo(r + 3, 6)
            c.lineTo(r + 12, 0)
            c.closePath()
            c.lineWidth = 2
            c.strokeStyle = dark
            c.stroke()
            c.fillStyle = '#fff4ce'
            c.fill()
        }
        c.restore()
    }
    c.restore()
}
