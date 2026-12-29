# The seam at Cinder Scar

[![Six silhouettes with the same traveller at the foot of each](road/studies/cinder.svg)](road/studies/cinder.svg)

Each cut takes the middle 440 pixels of a 390-wide phone. The traveller stands 97 pixels tall at 2.16 world units.
The small copy beside each name tests the outline on the walk in. These are flat studies before perspective and light.

| Cut | What I have to do | Decision |
| --- | --- | --- |
| 01 · The Carrying Tree | Cut the low branches in an order that tips the burden away from the road. | At fifty pixels the trunk swallows the head, and the order needs labels on the branches. |
| 02 · Crookwater | Walk through the loop of its tail just as the flood passes. | The hole reads beautifully in profile and vanishes when the beast faces me. |
| 03 · Hacklepit | Let a quill hit the paving, then put it between us for the next volley. | That puts me back behind Rutsow’s bank. |
| **04 · Mother Purl** | **Step clear as she stitches your shadow, then step back into the stitch to bind her wrists or stretch it three stones to snap the thread.** | Keep. The very spot I fled becomes the place I want to stand, and I chose it myself. |
| 05 · Mudkeel | Step against the sail to turn the walking ferry broadside. | The mast and feet survive the reduction, but the direction of the wind needs another signal. |
| 06 · Tongfather | Ring between the two jaws so they catch each other. | The hands are too much alike at a distance and I already watch a wrist for my bell at the gate. |

The two spools leave sky between them even at a distance. Keep the needle eyes low, beside the traveller.
The two earlier stops on the seam can each teach a half of her stitch.

## Three stops along the crack

In Bellwick pick **Map → Pinlouse**. Go west from the beetle with **Walk on**. There is no locked gate.
You can [pick any of the three on the map](road/cinder-map.jpg), walk right up or pass them by.
Each offers a fresh loan. The map starts you in the starter kit. The test starts below give level 15 light gear.
A trophy takes one place and stays loose until you get back to Bellwick. A fall costs loose finds and shoulder
freight. [Retry keeps the dice](FIGHT-EXITS.md). You can change the loan when you stand up.

| Test start | Watch for | What to do | Prize |
| --- | --- | --- | --- |
| `/?boss=pinlouse` | A blue beetle lifts the pin on his tail. | Leave the marked stone. He aims again the instant he lands. Dodge the second jab to expose his belly for two ticks. | Eye pin |
| `/?boss=skeinling` | The runner raises a needle, then spreads her paws. | Step off the mark for Pin and come back for Pull to bind her wrists for four ticks. | Silk tuft |
| `/?boss=purl` | One point up for Pin, both up for Fork, arms low and wide for Pull. | Leave one stone for Pin or two for Fork. At Pull, stand on your old mark to bind, or three or more away to snap. The third snap frees her. | Cinder spool |

| The first jab | The first return | A fork on the near stone |
| --- | --- | --- |
| [![Pinlouse sights the boots](road/cinder-beetle.jpg)](road/cinder-beetle.jpg) | [![Skeinling stretches the silk](road/cinder-runner.jpg)](road/cinder-runner.jpg) | [![Two raised needles and two crossed stones](road/cinder-fork.jpg)](road/cinder-fork.jpg) |

## One footprint, two wins

Two ticks before a needle lands, she fixes the stone under **your** boots. A red cross shows every stone
the needle reaches. The little white arrow shows where your next order will put you, automatic step included.
On Pull a green ring marks the old footprint. Split gold ends mean the silk will break there. The gap number
counts from Mother. Measure the stretch from the footprint.

[![One raised needle at Cinder Scar](road/cinder-pin-wide.jpg)](road/cinder-pin-wide.jpg)

Try the default Blade and seed 1539 at the [desk](DESK.md). Let the blade close for two beats.
She marks gap 1. Press Back on each of the next two beats to escape Fork on tick 4.
On tick 8 stand at gap 1 to bind or gap 4 or 5 to snap. A Blade user who goes all the way back can walk
forward automatically. Check the arrow. Bow can hold the far edge. A mark at gap 3 has only two stones
on either side, so bind this time. You can set up the next mark during recovery.

| Return by day | Stretch by night | Three threads gone, 86 health left |
| --- | --- | --- |
| [![Return to the green ring](road/cinder-bind.jpg)](road/cinder-bind.jpg) | [![Back keeps the silk taut](road/cinder-stretch.jpg)](road/cinder-stretch.jpg) | [![Mother Purl bows](road/cinder-free.jpg)](road/cinder-free.jpg) |

