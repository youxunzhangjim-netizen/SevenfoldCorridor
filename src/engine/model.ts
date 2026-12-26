import type { UmbrellaState } from "./umbrella";
export type Lang = "zh" | "en";
export type Text = readonly [string, string];
export type Mode = "cycle2" | "cycle3" | "dual2x2" | "log_spiral" | "memories";
export interface Point {
  x: number;
  y: number;
}
export interface Rect extends Point {
  w: number;
  h: number;
}
export interface Sheet {
  b0: number;
  b1: number;
}
export interface Branch extends Point {
  id: string;
  kind: "well" | "lantern" | "clock" | "pillar";
  label: Text;
  axis: 0 | 1;
  angle: number;
}
export interface Room extends Rect {
  id: string;
  name: Text;
  door: Rect;
  open: readonly string[];
  description: Text;
}
export interface Memory extends Point {
  id: string;
  name: Text;
  body: Text;
  sheet: string;
  item?: string;
  needs?: string;
  room?: string;
}
export type FixtureLocation = "resting" | "carried" | "installed";
export interface EraWork {
  crank: FixtureLocation;
  bracket: FixtureLocation;
  readRegister: boolean;
}
export interface EraPuzzleLayout {
  crank: Point;
  sluice: Point;
  shelf: Point;
  floodedDeck: Rect;
  fallenShelf: Rect;
}
export interface Wing {
  eraPuzzle?: EraPuzzleLayout;
  id: string;
  title: Text;
  subtitle: Text;
  intro: Text;
  mode: Mode;
  start: Point;
  branches: Branch[];
  rooms: Room[];
  walls: Rect[];
  memories: Memory[];
  goal: Point;
  goalSheet: string;
  goalItems: string[];
  goalNotes: string[];
  goalName: Text;
  hints: Text[];
}
export interface State {
  umbrella: UmbrellaState;
  eraWork: EraWork;
  wing: number;
  sheet: Sheet;
  pos: Point;
  items: string[];
  notes: string[];
  completed: number[];
  steps: number;
  turns: number;
  seconds: number;
  finished: boolean;
}
export const WORLD = {
  w: 1040,
  h: 620,
  radius: 10,
  speed: 124,
  maxStep: 3,
} as const;
export const tr = (s: Text, l: Lang) => s[l === "zh" ? 0 : 1];
export function sheetKey(s: Sheet) {
  return `${s.b0}:${s.b1}`;
}
export function era(mode: Mode, s: Sheet) {
  return mode === "memories" ? [1999,1979,1989,1969,1949,1959][s.b0] : mode === "dual2x2"
    ? [1999, 1979][s.b0]
    : [1999, 1989, 1979, 1969, 1949][s.b0];
}
export function rainy(mode: Mode, s: Sheet) {
  return mode === "dual2x2" ? s.b1 === 1 : s.b0 === 1;
}
