import { fenLatch, pincer } from '../combat/quarry.ts'
import type { Game } from '../life.ts'
import type { Lights } from '../lights.ts'
import { still } from '../menus/roll.ts'
import { clamp, Mesh } from '../mesh.ts'
import type { Batch, renderer, View } from '../renderer.ts'
import type { World } from '../world.ts'
import { mushroom } from '../wild.ts'
import { caps, floor, foot, liftAngle, posts, shell } from './places.ts'
import { cartLamp, handLamp, firelight, house, ladder, hoist, provisions, pulley } from './timber.ts'

function put(b: Batch, x: number, y: number, z: number, tilt: number, size = 1, yaw = 0) {
    const i = b.size++ * 12
    const d = b.data
    d[i] = x
    d[i + 1] = y
    d[i + 2] = z
    d[i + 3] = yaw
    d[i + 4] = size
    d[i + 5] = tilt
    d[i + 6] = 1
}
export function westView(gpu: ReturnType<typeof renderer>, view: View, world: World, game: Game) {
    const { west, state } = game
    const { data, latch } = west
    const base = world.land.height(foot, 0)
    const cabin = gpu.landscape(house(base))
    const cap = new Mesh()
    mushroom(cap)
    const canopy = gpu.upload(cap, caps.length)
    const grove = caps.map(([x, z, size]) => ({ x, z, size, y: world.land.height(x, z) }))
    const lights = gpu.upload(firelight(base))
    const rope = gpu.upload(hoist(base))
    const trolley = gpu.upload(pulley(), 1)
    const bread = gpu.upload(provisions(base))
    const lantern = gpu.upload(handLamp(), 1)
    const lamps = gpu.upload(cartLamp(), posts.length + 1)
    const turns = posts.map((x) => ({ x, y: world.land.height(x, -3) + 0.93 }))
    const rungs = gpu.upload(ladder(), 1)
    const load = gpu.upload(ladder(true), 1)
    const body = gpu.upload(fenLatch(), 1)
    const claws = gpu.upload(pincer(), 2)
    function light(pools: Lights, t: number, day: number) {
        if (!data.open) return
        if (data.filled[0]) {
            pools.add(view, -1, 1.08, 3, 1.5 * (1 - day))
            for (const { x, y } of turns) pools.add(view, x, y, -3.52, 1.65 * (1 - day))
        }
        const flare = 1 + 1.5 * Math.exp(-2.15 * west.lit) + 0.04 * Math.sin(t * 11)
        pools.add(view, foot - 0.64, base + floor + 1.45, -1.08, (2.15 - day) * flare)
        pools.add(view, foot, base + 1.63, 0.19, 0.85 * flare)
        pools.add(view, foot - 4.45, base + floor + 0.65, -1.22, 1.8 + 0.14 * Math.sin(t * 13))
    }
    function draw(depth: boolean, player: Batch) {
        const t = state.time
        cabin()
        if (view.visible(-1, 1, 3, 1.2)) {
            put(lantern, -1, 0.795 + (state.people[0]?.left ?? 0), 3, 0)
            gpu.draw(lantern, 2)
            if (data.filled[0] && !depth) put(lamps, -1, 1.08, 3, 0, 1.15)
        }
        // A cap between the lens and the shoulder can fill the entire phone screen.
        // Like the gate towers, it still casts a shadow when it leaves the camera pass.
        const distance = Math.hypot(view.x - state.hero.x, view.z - state.hero.z) / view.cp
        for (const { x, y, z, size } of grove) {
            if (!view.visible(x, y + 1.6 * size, z, size * 2.3)) continue
            if (!depth && view.obstructs(x, z, 2.12 * size, distance)) continue
            put(canopy, x, y, z, 0, size, x * 4)
        }
        gpu.draw(canopy, 2)
        if (data.open && state.hero.x < -10) {
            gpu.draw(rope)
            if (data.filled[0] && !depth) {
                for (const { x, y } of turns) put(lamps, x, y, -3.52, 0)
            }
            if (data.filled[1] && state.hero.x < -35) gpu.draw(bread)
            if (west.work === 'ride' && west.progress < 0.88) {
                const { x, y, z } = state.hero
                put(trolley, x, y, z, 0)
                gpu.draw(trolley, 2)
            }
        }
        gpu.draw(lamps, 2)
        if (data.open || west.work === 'raise') {
            if (view.visible(foot, base + 2, 0, 6)) {
                if (!depth && data.open) gpu.draw(lights)
                const angle = liftAngle(data.open ? 1 : west.progress)
                put(rungs, foot - 0.57, base, 0, angle)
            }
        } else if (state.pack.shoulder) {
            load.data.set(player.data)
            load.size = 1
            gpu.draw(load, 1)
        } else if (data.ground) {
            const o = west.groundLoad
            put(rungs, o.x - 2, o.y + 0.17, o.z + 0.63, Math.PI / 2)
        }
        gpu.draw(rungs, 2)
        if (data.open || (data.cleared && !west.fight) || !view.visible(latch.x, latch.y, 0, 4)) return
        const size = 1.44
        const rise = Number(west.fight?.right.weapon === 'Crush')
        const swing = clamp(1 - west.enemyHit * 3)
        const recoil = clamp(1 - west.hit * 3.5)
        const drop = data.cleared ? clamp(west.hit * 2.6) : 0
        const x = latch.x + 0.38 * swing - 0.19 * recoil
        const y = latch.y + 0.038 * Math.sin(4 * t) - drop * 0.6
        put(body, x, y, 0, rise * 0.1 - swing * 0.17 + drop * 0.58, size, Math.PI)
        for (let s = -1; s <= 1; s += 2) {
            const lift = s < 0 ? rise : 0
            put(claws, x + 0.36 + swing * 0.32, y + 0.72 + lift * 0.52, s * 0.88,
                0.05 * Math.sin(t * 4 + s) - 0.84 * lift + 0.43 * swing, size * (s < 0 ? 1.1 : 0.86), Math.PI + 0.25 * s)
        }
        gpu.draw(body, 2)
        gpu.draw(claws, 2)
    }
    function camera() {
        const { hero } = state
        const portrait = view.width < 600
        if ((west.way === 'fork' || west.way === 'lodge') && hero.x > -24) {
            const through = clamp((-hero.x - 10) / 5)
            view.orbit(hero.x, hero.y + 1.12, hero.z, -1.94 + through * 0.34, 0.5 - through * 0.27, 6.3 + through * 1.6)
        } else if (west.way === 'fork' && !portrait) {
            const u = clamp((-hero.x - 24) / 2.7)
            view.orbit(hero.x - 2.7 * u, hero.y + 1.12 - 0.66 * u, hero.z,
                -1.6 + 0.56 * u, 0.23 - 0.123 * u, 7.9 + 0.8 * u)
        } else if (west.atFork() && !west.fight && !west.way) {
            if (portrait) view.f = view.width * 1.17
            view.orbit(hero.x - 2.7, hero.y + (portrait ? -0.69 : 0.46), 0, state.yaw, state.pitch - (portrait ? 0 : 0.113), 8.7)
        } else if (west.way === 'trail' || west.way === 'echo') {
            // Swing round the gatepost until both shoulders are beyond the wall.
            const u = clamp((-hero.x - 27) / 7)
            const bend = west.way === 'trail' ? 0.16 : -0.25
            const approach = clamp((-hero.x - 40) / 4)
            const road = clamp((4 - Math.abs(hero.z)) / 4) * clamp((-hero.x - 38) / 3)
            const yaw = -1.57 + bend * u + (0.286 - bend) * road
            // On the straight we can see the hands in profile and the latch across
            // the road. Ease back behind the shoulder before the turn to the lodge.
            const pass = state.pack.shoulder && !still.matches ? clamp((7 - Math.abs(hero.x - shell)) / 5.8) : 0
            const side = pass * pass * (3 - 2 * pass)
            const angle = west.way === 'trail' ? -3.45 : -0.08
            const range = 6.6 + u * 2.5
            // Fit both tips on a phone. The wider orbit also has to clear the ore bank.
            const across = Math.max(4.75, 5.3 * view.f / view.width)
            const lower = 0.14 * clamp((6.8 - across) / 2.05)
            view.orbit(hero.x, hero.y + 1.38 + approach * 0.53, hero.z, yaw + (angle - yaw) * side,
                0.22 - approach * 0.11 - lower * side, range + (across - range) * side)
        } else if (west.fight) {
            view.orbit((hero.x + latch.x) * 0.5, hero.y + 0.7, 0, -0.48, 0.21, view.width < 600 ? 12.6 : 8.4)
        } else if (west.work === 'raise' || (data.open && west.lit < 4 && west.near(foot, 0) && !west.work)) {
            const rise = data.open ? 1 : west.progress
            view.orbit(foot - 1.42, base + 1.05 + rise * 1.53, 0, -0.73 - rise * 0.32, 0.18, view.width < 600 ? 13.5 : 10.7)
        }
    }
    return { draw, camera, light }
}
