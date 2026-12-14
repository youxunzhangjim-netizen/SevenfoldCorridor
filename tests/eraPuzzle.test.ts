import { describe, expect, it } from "vitest";
import { WINGS } from "../src/data/wings";
import { eraPuzzleScene, useEraObject, type EraObjectId } from "../src/engine/eraPuzzle";
import { canEnterWing, complete, enter, initial, loadSave, move, pathTo, ready } from "../src/engine/game";
import type { Point, State } from "../src/engine/model";

const index = WINGS.findIndex(w => w.id === "veranda");
const wing = WINGS[index];
const layout = wing.eraPuzzle!;
const newer = { b0: 0, b1: 0 };
const older = { b0: 1, b1: 0 };
const untouched = enter({ ...initial(), completed: [0] }, index, wing);

function handle(s: State, id: EraObjectId, pos: Point, sheet = s.sheet) {
  const result = useEraObject({ ...s, pos, sheet }, wing, id);
  if (!result) throw Error("Expected a nearby repair object");
  return result.state;
}

function forward(s: State, direction: Point) {
  let current = s;
  for (let i = 0; i < 12; i++) current = move(current, wing, direction, 0.08).state;
  return current;
}

const save = (state: object) => ({
  version: 1,
  state,
  lang: "en",
  sound: true,
  music: true,
});

describe("east veranda workshop", () => {
  it("unlocks alongside the second main chapter and keeps the original last wing separate", () => {
    expect(canEnterWing(initial(), index, WINGS)).toBe(false);
    expect(canEnterWing(untouched, index, WINGS)).toBe(true);
    expect(canEnterWing(untouched, 1, WINGS)).toBe(true);
    expect(canEnterWing(untouched, 2, WINGS)).toBe(false);
    expect(WINGS.at(-2)?.id).toBe("memory");
  });

  it("fits a part from the later sheet, opening the earlier gate and the later northern walkway", () => {
    const start = { ...untouched, pos: layout.crank };
    expect(pathTo(start, wing, layout.sluice)).toEqual([]);
    expect(forward(start, { x: 0, y: -1 }).pos.y).toBeGreaterThan(layout.floodedDeck.y + layout.floodedDeck.h);
    expect(useEraObject(start, wing, "sluice")).toBeUndefined();
    const carried = handle(start, "crank", layout.crank);
    expect(carried.eraWork.crank).toBe("carried");
    expect(eraPuzzleScene(carried, wing).blocks.map(x => x.id)).toContain("flooded-deck");

    const repaired = handle(carried, "sluice", layout.sluice, older);
    expect(repaired.eraWork.crank).toBe("installed");
    const returnToNewer = { ...repaired, sheet: newer, pos: layout.crank };
    expect(eraPuzzleScene(returnToNewer, wing).blocks.map(x => x.id)).toEqual(["fallen-shelf"]);
    expect(pathTo(returnToNewer, wing, layout.sluice).length).toBeGreaterThan(0);
    expect(forward(returnToNewer, { x: 0, y: -1 }).pos.y).toBeLessThan(layout.floodedDeck.y);

    const lifted = handle(repaired, "sluice", layout.sluice, older);
    expect(lifted.eraWork.crank).toBe("carried");
    expect(eraPuzzleScene({ ...lifted, sheet: newer }, wing).blocks.map(x => x.id)).toContain("flooded-deck");
    const putBack = handle(lifted, "crank", layout.crank, newer);
    expect(putBack.eraWork.crank).toBe("resting");
  });

  it("uses the later fitting to restore the old shelf and requires both repairs for the new survey", () => {
    const crank = handle(untouched, "crank", layout.crank);
    const drain = handle(crank, "sluice", layout.sluice, older);
    const bracket = handle(drain, "bracket", layout.sluice, newer);
    const parked = handle(bracket, "bracket", layout.sluice, newer);
    expect(parked.eraWork.bracket).toBe("resting");
    const recovered = handle(parked, "bracket", layout.sluice, newer);
    const shelf = handle(recovered, "shelf", layout.shelf, older);
    expect(shelf.eraWork.bracket).toBe("installed");
    const dry = { ...shelf, sheet: newer, pos: layout.crank };
    expect(eraPuzzleScene(dry, wing).blocks).toEqual([]);
    expect(pathTo(dry, wing, layout.shelf).length).toBeGreaterThan(0);
    expect(forward(dry, { x: 0, y: 1 }).pos.y).toBeGreaterThan(layout.fallenShelf.y + layout.fallenShelf.h);
    expect(ready(dry, wing)).toBe(false);
    const studied = handle(dry, "register", layout.shelf);
    expect(studied.eraWork.readRegister).toBe(true);
    const withdrawn = handle(studied, "shelf", layout.shelf, older);
    expect(ready({ ...withdrawn, sheet: newer }, wing)).toBe(false);
    expect(eraPuzzleScene({ ...withdrawn, sheet: newer }, wing).blocks.map(x => x.id)).toEqual(["fallen-shelf"]);
    const shelfAgain = handle(withdrawn, "shelf", layout.shelf, older);
    const end = complete({ ...shelfAgain, pos: wing.goal, sheet: newer }, wing);
    expect(end.finished).toBe(true);
    expect(end.completed).toEqual([0, index]);
  });

  it("migrates original v1 saves, restores half-built repairs and rejects closed-path saves", () => {
    const { eraWork: unused, ...oldState } = initial(4);
    expect(unused.readRegister).toBe(false);
    expect(loadSave(save(oldState), WINGS).state).toEqual(initial(4));

    const carried = handle(untouched, "crank", layout.crank);
    expect(loadSave(save(carried), WINGS).state).toEqual(carried);
    expect(() => loadSave(save({ ...carried, completed: [] }), WINGS)).toThrow("Veranda is locked");
    expect(() => loadSave(save({ ...carried, pos: { x: 946, y: 250 } }), WINGS)).toThrow("Invalid position");
    expect(() => loadSave(save({ ...carried, wing: 4 }), WINGS)).toThrow("Unrelated repair record");
    expect(() => loadSave(save({ ...carried, eraWork: { crank: "copied", bracket: "resting", readRegister: false } }), WINGS)).toThrow();
  });
});
