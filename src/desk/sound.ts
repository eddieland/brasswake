import { rate } from '../sound/forge.ts'
import { Mixer } from '../sound/mix.ts'
import type { Note } from '../sound/mix.ts'
import { signal } from '../sound/voices.ts'

// Advance the real voice envelopes, queued attacks and ringing tails on the
// game clock. Discard samples instead of enqueueing minutes of device audio.
function offline() {
    const mixer = new Mixer()
    const block = new Float32Array(rate / 10)
    let samples = 0
    return {
        get now() { return samples / rate },
        clear() { mixer.clear() },
        send(events: Note[], lead: number) {
            for (const n of events) mixer.add(n, signal(n.id), lead)
        },
        advance(t: number) {
            const target = Math.round(t * rate)
            if (!mixer.peak) samples = target
            while (samples < target) {
                const n = Math.min(block.length, target - samples)
                mixer.render(n === block.length ? block : block.subarray(0, n))
                samples += n
            }
        },
        toJSON() {
            const voices = mixer.slots.filter(v => v.priority >= 0).map(({ pcm, ...voice }) => ({
                ...voice, length: pcm.length,
            }))
            return { samples, rate, voices }
        },
    }
}

export const track = offline()
