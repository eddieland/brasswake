import { bagSize } from './bag/carry.ts'
import { beatSec } from './clock.ts'
import { river } from './land.ts'
import type { Game } from './life.ts'
import { note } from './sound/mix.ts'
import { Output } from './sound/output.ts'
import type { Place } from './sound/place.ts'
import type { Ground } from './sound/steps.ts'
import { step } from './sound/voices.ts'

type State = Game['state']
function surface(state: State): Ground {
    const { x, z } = state.hero
    const bank = Math.abs(z - river(x))
    if (bank < 4) {
        return Math.abs(x) <= 2 ? 'planks' : 'shallows'
    }
    if (state.area === 0 && Math.abs(x) + Math.abs(z) < 12) {
        return 'paving'
    }
    if (state.area === 4 || state.area === 1) {
        return 'gravel'
    }
    return Math.min(Math.abs(x), Math.abs(z)) <= 2 || state.area === 2 ? 'earth' : 'grass'
}
function location(state: State, hour: number): Place {
    const { x, z } = state.hero
    if (Math.abs(z - river(x)) < 7 || state.area === 3) {
        return 'river'
    }
    if (Math.hypot(x + 4, z - 7) < 2.5) {
        return 'yard'
    }
    if (x < -12 || state.area !== 0) {
        return 'road'
    }
    return hour >= 17 && hour < 20 ? 'dusk' : hour >= 20 || hour < 6 ? 'night' : 'noon'
}
export function music(state: State) {
    const out = new Output()
    let last = -1
    function sound(name: string) {
        if (name === 'step') {
            let count = 0
            for (const n of state.bag) {
                count += n
            }
            out.send([note(step(surface(state), count >= bagSize), 'ground', 0, 0.82, state.lastStep % 2 ? 1 : 0.92)])
        } else if (name === 'rail' || name === 'split' || name === 'ring') {
            out.send([note(name === 'ring' ? 'small' : name)])
        } else if (name === 'axe') {
            out.send([note(state.tool === 1 ? 'wood' : 'stone')])
        } else {
            out.send([note(name === 'horn' ? 'horn' : 'water')])
        }
    }
    function update(fighting = false) {
        const tick = Math.floor(state.time / beatSec)
        if (!out.awake || tick === last) {
            return
        }
        last = tick
        const hour = (12 + Math.floor((state.time + state.shift) / 7.5)) % 24
        const place = location(state, hour)
        let traffic = false
        let nearest = 6
        let tool = 0
        for (let i = 0; i < state.count; i++) {
            const person = state.people[i]
            if (person) {
                const dx = person.target.x - state.hero.x
                const dz = person.target.z - state.hero.z
                const d = dx * dx + dz * dz
                if (person.moving && d < 81) {
                    traffic = true
                }
                if (person.tool && d < nearest) {
                    nearest = d
                    tool = person.tool
                }
            }
        }
        out.environment(place, state.time, fighting, hour, traffic)
        if (!fighting && tool && tick % 4 === 0) {
            const id = tool === 1 ? 'wood' : tool === 3 ? 'water' : tool === 4 ? 'parry' : 'stone'
            out.send([note(id, 'crowd', 0, 1 / (1 + nearest * 0.2))])
        }
    }
    function toggle() {
        if (out.awake) {
            out.toggle()
        } else {
            out.wake()
        }
    }
    return { out, unlock: out.wake, toggle, sound, update, enabled: () => out.awake && !out.muted }
}
