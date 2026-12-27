import { beatSec as tickSec } from '../clock.ts'
import { readyRolls } from '../combat/bout.ts'
import type { Order, Style } from '../combat/bout.ts'
import { trophyStart } from '../west/cargo.ts'
import type { Game } from '../life.ts'
import { clamp } from '../mesh.ts'
import { impact } from '../motion.ts'
import { fightBeat } from '../sound/bout.ts'
import { note } from '../sound/mix.ts'
import { thing } from '../world.ts'
import type { Thing, World } from '../world.ts'
import { fallLesson, guidance, orderAvailable } from './guidance.ts'
import { Action } from './pose.ts'
import { bird, contest, encounters, gate, kits, shrine } from './road.ts'
import type { Contest, Kit, Move, Site } from './road.ts'

const start = (s: Site) => s.z + (s === gate ? 5 : 4)
export const names: Record<Move, string> = {
    sweep: 'Long sweep',
    scoop: 'Low scoop',
    pound: 'Two fists',
    fan: 'Salt wind',
    bill: 'Needle bill',
    hook: 'Hook step',
    knell: 'Knell',
    vow: 'Vow',
    toll: 'Bread toll',
}
export function gateAdvice(move: Move) {
    return move === 'pound' ? 'Back on the last tick. Two fists hit close.' : 'A bare arm hits hard. Eat in the gap.'
}

function company(world: World, play: Game, elapsed: number, aid: number) {
    const { state } = play
    const progress = clamp(elapsed * 0.57)
    for (let i = 0; i < 5; i++) {
        const p = state.people[31 + i]
        if (!p) {
            continue
        }
        const o = p.target
        const side = i % 2 ? 1 : -1
        const helper = i < 2
        const watch = i === 4
        const run = !helper && !watch
        o.x = watch ? 3.75 : side * (helper ? 4.2 - progress * 0.2 : 2.65 - progress)
        o.z = watch ? -19 : helper ? -22.5 - progress * 1.6 : -23 + progress * 7
        o.y = watch ? 8 : world.land.height(o.x, o.z)
        p.angle = run ? 0 : Math.PI + side * 0.38
        p.moving = progress > 0 && progress < 1 && !watch
        p.step = p.moving ? 0.68 * Math.sin(elapsed * 11) : 0
        p.left = aid < tickSec && helper ? -1.53 : -p.step
        p.right = run ? -1.96 : aid < tickSec && helper ? -1.32 : p.step
        p.load = 0
        p.tool = helper ? 6 : 0
        p.activity = watch ? 'On watch' : helper ? 'Covering the gate' : 'Running for cover'
    }
}

type Sound = (game: Contest, result?: ReturnType<Contest['step']>, ate?: boolean) => void

export function roadNotes(g: Contest, result?: ReturnType<Contest['step']>, ate?: boolean) {
    const notes = fightBeat(g.match, result, 'wait', ate)
    if (g.site === gate || !g.left.hp || !g.right.hp) return notes
    const order = guidance(g)?.order
    const beats = g.right.due - g.tick
    if (order === 'eat' && !notes.some((n) => n.id === 'bread')) {
        notes.push(note('bread', 'ready', 0.237))
    }
    return notes
        .filter((n) => {
            if (n.id === 'ready') return order === 'answer'
            if (n.id === 'bread') return order === 'eat'
            if (n.id === 'charge') return order === 'flare'
            return true
        })
        .map((n) => {
            if (n.id === 'bread' && g.move === 'toll') return { ...n, caption: 'Eat · pay one roll' }
            if (n.id === 'rise' || n.id === 'hoof') {
                return { ...n, caption: `${names[g.move]} · ${beats === 1 ? 'next tick' : '2 ticks'}` }
            }
            return n
        })
}

