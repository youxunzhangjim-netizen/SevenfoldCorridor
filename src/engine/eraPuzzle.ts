import { sheetKey, type EraPuzzleLayout, type EraWork, type FixtureLocation, type Point, type Rect, type Sheet, type State, type Text, type Wing } from "./model";

export type EraObjectId = "crank" | "sluice" | "bracket" | "shelf" | "register";
type Fixture = "crank" | "bracket";
type Verb = "take" | "return" | "fit" | "remove" | "read" | "inspect";

export interface EraPuzzleBlock extends Rect {
  id: "flooded-deck" | "fallen-shelf";
}

export interface EraPuzzleObject extends Point {
  id: EraObjectId;
  label: Text;
  action: Text;
  mode: "missing" | "available" | "installed" | "read";
  verb: Verb;
}

const labels: Record<EraObjectId, Text> = {
  crank: ["銅搖柄", "Brass crank"],
  sluice: ["北廊排水閘", "North-drain gate"],
  bracket: ["鐵托角", "Iron bracket"],
  shelf: ["南廊告示架", "South notice shelf"],
  register: ["渡船候客簿", "Ferry register"],
};

const actions: Record<Verb, Text> = {
  take: ["拾起", "Take"],
  return: ["放回", "Put back"],
  fit: ["裝上", "Fit"],
  remove: ["拆下", "Remove"],
  read: ["閱讀", "Read"],
  inspect: ["查看", "Inspect"],
};

const clues: Record<EraObjectId, Text> = {
  crank: ["牆上的掛勾空著。", "The hook on the wall is empty."],
  sluice: ["方軸空著。少了銅搖柄，閘門提不起來。", "The square spindle is bare. The gate needs its brass crank."],
  bracket: ["木板上只留下一道鐵鏽的印子。", "A rust mark is all that remains on the boards."],
  shelf: ["木架往走道傾斜，底下少了一只鐵托角。", "The shelf leans across the walkway. It needs an iron bracket underneath."],
  register: ["濕木蓋住了告示架。", "Wet boards cover the notice shelf."],
};

const taken: Record<Fixture, Text> = {
  crank: ["銅背刻著「北廊用」。帶回舊圖，到北廊的閘口試試。", "“North drain” is scratched into the brass. Take it back to the gate on the older drawing."],
  bracket: ["這是托住告示架的鐵件。舊圖的南廊還留著兩個釘孔。", "It once supported the notice shelf. Two nail holes are still visible in the south veranda on the older drawing."],
};

const fitted: Record<Fixture, Text> = {
  crank: ["閘門升起，水沿石溝流向海岸。新圖的北廊露出了木板。", "The gate lifts. Water runs down the stone channel towards the sea. The boards are clear on the newer drawing."],
  bracket: ["告示架扣緊了牆。在新圖上，南廊的走道也空出來了。", "The shelf holds against the wall. On the newer drawing the south veranda is clear."],
};

const removed: Record<Fixture, Text> = {
  crank: ["閘門落回槽裡。搖柄還在你手上。", "The gate drops shut. You still have the crank."],
  bracket: ["告示架歪了下來。鐵托角收在手裡。", "The shelf tilts. You keep the iron bracket."],
};

const register: Text = [
  "「搭早船的客人，在東廊稍坐。雨傘靠牆放，門前留給下一位。」",
  "“If you’re taking the early boat, wait here on the east veranda. Leave umbrellas against the wall and keep the doorway clear for the next guest.”",
];

function older(sheet: Sheet): boolean {
  return sheetKey(sheet) === "1:0";
}

export function emptyEraWork(): EraWork {
  return { crank: "resting", bracket: "resting", readRegister: false };
}