The first needle lands on tick 4. Pinlouse jabs again at 6, then 11 and 13. Skeinling pulls three ticks
after a miss. Mother's Pin and Fork come once each per pair, in shuffled order. Pull follows a missed
Pin by three ticks or a missed Fork by four. At half health or after two successful loops she pulls a
tick sooner. Binding gives four ticks of sure hits with five extra damage in reach. After a snap she takes
four to six ticks to rethread and strike. She still gives two ticks of warning. The move and recovery draws
are separate from the yard's four rolls a tick.

A needle through a boot spoils that loop. Pinlouse hits for 7–10, Skeinling for 9–12. Mother's Pin costs
10–13 and her Fork or Pull 13–16. Light gear gives 30 health and two rolls that restore eight each.
Answer can put you first. It leaves you on the stone. [A fall explains the last blow](road/cinder-fall.jpg).
The tests take the first hit on purpose, then win each way with all three starter weapons.

## Four readers at the desk

Run `npm run build`, then `node desk/cinder.mjs`. Each reader sees only `look()` and operates the ordinary
buttons once per 600 ms tick. Slow waits for the last tick to follow a warning, uses Flare when ready and
eats after losing eight. Greedy spends Answer on contact, uses Flare and eats but never steps deliberately.
Careful follows the visible advice from the first warning. Expert does the same on the walk in, then sets
each mark at an edge and crosses to snap. These are scripted players. They read words instantly.

Twelve starts per row per size, four each with Blade, Bow and Spark. The visit seed is 1539 plus 65,537
times the zero-based start number. Each group shares a level 15 Pure loan and uses Retry for identical
dice. The 144 fights at 390 × 844 matched the 144 at 1440 × 900, down to health and the last hit.
Ticks show the median and range. Multiply by 0.6 for seconds.

| Creature | Reader | Wins / 12 | Win tick | Falls and fatal blow | Fall tick |
| --- | --- | ---: | --- | --- | --- |
| Pinlouse | Slow, careful, expert each | 12 | 17 (14–26) | — | — |
| Pinlouse | Greedy | 8 | 16 (11–19) | 4 Pin | 20 |
| Skeinling | Slow, careful, expert each | 12 | 26 (17–37) | — | — |
| Skeinling | Greedy | 0 | — | 12 Pin | 20 (16–20) |
| Mother Purl | Slow | 4 | 43.5 (37–48) | 8 Fork | 41 (29–41) |
| Mother Purl | Greedy | 0 | — | 9 Pin, 3 Fork | 16 |
| Mother Purl | Careful | 12 | 46 (37–57) | — | — |
| Mother Purl | Expert | 12 | 24 (22–26) | — | — |

One tick is enough to leave a Pin. It is too late to get two stones clear of a Fork. On the first Blade
start the greedy player fell on tick 16, the slow one on 41. Careful won by damage on 45. Expert left her
standing on 22. Both finished at full health.

A second check in [thread.test.ts](../src/beasts/thread.test.ts) runs the resolver on 6,000 starts for
each reader, creature and loan, 360,000 fights in all. Level 15 Pure greedy wins fell from 3,860 at
Pinlouse to 695 at Skeinling to zero at Mother. Slow won 1,789 against Mother. All 4,211 falls were to Fork.
With the starter kit Slow won 669, with level 40 mail 5,353. Every careful and expert run won. Every expert
finish at Mother left her alive on ticks 21–26. The first road fights are forgiving. Even an idle player
in strong mail can sometimes beat the beetle.

An independent agent started at the desk on touch with no instructions about the solution. The player
lost an Eye pin trying to Answer the runner, won the retry unhurt and discovered that marking the middle
prevents a snap. The opening now suggests starting near an edge and the middle reads **Bind only**.
With the starter Blade they freed Mother with 81 health left. With mail and Bow they won without a single snap.
That run also caught a warning over **Stay** and a loss message that omitted the count for two loose spools.
Both were fixed. These checks do not measure a person's reaction time.

## Hands, feet and the camera

A brass eye above an ivory point is the common warning at all three stops. The beetle lifts it on a tail.
The runner has one paw free. Mother can lift both points at once. When her arms spread the silk runs from
the two moving eyes to the **old** footprint, even after you have crossed it. Each snap takes a visible
strand out of the bridge between her spools. With reduced motion, the poses hold and the silk stays taut.

