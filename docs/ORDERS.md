# Bread before the carts leave

![Tansy and two salt haulers eating apple rolls at the common oven](orders/apple.jpg)

A stranger at the desk had 21 coins ten minutes in. They could tell me who needed bread and where it went,
and said “I want three more coins for the moth parade.” That’s the test I’d keep.

## The salt road

In Bellwick, choose Tansy beside Nell’s invitation, or tap the baker or the shift table. **Leave** keeps
the offer open. **Say no** sends this shift away. The customer gives the next name. A single place on the
[map](orders/map.jpg) remembers who is buying and how long you have, even after a detour. The time shown
is play time. Changing the sky, closing the tab and opening it tomorrow earn nothing.

| Who | Bring one of these | Time | What to look for |
| --- | --- | --- | --- |
| Tansy, by the common oven | Two hearth rolls for 8c or two apple rolls for 12c | 12 min | Two haulers share the loaf. Turn them down and she [ties up the table](orders/empty.jpg). |
| Orrel, at the north gate | Oak clapper for 8c or star clapper for 16c | 15 min | The bell swings with the new tongue. Without it Orrel ties up the bell and the carts wait for clear skies. |
| Vey, in Crownfrost | One hollow casting for 12c or two for 20c | 18 min | The crew warms their hands at a single or double stove. Snow fills an abandoned grate. |

The maximum in each row is what that customer has. One purchase settles it. If you bring both grades,
choose which to sell. At the deadline both prices halve for 100 ticks, exactly one minute. The fittings
keep their grade. Once the buyer goes, the goods stay in the bag. On the first run and every other run after it,
**Rill reaches Orrel with oak in six minutes**. A tie goes to Rill. You can see the runner on the last
stretch. The gate still gets its bell and the eight coins come out of Orrel’s purse.

| A choice | A lost sale | A late stove |
| --- | --- | --- |
| ![Tansy asking for rolls](orders/hungry.jpg) | ![Rill beside Orrel and the swinging oak clapper](orders/rill.jpg) | ![The crew warming up after a late delivery](orders/ridge.jpg) |

The salt crew makes one bid at a time. After the west lamp, Nell can pay for a wick and Pell for timber.
Pell stops ordering wood when Mira opens the lodge and starts buying fish. That keeps at most three paying
customers open. The ladder, stove, supper and door at Mira’s are still things you can build for the house.

## What goes in the bag

One press walks you to a job and starts it. The field hook, oven peel, jig and mould stay at work.
Your own hatchet and pick travel. The grain, apple, ore, clappers and rolls each use a place until consumed. Coins
share one place. A batch needs room for all its output after using the inputs. Stop before the last stroke
and you keep the ingredients.

- Cut one sheaf and bake five rolls. For a better price take a log to the apple stand before baking.
  Three rolls are left after a sale. Eat one for quick steps, take two to Mira, or keep them for another crew.
  Mira takes a mixed pair and uses plain rolls first.
- Bind a log at the jig or take the longer walk to Cinder Scar, mine star ore and cast it at the anvil.
  The gate pays twice as much for star metal. If Rill gets there first, try the chest at the open lodge.
- Each stove wall takes another ore and 100 ticks at the mould. Vey accepts one even when you have two.
  The second wall pays only eight extra coins. You can spend that time elsewhere.

These are the [guided batches](../src/orders/bench.ts). Existing stock works too. A traveller who knows a
seam can still tap it directly for a quicker single lump. The guided walk keeps the customer in the panel.
Either way the sale happens back at the buyer. You can cross any of the six regions without taking a job.

![Vey, the lined stove and two hands warming up on the ridge](orders/lined.jpg)

## What the money buys

When the three calls finish, Tansy can light a ten-minute procession for 24c. Follow the moths to the
gate, walk up to the stove and come back with the lights. With another 60c she can sew you a parade coat.
Its colours fade in the last third and your red cape returns as the lamps go out. There is no benefit in
a fight. The procession brings the next salt train. Its proceeds replenish what each buyer spent.
Until you choose to pay, the last table, bell and stove stay as you left them.

| The lead coat | The last third | After the oil |
| --- | --- | --- |
| ![Bright silk and the moth bearers](orders/silk.jpg) | ![The pattern wearing thin](orders/worn.jpg) | ![Back in red at the next shift](orders/gone.jpg) |

