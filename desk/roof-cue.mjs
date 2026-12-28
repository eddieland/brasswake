// From the repository root, run node --test desk/roof-cue.mjs.
// Set ROOF_SHOTS to an existing directory to keep the first-miss pictures.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { browser } from './browser.mjs'

test('First roof cut, without twisting', { timeout: 180000 }, async t => {
    await browser(async ({ call, viewport, navigate }) => {
        for (const [width, height] of [[390, 844], [1440, 900]]) {
            await t.test(width + ' × ' + height, async () => {
                await viewport(width, height)
                await navigate('/?desk&defer')
                const look = () => call('look')
                const controls = view => view.split('\n').find(line => line.startsWith('Press · ')) ?? ''
                async function press(name) {
                    // Wait for a hit-testable control, not a mention of it in the instructions.
                    for (let tick = 0; tick < 80; tick++) {
                        if (controls(await look()).includes(name)) return call('press', name)
                        await call('step', 1)
                    }
                    assert.fail('Missing ' + name + '\n' + await look())
                }
                for (const name of ['Skip flight', 'Talk to Nell', 'Cut wood', 'Bind at the jig',
                    'Take the west road', 'Follow echoes', 'Raise the ladder', 'Braid wick']) {
                    await press(name)
                }
                assert.ok((await call('until', { line: 'Wick for Mira' }, 20)).met)
                const roof = await look()
                assert.match(roof, /On the double ring, press “Twist now”/)
                assert.doesNotMatch(controls(roof), /Twist now/)
                await press('Cut blue wick')
                const waiting = await look()
                assert.match(waiting, /Wait for two rings/)
                assert.doesNotMatch(controls(waiting), /Twist now/)

                // Watch the first opportunity pass. Stop once the roof choices return.
                const ready = []
                let view = waiting
                for (let ms = 100; ms <= 5000; ms += 100) {
                    await call('step', { ms: 100 })
                    view = await look()
                    if (controls(view).includes('Twist now')) ready.push(ms)
                    if (controls(view).includes('Cut blue wick')) break
                }
                console.log(width, 'Twist now enabled at these samples (ms)', ready, '\n' + view)
                assert.ok(ready.length > 0, 'Twist now never became actionable')
                assert.match(controls(view), /Cut blue wick/)
                assert.match(controls(view), /Slide home/)
                assert.doesNotMatch(controls(view), /Twist now/)
                assert.match(view, /Plain wick Too loose for peat\. Nell pays 9c\./)
                if (process.env.ROOF_SHOTS) {
                    const png = await call('shot', { width, height, dpr: 1 })
                    writeFileSync(join(process.env.ROOF_SHOTS, width + '.png'), Buffer.from(png.split(',')[1], 'base64'))
                }
                assert.match(view, /Nell pays 9c\. Next cut, press “Twist now” at two rings\./)
            })
        }
    })
})
