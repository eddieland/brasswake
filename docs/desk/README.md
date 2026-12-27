# Bellwick from the desk

Reproduce with `node desk/proof.mjs` after `npm ci`. The driver plays from `look()`, presses the labelled
controls and steps the clock. Each ending gets a PNG, the player’s last view as text and a reloadable
checkpoint under `desk-out/proof/`. These copies are JPEGs.

## The Uphill Well

One continuous visit, seed 1539, light kit, 1,200 residents. The driver followed the low gauge through both
rests and all 24 buckets. It finished with 30 health, no slips and the axle bush in the bag. Each pair shows
the same paused instant.

| 390 × 844 | 1440 × 900 | Fight tick |
| --- | --- | --- |
| [![Seat the rim](rim-390.jpg)](rim-390.jpg) | [![Seat the rim](rim-1440.jpg)](rim-1440.jpg) | 35 |
| [![Take the cast](cast-390.jpg)](cast-390.jpg) | [![Take the cast](cast-1440.jpg)](cast-1440.jpg) | 108 |
| [![Backwind](backwind-390.jpg)](backwind-390.jpg) | [![Backwind](backwind-1440.jpg)](backwind-1440.jpg) | 234 |
| [![Water](water-390.jpg)](water-390.jpg) | [![Water](water-1440.jpg)](water-1440.jpg) | 319 + 2.4 s |

On this Cloud computer with Chromium 156 and software WebGL, 319 × 600 ms is **191.4 seconds** of play.
From pressing Fight through the last order and tick it took **4.49 seconds** excluding photographs, about
43 times faster. With all eight PNGs, viewport changes and four more ticks for the water it took **35.17 seconds**.
Both measurements exclude browser startup and visit construction. Reloading the saved win in a new browser
produced an identical 1440 × 900 PNG.

## Rutsow

Three fresh visits on the same dice. The driver followed the visible cues, including Close when driving her.
It waited eleven game ticks after each result for the road to settle.

| [Mended](mended-1440.jpg) | [Driven to the hollow](driven-1440.jpg) | [A trail of caps](led-1440.jpg) |
| --- | --- | --- |
| ![Mended](mended-1440.jpg) | ![Driven](driven-1440.jpg) | ![Led](led-1440.jpg) |
| 213 ticks | 154 ticks | Two presses, no fight |

## Ten views for comparison

Run `npm run desk -- desk/ten.json` and open `desk-out/index.html`. The file fixes the visit, inputs, time
and size for the flight, Nell, bag, latch, roof, supper, Brinehand, Sievewing, Rutsow and Well.

![Ten views](ten.jpg)

## Clock audit

- The frame loop supplies time to the roads, crowd, camera, day, weather, poses, particles and shaders.
  During stepping the desk advances the same simulation in intervals of at most 100 ms and skips WebGL.
- The game frame’s timer queue handles the 480 ms hold in `input.ts`, 420 ms tooltip and 3.8 s toast in
  `menus/index.ts` and the deferred focus in `beasts/panel.ts`. The caption fallback timer is for other pages.
  Bellwick expires captions in `Output.updateCaptions`.
- The desk seeks CSS animations through the Web Animations API, including the 140 ms button transitions
  and 180 ms panel, dialog and toast entrances in `menus/parts.css` and `menus/roll.css`.
- Ordinary play has an AudioContext and a worklet with a device clock. The desk runs the same Mixer offline.
  Voice positions, note delays and tails advance at 24 samples per game millisecond. Captions are on.
- The host still uses real frame callbacks for live play. GPU work, font loading, compositing and PNG encoding
  take wall time. Browser hover, focus and scrolling can respond to input while paused. Other pages, including
  the island and standalone workshop trials, keep their own clocks.