Three plain sales pay 28c. Let Rill win and the other two sales bring 20c. A lined stove covers the
difference. Two rounds of the best goods plus a braid for Nell pay for one plain procession and one
in silk, with 2c left. Even if every shift goes home, Nell can get you started and Mira buys two bream after dusk.
The [month study](ORDERS-MONTH.md) tries 300 towns before and after, then prices the coat separately.
Bakers keep the largest purses. Making things to spend on hasn’t removed the wholesale advantage.

## First hour at the desk

Run `npm run check`, `npm run check:desk` and `node desk/orders.mjs` under Node 26 after `npm ci`.
The [hour](../desk/orders.mjs) writes pictures to `desk-out/orders/`. Set `NO_SHOTS=1` for the same route
without pictures. The [Desk](DESK.md) owns the clock, input, view and checkpoints.

- At **1440 × 900** and **390 × 844**, start with the flight, four tools and no money. Sell apple rolls,
  oak and two castings. Spend 24 of the 40 coins. Take the echoes past the latch, burn a braid and give
  Mira two of the extra rolls. At ten minutes the lodge still needs its door.
- Fit the oak bar, stow the last apple roll and let the oil run out. For the second crew sell plain bread
  and star metal. Carry iron through all six regions. Return for half pay, buy lights again and follow them.
  For the third crew refuse Tansy and watch Rill get to the gate first. Stop with Vey at 3,600,000 ms,
  22 coins and an unsold oak clapper.
- A separate visit starts with 36c and the better goods. Sell for 48c, buy lights and coat for exactly 84c,
  save, look at the worn silk, reload and check the last tick. The browser tests also hold a real Chromium
  touch over Sell across the change from 8c to 4c. The release must do nothing until a new tap.
- I also earned the coat from an empty purse at 390 × 844. The first good run brought 48c. I paid 24c,
  lit the west bend while the procession passed, then cut and twisted a wick. Nell took me to 38c.
  I saved enough of the first bake to feed the second crew. A star clapper and lined stove brought
  my purse to 86c. At 25 minutes 13 seconds I was wearing silk with two coins left.

### What three new players remembered

The helpers saw player text, pictures and ordinary controls. They chose their own routes. The first two
played 6,000 ticks each. Their ten-minute reports came before the wording and camera changes and before
the coat. A third played 1,000 ticks with the revised invitation. These are agent playthroughs with time to
think between ticks.

- **Desktop.** At ten minutes this player had lit the bend, sold a loose wick, opened the lodge and caught
  a bream. They remembered bread for a shift but couldn’t explain the stakes. They sold apple rolls with
  five seconds left, beat Rill with star metal and lined the stove. They tried the cheaper grades the next
  time and refused Orrel on the third. They ended at Mira’s stove with 53c after three northern fights,
  the Well and Rutsow. They expected to be able to follow the lamps. Now they can.
- **Touch layout.** At ten minutes this player could explain the hungry haulers, the better rolls, the race,
  the gate in fog and Vey’s stove. They had 33c and wanted to know where to spend it. They later refused
  Tansy, watched Rill win, stored a clapper and finished by the lodge stove with 62c. By about 25 minutes
  they had found most of the named stops. A second casting felt long for the extra 8c.
- **Fresh desktop visit.** The revised invitation names hungry haulers. This player took the west road first,
  returned to sell a wick and baked apple rolls. They knew Orrel needed a clapper in fog and remembered
  both the price of the lights and the shortfall quoted above.

An independent tester tried full bags, duplicate purchases, saves during work and light, and a one-person
crowd. Returning after dismissing Brinehand used to hide Vey. A thin crowd hid the buyers. The last offer could
send a broke visitor to an empty lodge. Those paths now keep the stove in view, retain the working cast
and point to Nell first. The touch player twice lost the entire view inside the solar vault walking on from
the repaired Well after visiting Mira. The camera now clears the stepped roof on that route.

At 1,200 residents on Medium, five samples at the market, table, bell, stove and parade took
137/131/137/126/149 draw calls on desktop and 123/114/118/113/136 on the phone layout, including shadows.
These are sample counts from software Chromium. Live timing, physical touch, device speed and sound latency
remain unmeasured. The three buyers repeat and Rill is predictable. The second half of an hour still leans
on a traveller’s own curiosity.
