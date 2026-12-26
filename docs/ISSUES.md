# Known problems

These observations come from the original trials. The move leaves their behavior intact.

- **Island pacing and choices.** The two shortcuts can finish in under two minutes. Longer trips include extended waits.
  Readers still had questions about why a neighbor needs a seat and what the first bell costs.
  [Six crossings](ISLAND-PLAY.md#still-weak) · [Reader observations](REASON.md)
- **Reading a fight.** The score and prediction compete during a 600 ms tick. Larger letters can push controls below the
  fold. In the menu tests, both readers took longer to find the next strike and initial sale price.
  [Menu measurements](RESULTS.md#still-weak)
- **Figures and light.** A wide stride can spread a skirt, distant boots disappear and the distance transition can
  stipple. Shadows end abruptly and moving people are missing from wet reflections. [Figures](FIGURES.md) ·
  [World](MEASUREMENTS.md#motion-and-remaining-limits)
- **Supplies and money.** A long hunt can exhaust the supplies for the next fight. Forty-hour runs have long gaps after
  the last project. Even funded repeat work leaves purses growing and some fighters without an order.
  [Road](BAG.md#without-a-second-kit) · [Worth](WORTH.md)
- **Delay.** At 400 ms each way the two-tick queue still lost 3.91% of correct Answers in the simulated trial. Other
  next-tick orders can face an 800 ms round trip. [Line tests](SHARED.md#what-the-line-costs)

## Found while moving in

- Rules written twice will drift apart. `Passage.duration`, the lot and the price rules should be the island’s only
  source, `beatSec` the only 600 ms, the carrying rules the only twelve places and twelve shots, and `arms` in `bout.ts`
  the only weapon names. The pages repeat all of them today.
- `src/island/page.ts` holds the bag, trade, fights, input and the ferry in 1,400 lines. Split it by those before adding
  to it.
- With _Name creature attacks before they land_ off, the rook’s role still names its attack.
- Two things from the drafts are gone: the flask that filled a row per drop, and the bells one could count above the
  fighters.
