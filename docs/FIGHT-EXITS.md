# Keep the road underfoot

At the [desk](DESK.md), start beside Sievewing with the default loan and dice. Press **Fight** and
let her take the first nine ticks. Needle bill ends the attempt. On a 390 × 844 screen **Retry**
reached from about y = 680 to y = 722. The player stood up after 2.5 seconds, sometimes just as
a finger came down. Here is what I got by aiming at Retry and waiting five ticks before tapping.

| Tap in CSS pixels | Before | Now |
| --- | --- | --- |
| 190, 715 | Started walking to Ninth Toll | Retried Sievewing |
| 265, 715 | Opened the world map | Retried Sievewing |
| 190, 690 | Changed Blade to Bow | Retried Sievewing |

I also tried the body, the ground and dragging the view during Brinehand’s windup. I stayed in the
fight. At Sievewing, a single Escape with **Close** queued returned me to the road. So did a single
press on **Leave fight**.

The player still gets up on time. The offer opens above the result. The same button stays under
the finger until you dismiss the offer, leave or start again. **Retry** keeps the dice and uses the
selected loan. **Fight · new dice** starts another roll. At the Well, a fall still leaves the stage
retry open. The walk to the rigger stays in place after the wheel turns.

During a live road fight, including the Fen latch, **Leave** or Escape asks first. The Well also
asks before **Walk on**. Focus starts on **Stay**. Tab and Enter confirm. Another Escape, the same
tap or a combat order cancels the question. The ordinary clock and the queued order keep running.
The question ends with that fight.

Run `npm run check:desk`. The Chromium tests try the old positions with touch and the middle of Retry
at 1440 × 900 with the mouse. They also try cancellation and confirmation at every creature in the
desk, including a queued step with 1 ms remaining, and a keyboard exit at the pans. These are scripted
inputs with the desk clock held between actions. They show how the mistake can happen, without
measuring how often it happens on a real phone.
