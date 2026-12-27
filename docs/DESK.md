# Bellwick at the desk

Open `/?desk` for the flight or `/?desk&skip` for the square. Wait for `window.brasswake`. Visits start paused
in a fresh frame and leave the player’s storage alone. Use `look()` for blind play. Only `inspect()` and
`save()` expose private state. See `brasswake.inspect().schema.visit` for names, items and milestones.
While paused, `visit`, `load`, `press`, `walk`, `step` and `until` each draw one final frame for browser screenshots.
Use `/?desk&defer` for batches that only draw on `shot()`. The shell already does this.

### Five examples

```js
await brasswake.visit({hour:18, weather:'rain', done:['met'], bag:{Log:2}})
brasswake.walk('Nell'); brasswake.until('arrive', 20); console.log(brasswake.look())

await brasswake.visit({creature:'well', stage:3, seed:19})
brasswake.press('Back'); brasswake.step({ms:350})
const png = await brasswake.shot({width:390,height:844,dpr:2})

const here = brasswake.save(); brasswake.step(2)
brasswake.until(view => view.includes('Retry'), 140); await brasswake.load(here)
```
```sh
npm run desk -- '[["visit",{"creature":"rutsow"}],"look",["save","road.json"],["shot","road.png",390,844]]'
npm run desk -- desk/ten.json
```

Walk to a visible name or map stop. Press a button by its words. Both use hit-tested synthetic pointer events.
A number counts 600 ms ticks. The seed sets roadside contest dice. The town and Fen latch keep their fixed seeds.
`until` accepts `'arrive'`, `'fight'`, `'end'`, `{line:'words'}` or a predicate.
The limit defaults to 300 ticks and the result gives `{met,ms}`. `resume()` plays live. `pause()`, stepping and
photographs stop it. `shot()` finishes one frame and returns a PNG data URL. Use the same browser and renderer
for byte comparisons. Load a checkpoint on the same build with `["load","road.json"]`. It replays timed inputs
without drawing to recover private state. Use `visit` to change the setup. Stage numbers start at 1.

The shell uses installed Chromium (`CHROME` overrides it), Node 26 and Vite. Files land in `desk-out/`
(`DESK_OUT` overrides it). Open `index.html` after a batch. Compare [ten scenes](desk/ten.jpg).
Run `npm run check:desk` for the browser tests and `node desk/proof.mjs` for the [Well and Rutsow](desk/README.md).

**Clocks.** The desk advances the mixer silently at 24 kHz with captions. It owns long presses, focus callbacks,
panel animations and transitions. Wall time still drives live frame requests, browser painting, font loading,
GPU completion and PNG encoding. Pointer hover, focus and scrolling still respond to input.

**MCP.** A server could keep one `browser` session from `desk/browser.mjs` alive across calls.
It would validate a method and JSON arguments, then forward them to `call(method, ...args)`.
It could return PNGs as images and restrict blind players to visible observations and actions.
