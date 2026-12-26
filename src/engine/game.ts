import { umbrellaStates } from "./umbrella";
import { SEASIDE, inside } from "../data/innGrounds";
import {memoryTurn} from "./memoryOrder";
import { z } from "zod";
import {
  WORLD,
  sheetKey,
  type State,
  type Sheet,
  type Wing,
  type Point,
  type Mode,
  type EraWork,
} from "./model";
import { crossings, overlaps } from "./geometry";
import { emptyEraWork, eraPuzzleBlocks, eraPuzzleComplete, eraPuzzleScene } from "./eraPuzzle";
export function initial(wing = 0): State {
  return {
    wing,
    umbrella: "stand",
    eraWork: emptyEraWork(),
    sheet: { b0: 0, b1: 0 },
    pos: { x: 340, y: 500 },
    items: [],
    notes: [],
    completed: [],
    steps: 0,
    turns: 0,
    seconds: 0,
    finished: false,
  };
}
export function turn(mode: Mode, s: Sheet, axis: 0 | 1, delta: number): Sheet {
  if (!Number.isInteger(delta)) throw new Error("Invalid turn");
  if(mode==="memories")return {b0:memoryTurn(s.b0,axis,delta),b1:0};
  if (mode === "dual2x2")
    return axis === 0
      ? { ...s, b0: (((s.b0 + delta) % 2) + 2) % 2 }
      : { ...s, b1: (((s.b1 + delta) % 2) + 2) % 2 };
  const n = mode === "cycle2" ? 2 : 3;
  return {
    b0:
      mode === "log_spiral"
        ? Math.max(0, Math.min(4, s.b0 + delta))
        : (((s.b0 + delta) % n) + n) % n,
    b1: 0,
  };
}
export function solids(w: Wing, s: Sheet, eraWork: EraWork = emptyEraWork()) {
  return [
    ...w.walls,
    ...eraPuzzleBlocks(w, s, eraWork),
    ...w.rooms.filter((r) => !r.open.includes(sheetKey(s))).map((r) => r.door),
  ];
}
export function move(state: State, w: Wing, direction: Point, dt: number) {
  if (![direction.x, direction.y, dt].every(Number.isFinite) || dt < 0)
    throw new Error("Invalid input");
  const s: State = {
    ...state,
    pos: { ...state.pos },
    sheet: { ...state.sheet },
  };
  let shifted = 0;
  const len = Math.hypot(direction.x, direction.y);
  if (!len || s.finished) return { state: s, moved: 0, shifted };
  const distance = WORLD.speed * Math.min(dt, 0.1),
    n = Math.max(1, Math.ceil(distance / WORLD.maxStep));
  let travelled = 0;
  for (let i = 0; i < n; i++) {
    const dx = ((direction.x / len) * distance) / n,
      dy = ((direction.y / len) * distance) / n;
    for (const d of [
      { x: dx, y: 0 },
      { x: 0, y: dy },
    ]) {
      const next = { x: s.pos.x + d.x, y: s.pos.y + d.y };
      if (solids(w, s.sheet, s.eraWork).some((r) => overlaps(next, r, WORLD.radius)))
        continue;
      let sheet = { ...s.sheet };
      for (const hit of crossings(s.pos, next, w.branches))
        sheet = turn(w.mode, sheet, hit.point.axis, hit.delta);
      if (solids(w, sheet, s.eraWork).some((r) => overlaps(next, r, WORLD.radius)))
        continue;
      if (sheetKey(sheet) !== sheetKey(s.sheet)) {
        shifted++;
        s.turns++;
      }
      s.sheet = sheet;
      travelled += Math.hypot(d.x, d.y);
      s.pos = next;
    }
  }
  s.steps += travelled;
  return { state: s, moved: travelled, shifted };
}
export function nearest(s: State, w: Wing) {
  return w.memories
    .filter(
      (m) =>
        m.sheet === sheetKey(s.sheet) &&
        Math.hypot(m.x - s.pos.x, m.y - s.pos.y) < 43,
    )
    .sort(
      (a, b) =>
        Math.hypot(a.x - s.pos.x, a.y - s.pos.y) -
        Math.hypot(b.x - s.pos.x, b.y - s.pos.y),
    )[0];
}
export function collect(s: State, w: Wing, id: string) {
  const m = nearest(s, w);
  if (!m || m.id !== id || (m.needs && !s.items.includes(m.needs))) return s;
  return {
    ...s,
    notes: [...new Set([...s.notes, id])],
    items: m.item ? [...new Set([...s.items, m.item])] : s.items,
  };
}
export function ready(s: State, w: Wing) {
  return (
    sheetKey(s.sheet) === w.goalSheet &&
    w.goalItems.every((x) => s.items.includes(x)) &&
    w.goalNotes.every((x) => s.notes.includes(x)) &&
    eraPuzzleComplete(s, w)
  );
}
export function complete(s: State, w: Wing) {
  if (!ready(s, w) || Math.hypot(s.pos.x - w.goal.x, s.pos.y - w.goal.y) > 43)
    return s;
  return {
    ...s,
    completed: [...new Set([...s.completed, s.wing])],
    finished: true,
  };
}
export function canEnterWing(s: State, index: number, wings: Wing[]) {
  const wing = wings[index];
  return !!wing && (index === 0 || s.completed.includes(wing.eraPuzzle ? 0 : index - 1));
}
export function enter(s: State, index: number, w: Wing) {
  return {
    ...initial(index),
    pos: { ...w.start },
    completed: s.completed,
    steps: s.steps,
    seconds: s.seconds,
    turns: s.turns,
  };
}
const saveSchema = z.object({
  version: z.literal(1),
  state: z.object({
    umbrella: z.enum(umbrellaStates).default("stand"),
    wing: z.number().int().nonnegative(),
    eraWork: z.object({
      crank: z.enum(["resting", "carried", "installed"]),
      bracket: z.enum(["resting", "carried", "installed"]),
      readRegister: z.boolean(),
    }).strict().default(emptyEraWork),
    sheet: z.object({
      b0: z.number().int().min(0).max(5),
      b1: z.number().int().min(0).max(1),
    }),
    pos: z.object({
      x: z.number().min(0).max(WORLD.w),
      y: z.number().min(0).max(WORLD.h),
    }),
    items: z.array(z.string().max(60)).max(30),
    notes: z.array(z.string().max(60)).max(80),
    completed: z.array(z.number().int().nonnegative()).max(32),
    steps: z.number().min(0).max(1e9),
    turns: z.number().int().min(0).max(1e6),
    seconds: z.number().min(0).max(1e9),
    finished: z.boolean(),
  }),
  lang: z.enum(["zh", "en"]),
  sound: z.boolean(),
  music: z.boolean(),
  attemptHints:z.number().int().min(0).max(3).default(3),
});
export function loadSave(input: unknown, wings: Wing[]) {
  const data = saveSchema.parse(input);
  const s = data.state,
    w = wings[s.wing];
  if (!w || s.completed.some(index => index >= wings.length) || new Set(s.completed).size !== s.completed.length)
    throw new Error("Invalid wing");
  if (w.id !== "well" && s.umbrella !== "stand") throw new Error("Unrelated umbrella record");
  if (w.eraPuzzle && !canEnterWing(s, s.wing, wings)) throw new Error("Veranda is locked");
  if (!w.eraPuzzle && (s.eraWork.crank !== "resting" || s.eraWork.bracket !== "resting" || s.eraWork.readRegister))
    throw new Error("Unrelated repair record");
  const limit = w.mode==="memories"?5:
    w.mode === "cycle2" || w.mode === "dual2x2"
      ? 1
      : w.mode === "cycle3"
        ? 2
        : 4;
  if (s.sheet.b0 > limit || (w.mode !== "dual2x2" && s.sheet.b1 !== 0))
    throw new Error("Invalid paper");
  if (solids(w, s.sheet, s.eraWork).some((r) => overlaps(s.pos, r, WORLD.radius)))
    throw new Error("Invalid position");
  if (
    s.notes.some((id) => !w.memories.some((m) => m.id === id)) ||
    s.items.some((id) => !w.memories.some((m) => m.item === id))
  )
    throw new Error("Unknown memory");
  if (s.finished && !ready(s, w)) throw new Error("Incomplete wing");
  return data;
}
/** A local walkway route. Doors are replanned after each paper turn; no teleporting. */
export function pathTo(s: State, w: Wing, target: Point): Point[] {
  const step = 20,
    cols = Math.ceil(WORLD.w / step),
    rows = Math.ceil(WORLD.h / step);
  const key = (x: number, y: number) => y * cols + x;
  const cell = (p: Point) => ({
    x: Math.floor(p.x / step),
    y: Math.floor(p.y / step),
  });
  const a = cell(s.pos),
    b = cell(target);
  const walls = solids(w, s.sheet, s.eraWork);
  const offsets = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]] as const;
  function waypoint(x: number, y: number): Point {
    const center = { x: x * step + 10, y: y * step + 10 };
    // A tangent grid center can stop an off-center walker on a room corner.
    for (const [dx, dy] of offsets) {
      const p = { x: center.x + dx, y: center.y + dy };
      if (!walls.some((r) => overlaps(p, r, WORLD.radius + 1))) return p;
    }
    return center;
  }
  const free = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= cols || y >= rows) return false;
    const p = waypoint(x, y);
    return !walls.some((r) => overlaps(p, r, WORLD.radius));
  };
  if (!free(b.x, b.y)) return [];
  const preserve =
    // An automatic walk to the hook or a room must stay on the current sheet.
    // Walking around the well manually still advances the year.
    (w.id === "well" && s.umbrella !== "stand" &&
      (target.x > SEASIDE.threshold.x + SEASIDE.threshold.w / 2 ||
        w.rooms.some(room => inside(target, room)))) ||
    (Math.hypot(target.x - w.goal.x, target.y - w.goal.y) < 35 &&
      sheetKey(s.sheet) === w.goalSheet) ||
    eraPuzzleScene(s, w).objects.some((item) => Math.hypot(target.x - item.x, target.y - item.y) < 35) ||
    w.memories.some(
      (m) =>
        m.sheet === sheetKey(s.sheet) &&
        Math.hypot(target.x - m.x, target.y - m.y) < 35,
    );
  const queue = [a],
    visited = new Map<number, number>([[key(a.x, a.y), -1]]);
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i];
    if (c.x === b.x && c.y === b.y) {
      const out: Point[] = [];
      let k = key(c.x, c.y);
      while (visited.get(k) !== -1) {
        out.push(waypoint(k % cols, Math.floor(k / cols)));
        k = visited.get(k)!;
      }
      return out.reverse();
    }
    for (const d of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = c.x + d[0],
        y = c.y + d[1],
        k = key(x, y);
      if (
        !visited.has(k) &&
        free(x, y) &&
        (!preserve ||
          !crossings(
            waypoint(c.x, c.y),
            waypoint(x, y),
            w.branches,
          ).length)
      ) {
        visited.set(k, key(c.x, c.y));
        queue.push({ x, y });
      }
    }
  }
  return [];
}
