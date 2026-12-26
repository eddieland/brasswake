import { clamp } from '../mesh.ts'
import type { View } from '../renderer.ts'
import type { Road } from './field.ts'

// The gate is a cutaway while looking up the lane. Never tilt up to clear its roof.
// Fit the full range of motion, not just today's wrists, so a tell cannot pump the zoom.
export function gateCamera(view: View, road: Road) {
    const ape = road.focus?.body
    if (!ape) return
    const s = road.state
    const hero = s.hero
    const yaw = clamp(s.yaw, -0.16, 0.16)
    const pitch = clamp(s.pitch, 0.12, 0.24)
    const distance = 14
    const mid = (hero.z + ape.z) / 2
    const height = (hero.y + ape.y) / 2 + 2.56
    view.orbit(ape.x, height, mid, yaw, pitch, distance)

    // Reserve the score, lookout and two lines of orders. Use the nearer depth
    // of each extent, including the heel pivot during a fall.
    const half = view.height / 2
    const above = half - (view.height < 580 ? 62 : 118)
    const below = half - (view.height < 580 ? (road.fight ? 94 : 45) : road.fight ? 165 : 246)
    const width = view.width / 2 - 14
    const front = (hero.z - mid) * view.co
    const rise = ape.y + 7.12 - height
    // A fallen visitor follows the downhill paving all the way to the crown.
    const slope = road.down ? Math.max(0, hero.y - road.ground(hero.z + 1.85)) : 0
    const drop = height - hero.y + 0.18 + road.down * slope
    const top = front - 2.25 * view.co - 1.8 * Math.abs(view.si)
    const bottom = front + 0.65 + 1.67 * road.down
    const reach = front - 1.62 - 4.15 * Math.abs(view.si)
    const vertical = (above * (distance + top * view.cp - rise * view.sp)) / (rise * view.cp + top * view.sp)
    const ground = (below * (distance - bottom * view.cp + drop * view.sp)) / (drop * view.cp + bottom * view.sp)
    const across = (width * (distance + reach * view.cp - 2.3 * view.sp)) / (4.15 + Math.abs(view.si) * front)
    const fit = Math.min(vertical, ground, across)
    view.f = Math.max(0.24 * view.height, fit) * clamp(7.1 / s.distance, 0.78, 1)
}
