import { sheetKey, type Point, type Room, type State, type Text, type Wing } from "../engine/model";
import { inside, SEASIDE } from "./innGrounds";

export type DetailId = "stand" | "tea" | "well" | "ledger" | "barrel" | "rail";

const detailWords: Record<DetailId, { label: Text; action: Text; response: Text }> = {
  stand: {
    label: ["傘架", "Umbrella stand"],
    action: ["查看", "Inspect"],
    response: ["架子上有一圈鏽。","A ring of rust marks the stand."],
  },
  tea: {
    label: ["茶壺", "Teapot"],
    action: ["沖茶", "Brew tea"],
    response: ["茶葉沉進杯底，熱氣從杯口冒出。", "The leaves settle. Steam curls above the cup."],
  },
  well: {
    label: ["汲水桶", "Well bucket"],
    action: ["打水", "Draw water"],
    response: ["井繩蹭過木輪，一桶涼水提了上來。", "The rope rasps over the pulley. Up comes a bucket of cold water."],
  },
  ledger: {
    label: ["旅客簿", "Guest book"],
    action: ["翻看", "Turn a page"],
    response: ["墨水暈開了，還讀得出兩個名字。", "The ink has run, but two names are still legible."],
  },
  barrel: {
    label: ["接雨桶", "Rain barrel"],
    action: ["舀水", "Scoop water"],
    response: ["一瓢水映著簷角，水面很快又平了。", "The dipper catches the reflection of the eaves. The water settles again."],
  },
  rail: {
    label: ["海側欄杆", "Seaward railing"],
    action: ["遠望", "Look out"],
    response: ["欄杆下是石岸，海浪在坡腳散開。", "The seawall drops below the railing. Waves spread out at its foot."],
  },
};

export interface InnDetail extends Point {
  id: DetailId;
  label: Text;
  action: Text;
  response: Text;
  wallRoom?: Room;
}

export function furnishings(w: Wing): InnDetail[] {
  const [ , upstairs, teaRoom ] = w.rooms;
  const full = (id: DetailId, p: Point, wallRoom?: Room): InnDetail => ({ id, ...detailWords[id], ...p, wallRoom });
  const { deck } = SEASIDE;
  return [
    ...(w.id === "well" ? [full("stand", {x: teaRoom.x + 149, y: teaRoom.y + 75}, teaRoom)] : []),
    full("tea", { x: teaRoom.x + 46, y: teaRoom.y + 74 }, teaRoom),
    full("ledger", { x: upstairs.x + 94, y: upstairs.y + 81 }, upstairs),
    ...w.branches
      .filter(branch => branch.kind === "well")
      .map(branch => full("well", { x: branch.x - 21, y: branch.y + 93 })),
    ...(w.eraPuzzle ? [] : [full("barrel", { x: deck.x + 22, y: deck.y + 38 })]),
    full("rail", { x: deck.x + 60, y: deck.y + 135 }),
  ];
}

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function nearbyFurnishing(s: State, details: readonly InnDetail[]) {
  return details
    .filter(d => distance(d, s.pos) < 31 && (d.id !== "barrel" || inside(s.pos, SEASIDE.deck)) && (!d.wallRoom || inside(s.pos, d.wallRoom)))
    .sort((a, b) => distance(a, s.pos) - distance(b, s.pos))[0];
}

export function nearbyClosedDoor(s: State, w: Wing) {
  const key = sheetKey(s.sheet);
  return w.rooms.find(room =>
    !room.open.includes(key) && distance(s.pos, {
      x: room.door.x + room.door.w / 2,
      y: room.door.y + room.door.h / 2,
    }) < 36,
  );
}
