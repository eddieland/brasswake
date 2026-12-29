// npm run build, then node desk/cinder-frames.mjs [--live]
import assert from 'node:assert/strict'
import { browser } from './browser.mjs'
import { play } from './cinder.mjs'

const live = process.argv.includes('--live')
const sizes = [[390, 844, 'Low'], [1440, 900, 'High']]

function summarize(frames) {
    const times = key => {
        const values = frames.map(f => f[key]).sort((a, b) => a - b)
        return [0.5, 0.95].map(p => +values[Math.ceil(values.length * p) - 1].toFixed(2))
    }
    const peak = key => Math.max(...frames.map(f => f[key]))
    const calls = peak('calls')
    console.log({ frames: frames.length, calls, shadows: peak('shadowCalls'), triangles: peak('triangles'),
        ms: times('ms'), ...(live && { interval: times('interval') }) })
    assert.ok(calls > 0 && calls <= 150)
}

await browser(async ({ cdp, call, evaluate, navigate, viewport }) => {
    if (!live) {
        await cdp('Page.enable')
        // Leave culling, rig upload, both passes and the renderer's own counters intact.
        await cdp('Page.addScriptToEvaluateOnNewDocument', {source: `
            const gl = WebGL2RenderingContext.prototype
            gl.drawElements = gl.drawElementsInstanced = gl.clear = () => {}
        `})
    }
    for (const [width, height, quality] of sizes) {
        await viewport(width, height)
        await navigate('/?desk&skip&defer')
        if (live) {
            await call('visit', { creature: 'purl', quality, people: 1200 })
            await call('press', 'Fight')
            // The ordinary desk live loop owns all callbacks and elapsed time.
            // Resolve every three callbacks so even slow software draws fit one CDP request.
            await evaluate(`{
                window.samples = []
                window.batches = Array.from({length: 10}, () => Promise.withResolvers())
                brasswake.resume((frame, interval) => {
                    samples.push({...frame, interval})
                    if (samples.length % 3 === 0) batches[samples.length / 3 - 1].resolve(samples.slice(-3))
                    if (samples.length === 30) brasswake.pause()
                })
            }`)
            const frames = []
            for (let i = 0; i < 10; i++) frames.push(...await evaluate(`batches[${i}].promise`))
            console.log(width, quality, 'Mother Purl, rendered')
            summarize(frames.slice(6))
            continue
        }
        const walk = []
        await call('visit', { quality, people: 1200 })
        await call('walk', 'Pinlouse')
        for (const site of ['Pinlouse', 'Skeinling', 'Mother Purl', 'Bellwick']) {
            // Use the same 36 frames per tick all the way to the market.
            const frames = await evaluate(`(() => {
                const frames = []
                do {
                    frames.push(brasswake.sample({ms: frames.length % 3 === 1 ? 16 : 17}))
                } while (brasswake.look().split('\\n').includes('Walking') && frames.length < 3000)
                return frames
            })()`)
            assert.ok(frames.length < 3000)
            walk.push(...frames)
            if (site === 'Bellwick') break
            assert.ok((await call('look')).includes(site))
            if (site === 'Mother Purl') await call('walk', 'Bellwick')
            else await call('press', 'Walk on')
        }
        console.log(width, quality, 'Market to Mother Purl and home')
        summarize(walk)
        for (const [creature, reader] of [['Pinlouse', 'careful'], ['Skeinling', 'careful'],
            ['Mother Purl', 'careful'], ['Mother Purl', 'expert'], ['Mother Purl', 'greedy']]) {
            const frames = []
            await call('visit', { creature, quality, people: 1200, seed: 1539 })
            await call('press', 'Fight')
            async function beat() {
                const batch = await evaluate(`Array.from({length:36}, (_, i) =>
                    brasswake.sample({ms: i % 3 === 1 ? 16 : 17}))`)
                frames.push(...batch)
            }
            const result = await play(call, reader, beat)
            for (let n = 0; n < 4; n++) await beat()
            console.log(width, quality, creature, reader, result)
            summarize(frames)
        }
    }
}, true)
