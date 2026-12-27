// No privileged state or resolver imports. Follow only prompts a player sees.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { browser } from './browser.mjs'

const folder = process.env.DESK_OUT || 'desk-out/proof'
mkdirSync(folder, { recursive: true })
await browser(async ({ call, viewport }) => {
    const times = {}
    async function picture(name, width, height) {
        await viewport(width, height)
        const png = await call('shot', { width, height, dpr: 1 })
        writeFileSync(join(folder, name + '-' + width + '.png'), Buffer.from(png.split(',')[1], 'base64'))
        console.log(name, width, height)
    }
    async function pair(name) {
        await picture(name, 390, 844)
        await picture(name, 1440, 900)
    }
    async function record(name) {
        const view = await call('look')
        writeFileSync(join(folder, name + '.txt'), view + '\n')
        writeFileSync(join(folder, name + '.json'), JSON.stringify(await call('save')))
    }
    await call('visit', { creature: 'well', seed: 1539 })
    let drawing = 0
    const start = performance.now()
    await call('press', 'Fight')
    for (let tick = 0; tick < 319; tick++) {
        const visible = await call('look')
        const face = visible.split('\n')[0]
        const scene = { 35: 'rim', 108: 'cast', 234: 'backwind' }[tick]
        if (scene) {
            assert.match(visible, /Slips 0\/9/)
            console.log(face)
            const before = performance.now()
            await pair(scene)
            drawing += performance.now() - before
        }
        const key = face.match(/Take (Bow|Spark|Blade)|\b(Back|Close) ·|\b(Flare) now/)
        if (key) await call('press', key[1] ?? key[2] ?? key[3])
        await call('step', 1)
    }
    const play = performance.now() - start - drawing
    assert.match(await call('look'), /The wheel turns back/)
    await call('step', 4)
    await pair('water')
    const total = performance.now() - start
    times.well = { realSeconds: 191.4, playSeconds: play / 1000, withEightPicturesAndWaterSeconds: total / 1000 }
    console.log(times.well)
    await record('well')
    for (const [ending, button, title] of [
        ['mended', 'Fight', 'East road mended'],
        ['driven', 'Drive off', 'Driven to the hollow'],
        ['led', 'Lead with caps', 'A trail of caps'],
    ]) {
        await call('visit', { creature: 'rutsow', seed: 1539 })
        await call('press', button)
        if (ending === 'led') await call('press', 'Lay the trail')
        let ticks = 0
        for (; ticks <= 300; ticks++) {
            const visible = await call('look')
            if (visible.includes(title)) break
            const key = visible.match(/(Close|Back|Eat|Flare) now|Close · leave room/)
            if (key) await call('press', key[1] ?? 'Close')
            await call('step', 1)
        }
        assert.ok(ticks <= 300, await call('look'))
        await call('step', 11)
        assert.ok((await call('look')).includes(title))
        times[ending] = { ticks }
        await picture(ending, 1440, 900)
        await record(ending)
    }
    writeFileSync(join(folder, 'times.json'), JSON.stringify(times, null, 2) + '\n')
    console.log(times)
})
