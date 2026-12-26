import { z } from "zod";
import { WINGS } from "../data/wings";
import { PERIOD_OBJECTS } from "../data/periodObjects";
import { initial } from "./game";
import { sheetKey, type State } from "./model";
const ids = [
  "umbrella",
  "night",
  ...WINGS.flatMap((w, i) => [
    "clear:" + i,
    "clean:" + i,
    ...w.memories.map((m) => "read:" + w.id + ":" + m.id),
  ]),
  ...PERIOD_OBJECTS.map((p) => "prop:" + p.id),
] as [string, ...string[]];
const schema = z
  .object({
    version: z.literal(1),
    evidence: z
      .array(z.enum(ids))
      .max(ids.length)
      .refine((a) => new Set(a).size === a.length),
  })
  .strict()
  .refine((s) =>
    s.evidence.every(
      (e) =>
        !e.startsWith("clean:") ||
        s.evidence.includes(e.replace("clean:", "clear:")),
    ),
  )
  .refine(
    (s) =>
      !s.evidence.includes("night") ||
      PERIOD_OBJECTS.every((o) => s.evidence.includes("prop:" + o.id)),
    "Night unlock required",
  );
export type Progress = z.infer<typeof schema>;
export const emptyProgress = (): Progress => ({ version: 1, evidence: [] });
export function parseProgress(v: unknown) {
  return v == null ? emptyProgress() : schema.parse(v);
}
export function record(p: Progress, id: string) {
  const s = schema.parse(p);
  if (!ids.includes(id)) throw Error("Unknown achievement evidence");
  if (!s.evidence.includes(id)) s.evidence.push(id);
  return s;
}
export function marks(p: Progress) {
  const has = (s: string) => p.evidence.includes(s);
  return {
    notes: p.evidence.filter((e) => e.startsWith("read:")).length >= 5,
    props: PERIOD_OBJECTS.every((o) => has("prop:" + o.id)),
    clean: WINGS.some((_, i) => has("clean:" + i)),
    letters:
      has("read:memory:mother-letter") && has("read:memory:child-letter"),
    night: has("night"),
    umbrella: has("umbrella"),
  };
}
export const NIGHT_STEPS = [
  ["boots", "0:0"],
  ["radio", "1:0"],
  ["chime", "0:0"],
  ["curtain", "1:0"],
] as const;
export interface NightRun {
  next: number;
}
export function startNight(p: Progress) {
  if (!marks(schema.parse(p)).props) throw Error("Night rounds locked");
  return { run: { next: 0 }, state: initial() };
}
export function visitNight(run: NightRun, id: string, sheet: string): NightRun {
  if (!Number.isInteger(run.next) || run.next < 0 || run.next > 4)
    throw Error("Invalid night round");
  if (run.next === 4) return run;
  const expected = NIGHT_STEPS[run.next];
  return {
    next:
      id === expected[0] && sheet === expected[1]
        ? run.next + 1
        : id === "boots" && sheet === "0:0"
          ? 1
          : 0,
  };
}
export function nightComplete(run: NightRun, s: State) {
  return (
    run.next === 4 &&
    sheetKey(s.sheet) === "0:0" &&
    Math.hypot(s.pos.x - WINGS[0].goal.x, s.pos.y - WINGS[0].goal.y) < 43
  );
}
export const ACHIEVEMENTS = [
  ["umbrella","兩張票根","Two ticket stubs","找出二〇四號房最後退房的客人。","Find out who checked out of Room 204."],
  [
    "notes",
    "字跡猶在",
    "Words remain",
    "讀過五張不同便箋。",
    "Read five different notes.",
  ],
  [
    "props",
    "聽見旅館",
    "The inn’s sounds",
    "親手查看收音機、雨鞋、風鈴和窗簾。",
    "Interact with the radio, boots, chime and curtain.",
  ],
  [
    "clean",
    "不問路",
    "Without directions",
    "不索取提示，完成任一幕。",
    "Clear a wing without requesting a hint.",
  ],
  [
    "letters",
    "兩封家書",
    "Two letters",
    "找到第五幕的兩封家書。",
    "Collect both letters in the fifth wing.",
  ],
  [
    "night",
    "夜巡歸來",
    "Night rounds",
    "依年份和次序巡查四處，再回到一九九九年的東門。",
    "Inspect four objects in the listed years and order, then return to the east exit in 1999.",
  ],
] as const;
export const NIGHT_CLUE = [
  "先看一九九九年的雨鞋，再聽一九八九年的收音機；回到一九九九年碰響風鈴，再去一九八九年拉好窗簾。最後回一九九九年的東門。可隨時在手帳重讀。",
  "Check the boots in 1999, then the radio in 1989. Ring the chime in 1999, then close the curtain in 1989. Return to the east exit in 1999. This list stays in your journal.",
] as const;
