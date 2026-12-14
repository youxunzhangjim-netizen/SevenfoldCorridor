import type { Point, Rect } from "../engine/model";

export const SEASIDE = {
  threshold: { x: 900, y: 274, w: 8, h: 72 },
  deck: { x: 908, y: 174, w: 76, h: 272 },
  rail: { x: 984, y: 174, w: 6, h: 272 },
  caps: [
    { x: 908, y: 174, w: 76, h: 7 },
    { x: 908, y: 439, w: 76, h: 7 },
  ],
} as const satisfies { threshold: Rect; deck: Rect; rail: Rect; caps: readonly Rect[] };

export function inside(p: Point, tile: Rect) {
  return p.x >= tile.x && p.x < tile.x + tile.w && p.y >= tile.y && p.y < tile.y + tile.h;
}

export function onVeranda(p: Point) {
  return inside(p, SEASIDE.deck);
}
