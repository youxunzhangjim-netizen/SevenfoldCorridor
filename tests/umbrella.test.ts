import { describe, expect, it } from "vitest";
import { WINGS } from "../src/data/wings";
import { furnishings, type DetailId } from "../src/data/innDetails";
import { initial, enter, loadSave, ready } from "../src/engine/game";
import {
  leftAtRail,
  umbrellaJournal,
  umbrellaReaction,
  type UmbrellaState,
} from "../src/engine/umbrella";
import { innMix } from "../src/audio/mix";
import { emptyProgress, record, marks } from "../src/engine/achievements";

const hall = WINGS[0],
  details = furnishings(hall);
const at = (id: DetailId) => details.find((f) => f.id === id)!;
const action = (id: DetailId, b0: number, umbrella: UmbrellaState) =>
  umbrellaReaction(
    { ...initial(), pos: at(id), sheet: { b0, b1: 0 }, umbrella },
    hall,
    details,
  )!;
const frame = { version: 1, lang: "en", music: true, sound: true };
describe("The ferry umbrella", () => {
  it("changes what the surveyor finds and allows the past to be undone", () => {
    const borrowed = action("stand", 1, "stand");
    expect(borrowed.next).toBe("carried");
    expect(action("stand", 1, borrowed.next).next).toBe("stand");
    expect(action("rail", 0, borrowed.next).next).toBe("carried");
    const hung = action("rail", 1, borrowed.next);
    expect(hung.next).toBe("hung");
    expect(action("ledger", 0, hung.next)).toBeUndefined();
    const stubs = action("rail", 0, hung.next);
    expect(stubs.next).toBe("tickets");
    expect(stubs.page?.[0]).toContain("票根");
    expect(action("ledger", 1, stubs.next)).toBeUndefined();
    const guest = action("ledger", 0, stubs.next);
    expect(guest.next).toBe("signed");
    expect(action("rail", 0, guest.next).next).toBe("signed");
    expect(umbrellaJournal(guest.next)).toHaveLength(2);
    const undone = action("rail", 1, guest.next);
    expect(undone.next).toBe("carried");
    expect(leftAtRail(undone.next)).toBe(false);
    expect(action("ledger", 0, undone.next)).toBeUndefined();
    expect(marks(record(emptyProgress(), "umbrella")).umbrella).toBe(true);
  });
  it("does not grant a key, block the main ending or cross walls", () => {
    const s = { ...initial(), umbrella: "signed" as const };
    expect(ready(s, hall)).toBe(false);
    expect(ready({ ...initial(), items: ["copper"] }, hall)).toBe(true);
    expect(enter(s, 1, WINGS[1]).umbrella).toBe("stand");
    expect(umbrellaReaction(s, hall, details)).toBeUndefined();
    expect(
      umbrellaReaction(
        { ...s, pos: at("rail"), finished: true },
        hall,
        details,
      ),
    ).toBeUndefined();
    expect(
      umbrellaReaction({ ...s, pos: at("stand") }, WINGS[1], details),
    ).toBeUndefined();
    expect(action("stand", 0, "stand").next).toBe("stand");
    expect(action("tea", 1, "stand").next).toBe("stand");
  });
  it("loads old saves and validates progress on resume", () => {
    const state = { ...initial(), umbrella: "tickets" };
    expect(loadSave({ ...frame, state }, WINGS).state.umbrella).toBe("tickets");
    expect(
      loadSave({ ...frame, state: { ...state, umbrella: undefined } }, WINGS)
        .state.umbrella,
    ).toBe("stand");
    for (const bad of [
      { ...state, wing: 1 },
      { ...state, umbrella: "bad" },
      { ...state, umbrella: 2 },
    ]) {
      expect(() => loadSave({ ...frame, state: bad }, WINGS)).toThrow();
    }
  });
  it("muffles the shore in rooms without turning up rain or changing the score", () => {
    const sound = (e: number) => innMix("rain", 1989, false, false, e);
    expect(sound(-1).levels.sea).toBeLessThan(sound(0).levels.sea);
    expect(sound(1).levels.sea).toBe(
      innMix("rain", 1989, false, true).levels.sea,
    );
    expect(sound(-1).levels.piano).toBe(sound(1).levels.piano);
    expect(sound(NaN)).toEqual(sound(0));
    expect(sound(10)).toEqual(sound(1));
  });
});
