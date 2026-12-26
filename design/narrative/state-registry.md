# Integration state registry

A fifth wing composes actual well and clock crossings over six arrangements. The two orders open different rooms; both letters and the original page are required at the exit. Tab holds the previous sheet overlay only while the canvas owns focus; the touch button toggles it. The four period props produce local reactions. Wooden footsteps and bell impacts are verified CC0 Kenney samples. The drawing fills the viewport and field details unfold on demand.

| State | Type | Writer | Reader | Consequence |
|---|---|---|---|---|
| sheet.b0 | 0..5 in memory wing | memoryTurn via crossings | room locks, notes, exit | Six reachable arrangements; inverse loops restore them |
| mother-letter, child-letter | known item IDs | collect at each room | final exit | Both physically collected letters required |
| previousSheet | last sheet snapshot | real movement crossing | onion overlay | Runtime orientation aid, not progression |
| activeProp, propTime | visual ID/timestamp | close-range E/touch | prop animation/audio | No rewards or hidden state |


## Replay records and optional play — 2026-12-08

Five journal records follow five distinct notes, all four distinct period objects, an unhinted wing clear, both fifth-wing letters and completed night rounds. The four objects unlock a separate route: boots in 1999, radio in 1989, chime in 1999, curtain in 1989, then the east exit in 1999. Overlay and extra hints are disabled, but the exact route remains inspectable in the journal. Campaign state and hint count are restored.

Progress uses a versioned, bounded Zod-validated local record (`sevenfold.progress.v1`). Repeated evidence is idempotent; malformed records are retained until explicit recovery. Existing campaign saves migrate without inventing skill achievements. No remote service or new permanent HUD button is introduced. Paired Traditional Chinese/English conditions state the exact predicates. Optional play reuses the existing inn rooms, paper map and period-object sounds.

Checks: deterministic achievement tests cover thresholds, repeats, malformed saves and locked invocation. `scripts/check-achievements.mjs` exercises earning, reload, actual optional controls and a mobile journal. The full verification harness includes this check alongside the existing campaign, assets, offline and safety checks.

## The red umbrella · 2026-12-27

In the courtyard wing the 1989 stand and the east railing share one umbrella. The 1999 survey book can identify the guests only after the player has inspected the mended canopy. The tea table offers a clue without setting a gate.

| Persisted value | Cause | Visible consequence |
| --- | --- | --- |
| stand | New or legacy save, or return to the stand | An open umbrella in the rainy lounge |
| carried | Take from stand or retrieve from hook in 1989 | Current field notes about the handle, no umbrella in 1999 |
| hung | Leave the umbrella on the brass hook in 1989 | A patch and two stubs appear in 1999 |
| tickets | Undo the strap in 1999 | Ticket dates and a reference to the guest book |
| signed | Compare the page in the survey room | Photo on returning the key and a permanent journal achievement |

Taking the umbrella off the railing in 1989 retracts its present-day evidence, including the alternate closing. The earned achievement persists separately. Night rounds and the drainage workshop do not participate. Returning the key still works without this story.
