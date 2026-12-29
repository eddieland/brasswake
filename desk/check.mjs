// Run against the production build, including its query gate and split chunks.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { browser } from './browser.mjs'

test('Bellwick desk in Chromium', { timeout: 180000 }, async t => {
    await browser(async ({ call, cdp, evaluate, viewport, navigate }) => {
        const state = () => evaluate('brasswake.inspect().state')
        const screen = () => call('look')
        const shot = async (width = 390, height = 844, dpr = 1) => {
            const data = await call('shot', { width, height, dpr })
            assert.match(data.slice(0, 30), /^data:image\/png;base64,/)
            const png = Buffer.from(data.split(',')[1], 'base64')
            assert.equal(png.readUInt32BE(16), width * dpr)
            assert.equal(png.readUInt32BE(20), height * dpr)
            assert.ok(png.length > 30000)
            return data
        }
        await t.test('Touch, obstruction, speech, pause, frames and timers', async () => {
            const view = await screen()
            assert.match(view, /Nell \d/)
            assert.ok(view.split('\n').length < 40)
            assert.doesNotMatch(view, /Axle bush|Reliable boots|Slot|truffle|speech|seed/)
            await evaluate(`{
                const d = frames[0].document
                const layer = d.createElement('div')
                layer.id = 'shield'
                layer.style.cssText = 'position:fixed;inset:0;z-index:999'
                d.body.append(layer)
            }`)
            assert.doesNotMatch(await screen(), /Press ·/)
            await assert.rejects(call('press', 'Map'), /Blocked .*shield/)
            await evaluate('frames[0].document.getElementById("shield").remove()')
            await call('walk', 'Nell')
            assert.match(await screen(), /Walking/)
            await call('step', { ms: 120 })
            const walking = await call('save')
            assert.equal((await call('until', 'arrive', 10)).met, true)
            const arrival = await screen()
            assert.match(arrival, /Nell/)
            await call('load', walking)
            assert.equal((await call('until', { line: 'The lodge lamp needs a ladder.' }, 10)).met, true)
            assert.equal(await screen(), arrival)
            assert.deepEqual(await call('until', { line: 'no such line!' }, { ms: 73 }), { met: false, ms: 73 })
            await call('press', 'Bag')
            await call('step', { ms: 57 })
            const at = () => evaluate(`[brasswake.inspect().time, ...frames[0].document.getAnimations().map(a => a.currentTime)]`)
            const freeze = await at()
            const samples = () => evaluate('brasswake.inspect().audio.track.samples')
            const sound = await samples()
            assert.equal(sound, freeze[0] * 24)
            assert.ok(freeze.length > 1)
            await new Promise(resolve => setTimeout(resolve, 280))
            assert.deepEqual(await at(), freeze)
            assert.equal(await samples(), sound)
            const png = await shot(390, 844, 1.5)
            assert.ok(png === await shot(390, 844, 1.5), 'photograph changed while paused')
            await call('step', { ms: 40 })
            assert.notDeepEqual(await at(), freeze)
            assert.equal(await samples(), sound + 40 * 24)
            await viewport(390, 844)
            const point = await evaluate(`(() => {
                const r = frames[0].document.querySelector('#tool-0').getBoundingClientRect()
                return {x:r.left+r.width/2,y:r.top+r.height/2}
            })()`)
            await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
            await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
            assert.doesNotMatch(await screen(), /Satchel/)
            await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] })
            await call('step', { ms: 419 })
            assert.doesNotMatch(await screen(), /Satchel/)
            await call('step', { ms: 1 })
            assert.match(await screen(), /Satchel/)
            await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
            await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 140, y: 290 }] })
            await call('step', { ms: 479 })
            assert.equal(await evaluate('brasswake.inspect().ui.menu'), false)
            await call('step', { ms: 1 })
            assert.equal(await evaluate('brasswake.inspect().ui.menu'), true)
            await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
            const beforeResume = (await at())[0]
            await call('resume')
            await new Promise(resolve => setTimeout(resolve, 200))
            await call('pause')
            assert.ok((await at())[0] > beforeResume)
        })
        await t.test('The west road leads from the flight to a sale, even after a missed twist', async () => {
            await call('visit', { flight: true, people: 52 })
            await call('step', 15)
            assert.match(await screen(), /Red cape’s yours.*Talk to Nell/)
            await call('walk', 'Town well')
            assert.match(await screen(), /wish stuck halfway/)
            assert.doesNotMatch(await screen(), /Walking/)
            const press = name => call('press', name)
            async function reach(line) {
                assert.ok((await call('until', { line }, 70)).met, await screen())
            }
            await press('Talk to Nell')
            await reach('Cut wood')
            await press('Cut wood')
            await reach('bark fibre')
            await press('Bag')
            await call('step', 10)
            await press('Bag')
            await press('Bind at the jig')
            await reach('Take the west road')
            await press('Take the west road')
            await press('Map')
            assert.match(await screen(), /West road · Lodge/)
            await press('Map')
            await reach('Follow echoes')
            await press('Follow echoes')
            await reach('Raise the ladder')
            await press('Raise the ladder')
            await reach('Braid wick')
            await press('Braid wick')
            await reach('Cut blue wick')
            await press('Cut blue wick')
            await reach('Twist now')
            await call('step', 4)
            assert.match(await screen(), /Plain wick.*Nell pays 9c/)
            await press('Slide home')
            await reach('Talk to Nell')
            await press('Talk to Nell')
            await reach('My lad got home')
            await press('Sell wick')
            await press('Bag')
            assert.match(await screen(), /Coins, 9/)
        })
        await t.test('Only the open bag shows its slots, and the latch uses the same beat', async () => {
            await viewport(390, 844)
            await call('visit', { creature: 'Fen latch', bag: { Log: 2, Ore: 4, Coins: 14 } })
            assert.doesNotMatch(await screen(), /Slots ·|Log|Coins/)
            await call('press', 'Bag')
            assert.match(await screen(), /Slots · .*Log \| Log \| Ore \| Ore \| Ore \| Ore \| Coins, 14/)
            await call('press', 'Coins')
            await call('press', 'Bag')
            await call('press', 'Bag')
            assert.doesNotMatch(await screen(), /Hatchet · Owned/)
            await call('press', 'Ore')
            assert.match(await screen(), /Try the anvil/)
            await call('press', 'Bag')
            await call('press', 'Fight')
            await call('step', { ms: 205 })
            assert.match(await screen(), /Gap 3 · 395 ms left/)
        })
        await t.test('A queued order and a hidden slot survive a JSON round trip', async () => {
            await viewport(390, 844)
            await call('visit', { creature: 'well', stage: 3, seed: 497, people: 52 })
            const key = (await screen()).match(/Take (Spark|Bow)/)?.[1]
            if (key) await call('press', key)
            if ((await screen()).includes('Gap 3')) {
                await call('step', 1)
                await call('press', 'Back')
                await call('step', 7)
            } else await call('step', 8)
            assert.match(await screen(), /RECOIL/)
            assert.doesNotMatch(await screen(), /split slot|closed slot/i)
            await call('press', 'Blade')
            await call('step', { ms: 599 })
            assert.match(await screen(), /1 ms left/)
            const save = await call('save')
            assert.deepEqual(Object.keys(save).sort(), await evaluate('Object.keys(brasswake.inspect().schema.desk).sort()'))
            const frozen = await screen()
            await call('step', { ms: 1 })
            assert.doesNotMatch(await screen(), /1 ms left/)
            await call('load', save)
            assert.equal(await screen(), frozen)
            assert.deepEqual(await call('save'), save)
            assert.equal((await call('until', 'end', 180)).met, true)
            assert.match(await screen(), /Fell|slipped/)
            await assert.rejects(call('visit', { stage: 4 }), /Invalid visit/)
            assert.match(await screen(), /Fell|slipped/)
        })
        await t.test('Panel text and late orders never walk away or open the map', async () => {
            for (const phone of [false, true]) {
                await viewport(phone ? 390 : 1440, phone ? 844 : 900)
                await navigate('/?desk&skip&defer')
                async function tap(x, y) {
                    if (phone) {
                        await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
                        await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
                    } else {
                        for (const type of ['mousePressed', 'mouseReleased']) {
                            await cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
                        }
                    }
                }
                await call('press', 'Talk to Nell')
                assert.ok((await call('until', 'arrive', 10)).met)
                const invitation = await screen()
                assert.match(invitation, /Cut wood for the ladder/)
                await tap(phone ? 195 : 720, phone ? 640 : 692)
                assert.equal(await screen(), invitation)

                // Replay the exact positions from both visits after the order row has gone.
                await call('visit', { creature: 'Brinehand', people: 52 })
                await call('press', 'Fight')
                assert.ok((await call('until', 'end', 100)).met)
                await call('step', 6)
                const result = await screen()
                assert.match(result, /Walk on/)
                const presses = phone ? [[218, 798], [255, 791], [308, 798]] : [[945, 856], [747, 854]]
                for (const [x, y] of presses) await tap(x, y)
                assert.equal(await screen(), result)
                await call('press', 'Walk on')
                assert.match(await screen(), /Walking/)

                // Aim at Retry, then wait for the player to stand up. The
                // lower edge used to put the visitor on the road or the map.
                await call('visit', { creature: 'Sievewing', people: 52 })
                await call('press', 'Fight')
                for (const [x, y] of phone ? [[190, 715], [265, 715], [190, 690]] : [[720, 741]]) {
                    assert.ok((await call('until', 'end', 100)).met)
                    assert.match(await screen(), /Fell to Needle bill.*Retry/)
                    await call('step', 5)
                    assert.match(await screen(), /Walk on.*Retry/)
                    await tap(x, y)
                    await call('step', { ms: 1 })
                    assert.match(await screen(), /Tick 1.*Blade/)
                    assert.doesNotMatch(await screen(), /Walking|Walk on map/)
                }
            }
        })
        await t.test('A separate confirmation leaves a live bout. Another order or Escape stays', async () => {
            await viewport(390, 844)
            await navigate('/?desk&skip&defer')
            for (const creature of await evaluate('brasswake.inspect().schema.visit.creature')) {
                await call('visit', { creature, people: 52 })
                await call('press', 'Fight')
                const leave = creature === 'The Uphill Well' ? 'Walk on' : creature === 'Fen latch' ? 'Leave' : 'Leave fight'
                const confirm = leave === 'Walk on' ? 'Walk on now' : 'Leave now'
                await call('press', 'Back')
                await call('press', leave)
                assert.match(await screen(), /Clock runs Stay/)
                await call('step', { ms: 599 })
                assert.match(await screen(), /1 ms left/)
                await call('press', leave)
                assert.doesNotMatch(await screen(), /Clock runs/)
                assert.equal(await evaluate('brasswake.inspect().order'), 'back')
                await call('press', leave)
                await call('press', 'Close')
                assert.doesNotMatch(await screen(), /Clock runs/)
                await call('step', { ms: 1 })
                await call('press', leave)
                await call('press', 'Stay')
                assert.match(await screen(), /ms left this tick/)
                await call('press', leave)
                await call('press', confirm)
                assert.doesNotMatch(await screen(), /ms left this tick|Clock runs/)
                if (leave === 'Walk on') assert.match(await screen(), /Walking/)
            }
            // A warning caption must leave the Stay target usable.
            await call('visit', { creature: 'Mother Purl', people: 52, quality: 'Low' })
            assert.equal(await evaluate('brasswake.inspect().quality.level'), 0)
            await call('press', 'Fight')
            const frame = await call('sample', 2)
            assert.ok(frame.calls > frame.shadowCalls && frame.shadowCalls > 0 && frame.calls <= 150)
            assert.equal(frame.passes, 2)
            assert.ok(frame.ms >= 0)
            await call('press', 'Leave fight')
            assert.match(await screen(), /Press · .*Stay/)
            await call('press', 'Stay')
            assert.doesNotMatch(await screen(), /Clock runs/)
            await call('step', 1)
            await call('press', 'Answer')
            assert.match(await screen(), /Answer · strike first · no block/)
            await viewport(1440, 900)
            await navigate('/?desk&skip&defer')
            await call('visit', { creature: 'Sievewing', people: 52 })
            await call('press', 'Fight')
            // Focus the game with a real click, then use only the keyboard.
            for (const type of ['mousePressed', 'mouseReleased']) {
                await cdp('Input.dispatchMouseEvent', { type, x: 700, y: 450, button: 'left', clickCount: 1 })
            }
            async function key(key, windowsVirtualKeyCode, autoRepeat = false) {
                for (const type of ['keyDown', 'keyUp']) {
                    const text = key === 'Enter' && type === 'keyDown' ? '\r' : ''
                    await cdp('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode, autoRepeat, text })
                }
            }
            await call('press', 'Close')
            await key('Escape', 27)
            await key('Escape', 27, true)
            assert.match(await screen(), /Stay Leave now/)
            await key('Escape', 27)
            assert.doesNotMatch(await screen(), /Stay Leave now/)
            assert.match(await screen(), /Close queued/)
            await key('Escape', 27)
            await key('Tab', 9)
            await key('Enter', 13)
            await call('step', { ms: 1 })
            assert.doesNotMatch(await screen(), /ms left this tick|Clock runs/)
            await viewport(390, 844)
            await navigate('/?desk&skip&defer')
        })
        // Install before the next visit so we also count its very first frame.
        await cdp('Page.enable')
        const counter = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `{
            const gl = WebGL2RenderingContext.prototype
            const clear = gl.clear
            window.paints = 0
            gl.clear = function(bits) {
                if (bits & this.COLOR_BUFFER_BIT) window.paints++
                clear.call(this, bits)
            }
        }` })
        const paints = () => evaluate('frames[0].paints')
        await t.test('10,000 ticks twice, identical state and PNG, one WebGL frame per shot', async () => {
            async function run() {
                await call('visit', { people: 52, seed: 73, hour: 9, weather: 'rain', bag: { Log: 2 } })
                await call('walk', 'The Uphill Well')
                await call('step', 32)
                await call('press', 'Fight')
                await call('press', 'Back')
                await call('step', 9968)
                assert.equal(await paints(), 0)
                assert.equal((await state()).time, 6000)
                const picture = await shot()
                assert.equal(await paints(), 1)
                return { snapshot: await call('inspect'), picture }
            }
            const first = await run()
            const second = await run()
            assert.deepEqual(first.snapshot, second.snapshot)
            assert.ok(first.picture === second.picture, '10,000-tick PNGs differ')
        })
        await t.test('Bad names leave a road offer intact. Real stops use World map even in a batch', async () => {
            await call('visit', { creature: 'rutsow', people: 52 })
            const offer = await screen()
            assert.match(offer, /World map/)
            await assert.rejects(call('walk', 'Moon Cheese'), /No visible destination or map stop named “Moon Cheese”/)
            assert.equal(await screen(), offer)
            await call('walk', 'Crownfrost')
            assert.ok((await call('until', 'arrive', 100)).met)
            assert.match(await screen(), /Crownfrost/)
            assert.equal(await paints(), 0)
            await call('load', await call('save'))
            assert.equal(await paints(), 0)
        })
        await t.test('A paused page shows exactly the final frame of each command', async () => {
            await viewport(390, 844)
            await navigate('/?desk&skip&people=52')
            assert.equal(await paints(), 1)
            await call('walk', 'Nell')
            assert.equal(await paints(), 2)
            await call('visit', { creature: 'well', stage: 3, people: 52 })
            assert.equal(await paints(), 1)
            // A normal browser screenshot between the health bars and gauge.
            const clip = { x: 55, y: 130, width: 280, height: 150, scale: 1 }
            const scene = async () => (await cdp('Page.captureScreenshot', { clip })).data
            const first = await scene()
            await call('press', 'Back')
            assert.equal(await paints(), 2)
            await call('step', 4)
            const saved = await call('save')
            const moved = await scene()
            assert.ok(first !== moved, 'The world stayed blank or frozen behind the panels')
            assert.equal(await paints(), 3)
            assert.ok((await call('until', 'end', 180)).met)
            assert.equal(await paints(), 4)
            await call('load', saved)
            assert.equal(await paints(), 1)
            assert.ok(await scene() === moved, 'Restored scene differs from the paused frame')
            const result = await evaluate(`brasswake.until(() => {
                if (brasswake.inspect().time === 2400) brasswake.press('Back')
                return false
            }, 2)`)
            assert.deepEqual(result, { met: false, ms: 1200 })
            assert.equal(await paints(), 2)
        })
        await cdp('Page.removeScriptToEvaluateOnNewDocument', counter)
        await t.test('A player never loads desk code and the desk never claims browser storage', async () => {
            assert.equal(await evaluate('Object.keys(localStorage).filter(k => k.startsWith("brasswake.")).length'), 0)
            await navigate('/?skip')
            assert.equal(await evaluate('typeof window.brasswake'), 'undefined')
            assert.deepEqual(await evaluate(`performance.getEntriesByType('resource')
                .filter(r => /\\/(desk|visit)-/.test(r.name)).map(r => r.name)`), [])
        })
    }, true)
})