export function roadside(world: World, play: Game, query: URLSearchParams, sound?: Sound) {
    const { state } = play
    const { hero } = state
    const { land } = world
    const actors = encounters.map((site) => {
        const o = thing(
            site.x,
            land.height(site.x, site.z),
            site.z,
            site.radius,
            site.height,
            site.name,
            'Inspect',
            site.note,
        )
        world.objects.push(o)
        land.fence(site.x, site.z, 1, 1)
        return new Action(site, o)
    })
    const oak = thing(3.25, land.height(3.25, -28.4), -28.4, 1, 5.2, 'Salt oak', 'Look at', 'Fresh claw marks.')
    let oakOpacity = 1
    world.trees.push(oak)
    world.objects.push(oak)
    const wagon = thing(
        -3.35,
        land.height(-3.35, -25),
        -25,
        0.83,
        1.14,
        'Salt cart',
        'Look at',
        'Draw the two fists here.',
    )
    world.objects.push(wagon)
    land.fence(wagon.x, wagon.z, 0.5, 0.5)
    land.fence(oak.x, oak.z, 0.5, 0.5)
    for (const site of [bird, shrine]) {
        for (const sign of [-1, 1]) {
            land.fence(site.x + 3.5 * sign, site.z + 2, 0.65, 2)
            world.lamps.push({
                x: site.x + sign * (site === bird ? 3.22 : 3.84),
                y: land.height(site.x, site.z) + 2.35,
                z: site.z + (site === bird ? 4.99 : 1.31),
            })
        }
    }
    const spawn = actors.find((a) => a.site.id === query.get('boss'))
    let focus: Action | undefined
    let camera: Pick<Game['state'], 'yaw' | 'pitch' | 'distance'> | undefined
    let approach: Action | undefined
    let dismissed: Action | undefined
    let roadEnd = false
    let committed = false
    let fight: Contest | undefined
    let order: Order = 'wait'
    let style: Style = 'Blade'
    let kit: Kit = spawn ? kits[1] : kits[0]
    let seed = 1539
    let fraction = 0
    let aidAt = -100,
        burstAt = -100,
        lastAt = -100,
        slashAt = -100,
        turnAt = -100
    let ended = -100
    let lesson = '',
        message = '',
        result = '',
        spent = ''
    let last: Move = 'sweep'
    let paid = 0
    let backZ = 0,
        enemyZ = 0
    let seen: Action | undefined
    // The town writes fresh waypoints every frame. Latch a spectator's place
    // on arrival so the underlying route cannot carry them through a warning.
    const side = new Float32Array(state.people.length)
    const along = new Float32Array(state.people.length)
    let audience: Action | undefined
    let watching = ''
    function clearLane(a: Action) {
        const { x, z } = a.site
        if (audience !== a) {
            audience = a
            watching = 'Watching ' + a.site.name
            side.fill(0)
        }
        const elapsed = fight ? (fight.tick + fraction) * tickSec : 0
        const startled = fight ? clamp(1 - Math.abs(fight.right.due - fight.tick - fraction - 1.46) * 2.3) : 0
        for (let i = 36; i < state.count; i++) {
            const person = state.people[i]
            if (!person) continue
            const p = person.target
            const dx = p.x - x,
                dz = p.z - z
            if (!side[i]) {
                // A pair of porters and their companions also keep watch on quiet roads.
                const local = i < 42
                if (!local && (dz < -4 || dz > 9 || Math.abs(dx) > 7)) continue
                const sign = (local ? i % 2 : dx > 0) ? 1 : -1
                side[i] = sign * (local ? 4.28 + (i % 3) * 0.43 : Math.max(4.6 + (i % 5) * 0.44, Math.abs(dx)))
                along[i] = local ? -3.4 + Math.floor((i - 36) / 2) * 2.1 : dz
            }
            const offset = side[i] ?? 0
            const sign = Math.sign(offset)
            const retreat = i % 4 < 2 ? clamp((elapsed - 1.71 - (i % 3) * 0.11) / 1.75) : 0
            const flinch = Math.max(startled, clamp(1 - (state.time - lastAt) * 3)) * (1 - retreat)
            p.x = x + offset + sign * (retreat * 4 + flinch * 0.3)
            p.z = z + (along[i] ?? 0) + retreat * 4.5
            p.y = land.height(p.x, p.z)
            person.moving = retreat > 0 && retreat < 1
            person.angle = person.moving ? sign * 0.73 : Math.atan2(x - p.x, a.body.z - p.z)
            person.step = person.moving ? 0.71 * Math.sin(13 * elapsed + i) : 0
            person.left = -person.step - 1.83 * flinch
            person.right = person.step - (person.moving ? 1.49 : 2.05 * flinch)
            person.tool = 0
            person.activity = person.moving ? 'Running for cover' : flinch ? 'Flinching' : watching
        }
    }
    function aim(a: Action) {
        camera ??= { yaw: state.yaw, pitch: state.pitch, distance: state.distance }
        state.yaw = a.site === gate ? -0.1 : -0.21
        state.pitch = a.site === gate ? 0.19 : 0.1
        state.distance = a.site === gate ? 7.1 : 7.5
        state.angle = Math.PI
        state.flight = false
        focus = a
    }
    function releaseFocus() {
        focus = undefined
        if (camera) {
            Object.assign(state, camera)
            camera = undefined
        }
    }
    if (spawn) {
        hero.x = spawn.site.x
        hero.z = start(spawn.site)
        aim(spawn)
    }
    function walk(x: number, z: number, target?: Thing) {
        if (fight || play.west.fight || play.west.data.roof || play.west.work) {
            return
        }
        approach = undefined
        roadEnd = committed = false
        releaseFocus()
        result = lesson = ''
        play.walk(x, z, target)
    }
    function inspect(a: Action, commit: boolean) {
        if (fight || play.west.fight || play.west.data.roof || play.west.work) return
        const { site } = a
        walk(site.x, start(site))
        approach = a
        dismissed = undefined
        committed = commit
    }
    function use(o: Thing) {
        if (fight || play.west.fight || play.west.data.roof || play.west.work) {
            return
        }
        const a = actors.find((p) => p.body === o)
        if (a) {
            inspect(a, false)
        } else {
            releaseFocus()
            result = lesson = ''
            approach = undefined
            roadEnd = false
            play.use(o)
        }
    }
    function begin(a: Action, again = false) {
        const { site } = a
        if (!again) {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        }
        if (style === 'Bow' && state.pack.shoulder) style = 'Blade'
        fight = contest(site, kit, style, seed)
        aim(a)
        a.active = true
        state.dance = -1
        state.end = 0
        order = 'wait'
        fraction = 0
        paid = 0
        result = lesson = message = ''
        aidAt = burstAt = lastAt = turnAt = slashAt = ended = -100
        backZ = hero.z
        enemyZ = a.body.z
        sound?.(fight)
    }
    function finish(g: Contest, hit: number, why: string) {
        const { site, left, right } = g
        ended = state.time
        const { Blade, Bow, Spark } = left.used
        spent = `Bread ${readyRolls - left.food} · Shafts ${Bow} · Chips ${Spark} · Wear ${Blade + Bow + Spark}`
        if (left.hp && !right.hp) {
            const slot = trophyStart + encounters.indexOf(site)
            const space = state.pack.add(slot)
            result = `Won · ${site.prize}`
            lesson = space ? 'The trophy is in your satchel.' : 'No free place for the trophy.'
            state.sound('horn')
        } else {
            result = `${(right.hp ? 'Fell to ' : 'Both fell · ') + names[last]} · ${hit}`
            state.pack.fall()
            lesson = why
        }
    }
    function leave() {
        if (focus) {
            const a = focus
            a.active = false
            a.transfer = a.snag = 0
            a.hit = a.wind = a.recoil = a.switchHands = 0
            a.fellAt = undefined
            a.body.z = a.site.z
            a.body.y = land.height(a.body.x, a.body.z)
            hero.z = start(a.site)
            hero.y = land.height(hero.x, hero.z)
            a.stride = 0
            for (const mark of state.hits.marks) {
                if (mark.target === hero || mark.target === a.chest) {
                    mark.target = undefined
                }
            }
        }
        state.tool = 0
        state.step = 0
        fight = undefined
        order = 'wait'
        fraction = 0
        aidAt = burstAt = lastAt = turnAt = slashAt = ended = -100
    }
    function resolve(g: Contest, a: Action, t: number) {
        backZ = hero.z
        enemyZ = a.body.z
        const ate = g.left.food
        const why = g.site !== gate && g.right.due === g.tick + 1 ? fallLesson(g, order, paid) : undefined
        const r = g.step(order)
        order = 'wait'
        if (r.b.contact || r.payment || r.kept) {
            last = r.incoming
            lastAt = t
            if (r.b.damage) {
                state.hits.add(hero, r.b.damage, t)
            }
        }
        if (r.a.attempt || r.a.first) {
            slashAt = t
            state.hits.add(a.chest, r.a.damage, t)
        }
        message =
            r.a.ringing && !r.a.first ? 'Empty bell' : r.a.flare ? 'Flare!' : ate === g.left.food ? '' : 'Ate a roll'
        if (r.b.contact && !r.b.damage && r.b.contact !== 'Short') {
            message = r.b.contact
        }
        if (r.b.contact === 'Short') {
            message = r.salted ? `Under the wings · salt stings for ${r.b.damage}` : 'Clear!'
        }
        if (r.kept) message = 'Vow kept'
        if (r.payment) {
            paid++
            message = 'Toll paid'
        }
        if (r.aid) {
            state.hits.add(a.chest, r.aid, t)
            if (r.intervention) {
                burstAt = t
                message = r.incoming === 'bill' ? 'Snared in the rack! +3 ticks' : 'Beam down! +3 ticks'
            } else if (r.burst) {
                burstAt = t
                message = 'Salt in his eyes! +3 ticks'
            } else {
                aidAt = t
                message = 'Gate archers! +2 ticks'
            }
        }
        if (r.turn) {
            turnAt = t
        }
        sound?.(g, r, ate > g.left.food)
        if (r.burst || r.turn || r.aid) state.sound(r.burst || r.intervention ? 'split' : r.turn ? 'ring' : 'rail')
        if (!g.left.hp || !g.right.hp) {
            const pinned = last === 'pound' && g.left.tile === 0
            finish(
                g,
                r.b.damage,
                why ?? (pinned
                    ? 'At the wall. Close earlier to make room.'
                    : r.bell
                      ? 'Answer only if you can take the hit.'
                      : gateAdvice(last)),
            )
        }
    }
    function engage(g: Contest, a: Action, t: number, dt: number) {
        if (ended < 0) {
            fraction += dt / tickSec
            if (fraction >= 1) {
                fraction--
                resolve(g, a, t)
            }
        } else {
            if (t - ended >= 2.5) {
                leave()
                return
            }
            if (g.site !== gate) fraction = clamp(fraction + dt / tickSec)
        }
        const u = clamp(fraction * 2.6)
        const { site, left, right } = g
        const prev = hero.z
        hero.z = backZ + (start(site) + 2 - left.tile - backZ) * u
        hero.y = land.height(hero.x, hero.z)
        state.step = Math.sin(u * Math.PI) * Math.sign(hero.z - prev) * 0.57
        state.angle = Math.PI
        state.tool = left.weapon === 'Blade' ? 4 : left.weapon === 'Bow' ? 6 : 5
        a.body.z = enemyZ + (site.z + 5 - right.tile - enemyZ) * u
        a.body.y = land.height(a.body.x, a.body.z)
        a.stride = (right.tile % 2 ? 1 : -1) * clamp(Math.abs(enemyZ - a.body.z) * 3) * Math.sin(u * Math.PI)
        a.chest.y = a.body.y + site.height * 0.33
        a.chest.z = a.body.z + 0.5
        const since = t - lastAt
        a.hit = clamp(1 - (since - 0.11) * 3.4)
        a.move = since < 0.45 ? last : g.move
        const remain = right.due - g.tick - fraction
        a.wind = ended < 0 ? clamp((2 - remain) * 2.45) * clamp(remain * 4.7) : 0
        if (ended < 0 && remain < 0.22) {
            a.hit = clamp(1 - remain / 0.22)
        }
        a.switchHands = clamp((t - turnAt) * 3) * (1 - a.hit) * clamp((1.55 - t + turnAt) * 2.5)
        a.transfer = g.changed ? clamp((t - turnAt - 0.42) * 2.2) : 0
        a.fellAt = right.hp ? undefined : ended
        a.recoil = clamp(1 - (t - slashAt) * 4)
        if (!g.intact) {
            // The rack or beam lands just after the stroke that released it.
            const age = t - burstAt
            a.snag = clamp(age * 2.1) * clamp((1.62 - age) * 1.6)
        }
    }
    function update(t: number, dt: number) {
        play.update(t, dt)
        if (roadEnd && !state.walking) {
            play.tell('End of the north road · Map for Bellwick')
            roadEnd = false
        }
        if (approach && !state.walking) {
            const a = approach
            approach = undefined
            aim(a)
            if (committed) {
                begin(a)
            }
        }
        if (fight && focus) {
            engage(fight, focus, t, dt)
        }
        oakOpacity = clamp(oakOpacity + (fight?.site === gate ? -dt : dt) / 0.45)
        seen = focus
        let nearest = 7
        for (const a of actors) {
            const dx = hero.x - a.body.x,
                dz = hero.z - a.body.z
            const gap = Math.hypot(dx, dz)
            if (a === dismissed && gap >= 7) {
                dismissed = undefined
            }
            if (!focus && !approach && !dismissed && gap < nearest) {
                seen = a
                nearest = gap
            }
            const weight = clamp((9 - gap) / 3)
            a.glance += (weight - a.glance) * clamp(dt * 4)
            a.turn = clamp(Math.atan2(dx, dz), -0.61, 0.61) * a.glance
            if (a.site === gate && gap < 17) {
                company(world, play, a.active && fight ? (fight.tick + fraction) * tickSec : 0, t - aidAt)
            }
        }
        const nearby =
            dismissed && Math.hypot(hero.x - dismissed.body.x, hero.z - dismissed.body.z) < 7 ? dismissed : undefined
        const stage =
            seen ??
            nearby ??
            (approach && Math.hypot(hero.x - approach.body.x, hero.z - approach.body.z) < 18 ? approach : undefined)
        if (stage) clearLane(stage)
        else audience = undefined
    }
    function command(next: Order) {
        if (next === 'Bow' && state.pack.shoulder) {
            if (!fight) style = 'Spark'
            return
        }
        if (fight) {
            if (ended >= 0 || (fight.site !== gate && !orderAvailable(fight, next))) return
            order = order === next ? 'wait' : next
        } else if (next === 'Blade' || next === 'Bow' || next === 'Spark') {
            style = next
        }
    }
    function dismiss() {
        if (!fight) {
            dismissed = seen
            seen = undefined
            releaseFocus()
            result = lesson = ''
        }
    }
    return {
        ...play,
        walk,
        use,
        update,
        actors,
        oak,
        get oakOpacity() {
            return oakOpacity
        },
        wagon,
        command,
        dismiss,
        leaveFight() {
            if (!fight) return
            leave()
            dismiss()
        },
        get audience() {
            return audience
        },
        get destination() {
            return approach?.site
        },
        get nextSite() {
            return seen ? actors[actors.indexOf(seen) + 1]?.site : undefined
        },
        walkOn() {
            if (!seen || fight) return
            const next = actors[actors.indexOf(seen) + 1]
            if (next) {
                inspect(next, false)
            } else {
                dismissed = seen
                walk(shrine.x - 5, shrine.z - 1)
                roadEnd = true
            }
        },
        challenge() {
            if (seen && !fight) {
                inspect(seen, true)
            }
        },
        retry() {
            if (focus && fight && ended >= 0) {
                leave()
                begin(focus, true)
            }
        },
        changeKit() {
            if (!fight) kit = kits[kits.indexOf(kit) + 1] ?? kits[0]
        },
        get phase() {
            if (!fight) {
                return 0
            }
            const age = state.time - slashAt
            if (age < 0.32) {
                return impact + age * 1.6
            }
            return fight.left.due <= fight.tick + 1 || order === 'answer' ? fraction * impact : 0
        },
        get down() {
            return fight && !fight.left.hp ? clamp((state.time - ended) * 1.6) : 0
        },
        get burst() {
            return state.time - burstAt
        },
        propFall(site: Site) {
            if (fight?.site !== site || (site === gate ? fight.cart : fight.intact)) return 0
            return clamp((state.time - burstAt) * (site === gate ? 2 : 1.76))
        },
        ground(z: number) {
            return land.height(hero.x, z)
        },
        get aid() {
            return state.time - aidAt
        },
        get turn() {
            return state.time - turnAt
        },
        get slash() {
            return state.time - slashAt
        },
        get focus() {
            return focus
        },
        get seen() {
            return seen
        },
        get fight() {
            return fight
        },
        get fraction() {
            return fraction
        },
        get kit() {
            return kit
        },
        get order() {
            return order
        },
        get style() {
            return state.pack.shoulder && style === 'Bow' ? 'Blade' : style
        },
        get result() {
            return result
        },
        get spent() {
            return spent
        },
        get lesson() {
            return lesson
        },
        get message() {
            return message
        },
    }
}
export type Road = ReturnType<typeof roadside>
