// Four readers share the very same offer, weapon and rolls. Only words on
// the screen are available to them, including the list of enabled buttons.
import assert from 'node:assert/strict'
import { browser } from './browser.mjs'

export function read(view, player) {
    const keys = view.split('Press · ').at(-1).split(' | ')
    const score = view.match(/You (\d+) \/ (\d+)/)
    const signal = view.match(/(Pin|Fork|Pull|Watching your boots|Wrists bound|Belly open) · (\d+) ticks? (.+?) Blade Bow Spark/)
    const next = view.match(/Gap (\d+) → (\d+)(?: · Mark (\d+))?/)
    assert.ok(score && signal && next, view)
    const final = +signal[2] === 1 && ['Pin', 'Fork', 'Pull'].includes(signal[1])
    const flare = keys.includes('Flare')
    if (player === 'expert' && view.includes('Mother Purl')) {
        // Start at an end. Cross to the other end when the mark appears.
        const close = next[3] ? +next[3] >= 3 : +next[1] <= 3
        return close ? 'Close' : keys.includes('Back') ? 'Back' : undefined
    }
    if (player === 'greedy' && final && keys.includes('Answer')) return 'Answer'
    if (player === 'careful' || player === 'expert' || (player === 'slow' && final)) {
        const order = signal[3].match(/^(Back|Close|Eat|Flare|Bow) (?:now|·|holds)/)?.[1]
        return order ?? (player === 'expert' && flare ? 'Flare' : undefined)
    }
    if (flare) return 'Flare'
    if (+score[2] - +score[1] >= 8 && keys.includes('Eat')) return 'Eat'
}

export async function play(call, player, step = () => call('step', 1)) {
    for (let tick = 0; tick <= 120; tick++) {
        const view = await call('look')
        const ended = view.match(/(Won|Unravelled) · |(?:Fell to |Both fell · )(Pin|Fork|Pull) · (\d+)/)
        if (ended) return { tick, outcome: ended[1] ?? ended[2], hp: +view.match(/You (\d+)/)[1], lastHit: +ended[3] || 0 }
        const key = read(view, player)
        if (key) await call('press', key)
        await step()
    }
    throw new Error('Timeout\n' + await call('look'))
}

const players = ['slow', 'greedy', 'careful', 'expert']
async function study({ call, viewport, navigate }) {
    const results = []
    const runs = Number(process.env.STARTS ?? 12)
    for (const [width, height] of [[390, 844], [1440, 900]]) {
        await viewport(width, height)
        await navigate('/?desk&skip&defer')
        for (const creature of ['Pinlouse', 'Skeinling', 'Mother Purl']) {
            for (let i = 0; i < runs; i++) {
                const seed = (1539 + i * 65537) >>> 0
                await call('visit', { creature, seed, people: 1200 })
                if (i % 3 >= 1) await call('press', 'Blade')
                if (i % 3 === 2) await call('press', 'Bow')
                for (const player of players) {
                    await call('press', player === 'slow' ? 'Fight' : 'Retry')
                    const result = await play(call, player)
                    const row = { width, creature, seed, weapon: ['Blade', 'Bow', 'Spark'][i % 3], player, ...result }
                    console.log(JSON.stringify(row))
                    results.push(row)
                }
            }
        }
    }
    const half = results.length / 2
    const trim = ({width, ...row}) => row
    assert.deepEqual(results.slice(0, half).map(trim), results.slice(half).map(trim))
    for (const row of results) {
        if (row.player === 'careful' || row.player === 'expert') assert.ok(row.hp > 0, JSON.stringify(row))
        if (row.creature === 'Mother Purl' && row.player === 'expert') assert.equal(row.outcome, 'Unravelled')
    }
}

if (import.meta.main) await browser(study, true)