[![A long stretch in the light from the two posts](road/cinder-night-wide.jpg)](road/cinder-night-wide.jpg)

| Body | Triangles near / far | Spare pixels at 390 / 1440 | Least visible share of a warning hand or pin at 390 / 1440 |
| --- | ---: | ---: | ---: |
| Pinlouse | 774 / 306 | 58.8 / 148.2 | 81.6% / 85.2% |
| Skeinling | 713 / 300 | 56.7 / 142.0 | 83.3% / 85.9% |
| Mother Purl | 1,715 / 410 | 25.2 / 30.1 | 94.9% / 94.8% |

The figures use separate close and distant meshes. The shadow pass uses the distant cut. The numbers
exclude paving, flags, chalk and the traveller. The [rig tests](../src/beasts/spindle.test.ts) check
both cuts against all five stones and check the planted feet through impact. The [camera test](../src/beasts/camera.test.ts)
projects the coat and opponent at 60 Hz for up to 18 ticks with motion on and reduced. At full warning
it reserves 124 pixels above and 155 below and measures occlusion between those two bodies on a four-pixel
grid. Scenery and bystanders are checked separately in the pictures. The first angle hid a paw behind the
traveller. A shallower turn brought it back. Walking up from the side keeps the walking camera until the offer
is accepted.

The pictures use the desk at pixel ratio 1 with 1,200 residents. The phone view is Low with reduced motion.
The wide view is High. Day starts at noon, night at midnight. The warnings are 350 ms into their final tick.
The daytime pictures follow Careful, the fall follows Greedy and the night pictures follow Expert.

## How much of a frame

Run `node desk/cinder-frames.mjs` after building. This covers 7,562 frames per size at 36 frames a tick.
The return walk accounts for 2,630 frames including the trip out and both stops. The other 4,932 cover
two small victories and three fights with Mother through damage, unravelling and a fall. Each includes
four more ticks to see the result. The desk runs the ordinary clock, rigs, culling and both passes in
Chromium with 1,200 residents at pixel ratio 1. This long count intercepts the WebGL clear and draw calls
before rasterisation. Each pair below gives the peak total and the peak shadow count, already included
in the total. The two peaks can fall on different frames.

| View | Pinlouse | Skeinling | Mother Purl | Market, three stops and home |
| --- | ---: | ---: | ---: | ---: |
| 390 × 844 Low | 63 / 30 | 53 / 27 | 50 / 25 | 114 / 60 |
| 1440 × 900 High | 83 / 37 | 78 / 35 | 75 / 31 | 149 / 72 |

Sampling the walk every 100 ms first gave 150 calls. At 60 Hz, three frames through the gate reached
151. The landscape index now runs up one column of sectors and back down the next. Neighbouring visible
sectors can share a submission. The same trip now stays within the budget of 150 including shadows.
The denser test also caught an order resolving one frame late. A 17, 16, 17 ms sequence repeated twelve
times can leave the tick fraction two machine epsilons short. The resolver now tolerates that roundoff.
The boundary test still accepts an order with one millisecond left.

On a separate trip starting at 17:00 in rain, the starter Blade took 29 ticks at Pinlouse, 23 at
Skeinling and 25 to free Mother. The 390 × 844 touch visit used reduced motion and restored a desk
checkpoint with an order queued after the first snap. All three prizes were in the satchel in Bellwick.

### Rendered time

`node desk/cinder-frames.mjs --live` runs the desk's live clock with every draw enabled. At Mother,
discard six warmup frames and keep the next 24. The first column of times measures work on the calling
thread, including the desk's text pass and submitting WebGL commands. The interval is the time between
consecutive animation callbacks before the simulation's stall cap. Both columns show median / 95th
percentile in ms, using the nearest rank.

| Chromium 156, SwiftShader | CPU ms | Frame interval ms | Peak calls including shadows |
| --- | ---: | ---: | ---: |
| 390 × 844 Low, other checks running | 5.3 / 28.8 | 566.6 / 883.3 | 45 |
| 390 × 844 Low, repeated alone | 3.7 / 15.1 | 349.9 / 400.0 | 45 |
| 1440 × 900 High | 4.0 / 25.5 | 2,816.6 / 3,216.5 | 71 |

Software rendering missed the **16.7 ms** target at both sizes. There is no hardware GPU here. A phone
viewport with touch emulation checks the layout, taps and call count. Sustained frame delivery, touch
latency and sound latency on a physical device remain unverified. The production browser checks
reported no console errors.