export function eraPuzzleBlocks(w: Wing, sheet: Sheet, work: EraWork): EraPuzzleBlock[] {
  const layout = w.eraPuzzle;
  if (!layout || older(sheet)) return [];
  const blocks: EraPuzzleBlock[] = [];
  if (work.crank !== "installed") blocks.push({ id: "flooded-deck", ...layout.floodedDeck });
  if (work.bracket !== "installed") blocks.push({ id: "fallen-shelf", ...layout.fallenShelf });
  return blocks;
}

function object(id: EraObjectId, point: Point, mode: EraPuzzleObject["mode"], verb: Verb): EraPuzzleObject {
  return { id, ...point, mode, verb, label: labels[id], action: actions[verb] };
}

function stored(id: Fixture, point: Point, location: FixtureLocation): EraPuzzleObject {
  return location === "resting" ? object(id, point, "available", "take")
    : object(id, point, "missing", location === "carried" ? "return" : "inspect");
}

function station(id: "sluice" | "shelf", point: Point, location: FixtureLocation): EraPuzzleObject {
  return location === "installed" ? object(id, point, "installed", "remove")
    : object(id, point, "missing", location === "carried" ? "fit" : "inspect");
}

function eraObjects(s: State, layout: EraPuzzleLayout): EraPuzzleObject[] {
  const { crank, bracket, readRegister } = s.eraWork;
  if (older(s.sheet)) return [
    station("sluice", layout.sluice, crank),
    station("shelf", layout.shelf, bracket),
  ];
  return [
    stored("crank", layout.crank, crank),
    stored("bracket", layout.sluice, bracket),
    object("register", layout.shelf, bracket !== "installed" ? "missing" : readRegister ? "read" : "available",
      bracket === "installed" ? "read" : "inspect"),
  ];
}

export function eraPuzzleScene(s: State, w: Wing) {
  return {
    objects: w.eraPuzzle ? eraObjects(s, w.eraPuzzle) : [],
    blocks: eraPuzzleBlocks(w, s.sheet, s.eraWork),
  };
}

export function nearbyEraObject(s: State, w: Wing) {
  const layout = w.eraPuzzle;
  if (!layout) return undefined;
  return eraObjects(s, layout)
    .map(item => ({ item, distance: Math.hypot(item.x - s.pos.x, item.y - s.pos.y) }))
    .filter(({ distance }) => distance < 29)
    .sort((a, b) => a.distance - b.distance)[0]?.item;
}

export interface EraInteraction {
  state: State;
  response: Text;
  note?: Text;
}

export function useEraObject(s: State, w: Wing, id: EraObjectId): EraInteraction | undefined {
  if (s.finished) return undefined;
  const item = nearbyEraObject(s, w);
  if (item?.id !== id) return undefined;

  const { verb } = item;
  if (verb === "inspect") return { state: s, response: clues[id] };
  if (id === "register") {
    return {
      state: s.eraWork.readRegister ? s : { ...s, eraWork: { ...s.eraWork, readRegister: true } },
      response: ["候客簿仍在架上。", "The register is still on the shelf."],
      note: register,
    };
  }

  const fixture = id === "sluice" || id === "crank" ? "crank" : "bracket";
  const next: FixtureLocation = verb === "fit" ? "installed" : verb === "return" ? "resting" : "carried";
  const response = verb === "fit" ? fitted[fixture] : verb === "take" ? taken[fixture]
    : verb === "remove" ? removed[fixture] : ["放回原處了。", "Back in its old place."] as const;
  return { state: { ...s, eraWork: { ...s.eraWork, [fixture]: next } }, response };
}

export function eraPuzzleComplete(s: State, w: Wing) {
  return !w.eraPuzzle || (s.eraWork.crank === "installed" && s.eraWork.bracket === "installed" && s.eraWork.readRegister);
}

export function carriedEraParts(s: State, w: Wing): Text[] {
  if (!w.eraPuzzle) return [];
  const fixtures = ["crank", "bracket"] as const;
  return fixtures.filter(id => s.eraWork[id] === "carried").map(id => labels[id]);
}
