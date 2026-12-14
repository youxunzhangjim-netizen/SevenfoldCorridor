import { SEASIDE } from "../src/data/innGrounds";
import { describe, it, expect } from "vitest";
import { WINGS } from "../src/data/wings";
import { crossings, overlaps, roomWalls } from "../src/engine/geometry";
import {
  initial,
  turn,
  move,
  collect,
  complete,
  ready,
  enter,
  solids,
  loadSave,
  pathTo,
  nearest,
} from "../src/engine/game";
import {
  sheetKey,
  WORLD,
  type State,
  type Point,
  type Wing,
} from "../src/engine/model";
function walk(s: State, w: Wing, target: Point) {
  let n = 0;
  while (
    Math.hypot(s.pos.x - target.x, s.pos.y - target.y) > 2.5 &&
    n++ < 3000
  ) {
    const out = move(
      s,
      w,
      { x: target.x - s.pos.x, y: target.y - s.pos.y },
      0.016,
    );
    if (!out.moved)
      throw Error(
        "Blocked at " + JSON.stringify(s.pos) + " to " + JSON.stringify(target),
      );
    s = out.state;
  }
  if (n >= 3000) throw Error("Unreachable waypoint");
  return s;
}
function route(s: State, w: Wing, points: number[][]) {
  for (const [x, y] of points) s = walk(s, w, { x, y });
  return s;
}
function approach(s: State, w: Wing, id: string) {
  const m = w.memories.find((m) => m.id === id)!;
  const path = pathTo(s, w, m);
  expect(path.length).toBeGreaterThan(0);
  for (const point of path) s = walk(s, w, point);
  expect(nearest(s, w)?.id).toBe(id);
  return collect(s, w, id);
}
function loop(s: State, w: Wing, x = 480) {
  s = route(s, w, [
    [x - 82, 400],
    [x - 82, 205],
    [x + 82, 205],
    [x + 82, 400],
    [x - 82, 400],
  ]);
  return s;
}
function finish(s: State, w: Wing) {
  const path = pathTo(s, w, w.goal);
  expect(path.length).toBeGreaterThan(0);
  for (const point of path) s = walk(s, w, point);
  return complete(s, w);
}
describe("continuous ray crossing", () => {
  const branch = WINGS[0].branches[0];
  it("clockwise and reverse have opposite signs", () => {
    expect(
      crossings({ x: 500, y: 420 }, { x: 460, y: 420 }, [branch])[0].delta,
    ).toBe(1);
    expect(
      crossings({ x: 460, y: 420 }, { x: 500, y: 420 }, [branch])[0].delta,
    ).toBe(-1);
  });
  it("does not count the negative ray or tangency", () => {
    expect(crossings({ x: 500, y: 180 }, { x: 460, y: 180 }, [branch])).toEqual(
      [],
    );
    expect(crossings({ x: 480, y: 400 }, { x: 480, y: 450 }, [branch])).toEqual(
      [],
    );
  });
  it("counts shared endpoint exactly once", () => {
    expect(
      crossings({ x: 500, y: 400 }, { x: 480, y: 400 }, [branch]).length +
        crossings({ x: 480, y: 400 }, { x: 460, y: 400 }, [branch]).length,
    ).toBe(1);
  });
  it("rejects non-finite input", () =>
    expect(() =>
      crossings({ x: NaN, y: 0 }, { x: 1, y: 0 }, [branch]),
    ).toThrow());
  it("sorts simultaneous ray hits along motion", () => {
    const hits = crossings(
      { x: 700, y: 420 },
      { x: 300, y: 420 },
      WINGS[2].branches,
    );
    expect(hits.map((h) => h.point.id)).toEqual(["clock", "well"]);
  });
});
describe("paper rules", () => {
  it("two and three summers wrap and reverse", () => {
    expect(turn("cycle2", { b0: 1, b1: 0 }, 0, 1).b0).toBe(0);
    expect(turn("cycle3", { b0: 0, b1: 0 }, 0, -1).b0).toBe(2);
  });
  it("clock and well are independent", () => {
    const a = turn("dual2x2", turn("dual2x2", { b0: 0, b1: 0 }, 0, 1), 1, 1);
    const b = turn("dual2x2", turn("dual2x2", { b0: 0, b1: 0 }, 1, 1), 0, 1);
    expect(a).toEqual(b);
    expect(a).toEqual({ b0: 1, b1: 1 });
  });
  it("founding dawn clamps, reverse leaves it", () => {
    expect(turn("log_spiral", { b0: 4, b1: 0 }, 0, 1).b0).toBe(4);
    expect(turn("log_spiral", { b0: 4, b1: 0 }, 0, -1).b0).toBe(3);
  });
  it("rejects malformed turn", () =>
    expect(() => turn("cycle2", { b0: 0, b1: 0 }, 0, NaN)).toThrow());
});
describe("walls, doors and malformed movement", () => {
  it("room doorway stays open in structural walls", () => {
    const r = WINGS[0].rooms[0];
    expect(
      roomWalls(r, false).some((w) =>
        overlaps({ x: r.door.x + 27, y: r.door.y }, w, 10),
      ),
    ).toBe(false);
  });
  it("large frame does not tunnel through a courtyard", () => {
    let s = initial();
    s.pos = { x: 400, y: 310 };
    for (let i = 0; i < 100; i++)
      s = move(s, WINGS[0], { x: 1, y: 0 }, 10).state;
    expect(s.pos.x).toBeLessThanOrEqual(
      WINGS[0].branches[0].x - 45 - WORLD.radius,
    );
    expect(WINGS[0].walls.some((w) => overlaps(s.pos, w, 10))).toBe(false);
  });
  it("diagonal speed is normalized", () => {
    const s = initial(),
      a = move(s, WINGS[0], { x: 1, y: 0 }, 0.05),
      b = move(s, WINGS[0], { x: 1, y: 1 }, 0.05);
    expect(
      Math.hypot(a.state.pos.x - s.pos.x, a.state.pos.y - s.pos.y),
    ).toBeCloseTo(Math.hypot(b.state.pos.x - s.pos.x, b.state.pos.y - s.pos.y));
  });
  it("negative dt and infinite input rejected", () => {
    expect(() =>
      move(initial(), WINGS[0], { x: Infinity, y: 0 }, 0.01),
    ).toThrow();
    expect(() => move(initial(), WINGS[0], { x: 1, y: 0 }, -1)).toThrow();
  });
  it("all doors stay away from all paper folds", () => {
    for (const w of WINGS)
      for (const r of w.rooms)
        for (const b of w.branches)
          expect(
            b.x < r.door.x - WORLD.radius ||
              b.x > r.door.x + r.door.w + WORLD.radius ||
              r.door.y < b.y,
          ).toBe(true);
  });
  it("blocked target gives no walk route", () =>
    expect(pathTo(initial(), WINGS[0], { x: 480, y: 310 })).toEqual([]));
  it("routes an off-center walker around the fifth wing room corner", () => {
    const w = WINGS[4];
    let s = { ...initial(4), sheet: { b0: 5, b1: 0 }, pos: { x: 309.5, y: 250 } };
    const path = pathTo(s, w, { x: 310, y: 210 });
    expect(path.length).toBeGreaterThan(0);
    for (const p of path) {
      for (let i = 0; i < 60 && Math.hypot(p.x - s.pos.x, p.y - s.pos.y) >= .03; i++) {
        const direction = { x: p.x - s.pos.x, y: p.y - s.pos.y };
        const dt = Math.min(1 / 60, Math.hypot(direction.x, direction.y) / WORLD.speed);
        s = move(s, w, direction, dt).state;
      }
      expect(Math.hypot(p.x - s.pos.x, p.y - s.pos.y)).toBeLessThan(.03);
    }
    expect(s.pos.y).toBeCloseTo(210, 1);
  });
  it("walks from the hall onto the veranda and stops at its rail", () => {
    const w = WINGS[0];
    let s = { ...initial(), pos: { x: 861, y: 310 } };
    for (let i = 0; i < 20; i++) s = move(s, w, { x: 1, y: 0 }, .09).state;
    expect(s.pos.x).toBeGreaterThan(SEASIDE.deck.x);
    expect(s.pos.x).toBeLessThanOrEqual(SEASIDE.rail.x - WORLD.radius);
    expect(s.pos.y).toBe(310);
    expect(s.sheet).toEqual({ b0: 0, b1: 0 });
    expect(pathTo(s, w, { x: 1010, y: 310 })).toEqual([]);
    expect(ready(s, w)).toBe(false);
    for (let i = 0; i < 14; i++) s = move(s, w, { x: -1, y: 0 }, .09).state;
    expect(s.pos.x).toBeLessThan(SEASIDE.threshold.x);
  });
  it("keeps the outside of the veranda, including the shore and end caps, unreachable", () => {
    for (const w of WINGS) {
      let s = { ...initial(), pos: { x: 938, y: 310 } };
      for (let i = 0; i < 26; i++) s = move(s, w, { x: 0, y: 1 }, .09).state;
      expect(s.pos.y).toBeLessThanOrEqual(SEASIDE.caps[1].y - WORLD.radius);
      for (let i = 0; i < 36; i++) s = move(s, w, { x: 0, y: -1 }, .09).state;
      expect(s.pos.y).toBeGreaterThanOrEqual(SEASIDE.caps[0].y + SEASIDE.caps[0].h + WORLD.radius);
    }
  });
  it("cannot collect remotely or finish early", () => {
    const s = initial();
    expect(collect(s, WINGS[0], "copper-key")).toEqual(s);
    expect(complete(s, WINGS[0]).finished).toBe(false);
  });
});
describe("full campaign through movement and interaction", () => {
  it("well: enter 1989, collect key, return to 1999", () => {
    const w = WINGS[0];
    let s = loop(initial(), w);
    expect(sheetKey(s.sheet)).toBe("1:0");
    s = approach(s, w, "copper-key");
    s = route(s, w, [
      [205, 260],
      [398, 260],
      [398, 400],
    ]);
    s = loop(s, w);
    expect(sheetKey(s.sheet)).toBe("0:0");
    s = finish(s, w);
    expect(s.finished).toBe(true);
  });
  it("lantern: winding key precedes festival tag", () => {
    const w = WINGS[1];
    let s = loop(enter(initial(), 1, w), w);
    s = approach(s, w, "wind-key");
    s = route(s, w, [
      [205, 400],
      [398, 400],
    ]);
    s = loop(s, w);
    s = approach(s, w, "festival-tag");
    s = route(s, w, [
      [205, 260],
      [398, 260],
      [398, 400],
    ]);
    s = loop(s, w);
    expect(finish(s, w).finished).toBe(true);
  });
  it("dual hall: rainy 1999 to rainy 1979 to clear 1999", () => {
    const w = WINGS[2];
    let s = enter(initial(), 2, w);
    s = route(s, w, [
      [480, 410],
      [480, 205],
      [650, 205],
      [650, 400],
      [508, 400],
    ]);
    expect(sheetKey(s.sheet)).toBe("0:1");
    s = approach(s, w, "plate");
    s = route(s, w, [
      [205, 400],
      [312, 400],
      [312, 205],
      [452, 205],
      [452, 400],
      [312, 400],
    ]);
    expect(sheetKey(s.sheet)).toBe("1:1");
    s = approach(s, w, "master");
    s = route(s, w, [
      [755, 400],
      [648, 400],
      [648, 205],
      [312, 205],
      [312, 400],
      [648, 400],
    ]);
    expect(sheetKey(s.sheet)).toBe("0:0");
    expect(finish(s, w).finished).toBe(true);
  });
  it("founding dawn requires every decade, not only the final key", () => {
    const w = WINGS[3];
    let s = enter(initial(), 3, w);
    for (const id of ["sea-99", "sea-89", "sea-79", "sea-69", "sea-49"]) {
      s = approach(s, w, id);
      if (id !== "sea-49") s = loop(s, w);
    }
    s = approach(s, w, "nameplate");
    expect(ready({ ...s, notes: [] }, w)).toBe(false);
    expect(finish(s, w).finished).toBe(true);
  });
});
describe("validated local saves", () => {
  const data = () => ({
    version: 1,
    state: initial(),
    lang: "zh",
    sound: true,
    music: true,
  });
  it("roundtrips the known reference", () =>
    expect(loadSave(data(), WINGS).state).toEqual(initial()));
  it("rejects unknown version and impossible sheet", () => {
    expect(() => loadSave({ ...data(), version: 99 }, WINGS)).toThrow();
    const d = data();
    d.state.sheet.b0 = 4;
    expect(() => loadSave(d, WINGS)).toThrow();
  });
  it("rejects wall position, unknown object and false completion", () => {
    const d = data();
    d.state.pos = { x: 480, y: 310 };
    expect(() => loadSave(d, WINGS)).toThrow();
    d.state = initial();
    d.state.items = ["admin"];
    expect(() => loadSave(d, WINGS)).toThrow();
    d.state = initial();
    d.state.finished = true;
    expect(() => loadSave(d, WINGS)).toThrow();
  });
});
