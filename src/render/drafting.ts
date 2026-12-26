import {drawBaked} from '../assets/baked';
import {paperGrain} from './watercolor';
import {onionSkin} from "./onionSkinOverlay";
import {PERIOD_OBJECTS} from "../data/periodObjects";
import {atmosphere} from "../data/innAtmosphere";
import {SEASIDE} from "../data/innGrounds";
import type {InnDetail} from "../data/innDetails";
import { coastalView, SURVEY_PLATE } from "./coastalPlan";
import {umbrellaScene,wellWater, windowLight, windowFrames, drawRoomFurnishings, drawWellPaving, drawPeriodObject, drawInnDetail, drawCorrespondence, drawSurveyor} from "./innIllustration";
import {
  sheetKey,
  tr,
  type State,
  type Wing,
  type Lang,
  type Point,
  type Rect,
} from "../engine/model";
import { ready } from "../engine/game";
import { eraPuzzleScene } from "../engine/eraPuzzle";
import { drawEraPuzzle } from "./eraPuzzleIllustration";
import woodUrl from "../assets/textures/wood_floor.jpg";
import tatamiUrl from "../assets/textures/tatami_mat.jpg";
export class Drafting {
  private ctx: CanvasRenderingContext2D;
  private wood = new Image();
  private tatami = new Image();
  private scale = 1;
  private ox = 0;
  private oy = 0;
  private color = [244, 239, 228];
  zoom = 1;
  graphicsQuality=true;
  previousSheet={b0:0,b1:0};
  activeProp="";
  propTime=0;
  private lastPosition: Point | null = null;
  private facing = 0;
  private stride = 0;
  reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(private canvas: HTMLCanvasElement) {
    const c = canvas.getContext("2d");
    if (!c) throw new Error("Canvas unavailable");
    this.ctx = c;
    this.wood.src = woodUrl;
    this.tatami.src = tatamiUrl;
  }
  world(x: number, y: number) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: (x - r.left - this.ox) / this.scale,
      y: (y - r.top - this.oy) / this.scale,
    };
  }
  private line(
    x: number,
    y: number,
    x2: number,
    y2: number,
    color = "#454941",
    width = 1,
  ) {
    const c = this.ctx;
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.stroke();
  }
  private text(
    text: string,
    x: number,
    y: number,
    size = 15,
    color = "#41483f",
    font = "HotelText",
  ) {
    const c = this.ctx;
    c.fillStyle = color;
    c.font = `${size}px ${font}`;
    c.textAlign = "center";
    c.fillText(text, x, y);
  }
  render(
    s: State,
    w: Wing,
    lang: Lang,
    time: number,
    path: { x: number; y: number }[],
    details: readonly InnDetail[],
    overlay = false,
  ) {
    const c = this.ctx,
      rect = this.canvas.getBoundingClientRect(),
      dpr = Math.min(devicePixelRatio || 1, 2);
    if (
      this.canvas.width !== Math.round(rect.width * dpr) ||
      this.canvas.height !== Math.round(rect.height * dpr)
    ) {
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
    }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, rect.width, rect.height);
    const base = Math.min(rect.width / SURVEY_PLATE.w, rect.height / SURVEY_PLATE.h);
    this.scale = base * this.zoom;
    this.ox = (rect.width - SURVEY_PLATE.w * this.scale) / 2;
    this.oy = (rect.height - SURVEY_PLATE.h * this.scale) / 2;
    if (this.zoom > 1.1) {
      this.ox =
        SURVEY_PLATE.w * this.scale <= rect.width
          ? (rect.width - SURVEY_PLATE.w * this.scale) / 2
          : Math.min(
              0,
              Math.max(
                rect.width - SURVEY_PLATE.w * this.scale,
                rect.width / 2 - s.pos.x * this.scale,
              ),
            );
      this.oy =
        SURVEY_PLATE.h * this.scale <= rect.height
          ? (rect.height - SURVEY_PLATE.h * this.scale) / 2
          : Math.min(
              0,
              Math.max(
                rect.height - SURVEY_PLATE.h * this.scale,
                rect.height / 2 - s.pos.y * this.scale,
              ),
            );
    }
    c.translate(this.ox, this.oy);
    c.scale(this.scale, this.scale);
    const {year, weather} = atmosphere(w.mode, s.sheet);
    const rain = weather === "rain";
    const target = rain
      ? [218, 225, 225]
      : weather === "overcast"
        ? [232, 233, 219]
      : year === 1979
        ? [229, 216, 210]
        : year === 1969
          ? [237, 222, 197]
          : year === 1949
            ? [230, 240, 231]
            : [244, 239, 228];
    this.color = this.color.map(
      (v, i) => v + (target[i] - v) * (this.reduced ? 1 : 0.035),
    );
    c.fillStyle = `rgb(${this.color.join(",")})`;
    c.fillRect(0, 0, SURVEY_PLATE.w, SURVEY_PLATE.h);
    for (let x = 12; x < SURVEY_PLATE.w; x += 16)
      this.line(x, 10, x, SURVEY_PLATE.h - 11, "#5661520b", 0.5);
    for (let y = 12; y < SURVEY_PLATE.h; y += 16)
      this.line(12, y, SURVEY_PLATE.w - 12, y, "#5661520b", 0.5);
    c.fillStyle = year < 1960 ? "#d3bc91"
      : year === 1979 ? "#c6b0a0"
      : rain || weather === "overcast" ? "#c8baa0"
      : "#d9c5a5";
    c.fillRect(60, 62, 840, 496);
    if (this.wood.complete && this.wood.naturalWidth) {
      c.save();
      c.beginPath();
      c.rect(60, 62, 840, 496);
      c.clip();
      c.globalAlpha = 0.22;
      for (let y = 62; y < 558; y += 256)
        for (let x = 60; x < 900; x += 256)
          c.drawImage(this.wood, x, y, 256, 256);
      c.restore();
    }
    for (let x = 60; x < 900; x += 25)
      this.line(x, 62, x, 558, "#8c7c6230", 0.6);
    const weatherTime = this.reduced ? 0 : time;
    coastalView(c, year, weather, weatherTime, this.wood);
    windowLight(c, year, weather);
    for (const [roomIndex, r] of w.rooms.entries()) {
      c.fillStyle = "#c9c8a5";
      c.fillRect(r.x, r.y, r.w, r.h);
      if (this.tatami.complete && this.tatami.naturalWidth) {
        c.save();
        c.globalAlpha = 0.52;
        c.drawImage(this.tatami, r.x, r.y, r.w, r.h);
        c.restore();
      }
      c.save();c.globalAlpha=.20;drawBaked(c,'tatami',r.x+r.w/2,r.y+r.h*.65,Math.min(r.w,r.h)*1.2,false);c.restore();

      for (let i = 1; i < 3; i++)
        this.line(
          r.x + (i * r.w) / 3,
          r.y + 41,
          r.x + (i * r.w) / 3,
          r.y + r.h,
          "#4d5d4b",
          2,
        );
      drawRoomFurnishings(c, r, roomIndex, year);
      this.text(
        tr(r.name, lang),
        r.x + r.w / 2,
        r.y + 27,
        lang === "zh" ? 17 : 15,
      );
      const open = r.open.includes(sheetKey(s.sheet));
      c.fillStyle = open ? "#c5b695" : "#8c6a4f";
      c.fillRect(r.door.x, r.door.y, 54, 6);
      if (!open) {
        for (let x = r.door.x + 4; x < r.door.x + 52; x += 6)
          this.line(x, r.door.y - 2, x, r.door.y + 8, "#f4efdf", 1);
        this.text(
          "×",
          r.door.x + 27,
          r.door.y + (r.y > 300 ? -12 : 26),
          15,
          "#8d3d30",
          "Mono",
        );
      }
    }
    for (const b of w.branches) {
      const x = b.x - 45;
      if (b.kind === "well") {
        drawWellPaving(c, x, 238, weather);
      } else {
        c.fillStyle = "#e5e1d5";
        c.fillRect(x, 238, 90, 144);
        c.save();
        c.beginPath();
        c.rect(x, 238, 90, 144);
        c.clip();
        for (let j = 0; j < 12; j++) {
          c.strokeStyle = "#969b8b50";
          c.lineWidth = 0.7;
          c.beginPath();
          c.ellipse(b.x, 310, 10 + j * 5, 14 + j * 7, 0, 0, Math.PI * 2);
          c.stroke();
        }
        c.restore();
        c.strokeStyle = "#606855";
        c.lineWidth = 2;
        c.strokeRect(x, 238, 90, 144);
      }
      c.setLineDash([3, 6]);
      this.line(b.x, 383, b.x, 557, "#81776155", 0.65);
      c.setLineDash([]);
      const propSize = 116;
      if (drawBaked(c, b.kind, b.x, b.y, propSize, this.graphicsQuality)) {
        if (b.kind === 'well') {
          const sinceDraw = this.activeProp === 'well' ? time - this.propTime : -1;
          wellWater(c, b, propSize, weatherTime, sinceDraw, rain, this.reduced);
        }
        this.text(tr(b.label,lang),b.x,b.y+63,12);
        continue;
      }
      if (b.kind === "well") {
        c.fillStyle = "#a5a998";
        c.beginPath();
        c.arc(b.x, 310, 29, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "#565f53";
        c.lineWidth = 2;
        c.stroke();
        c.fillStyle = "#3f4c49";
        c.beginPath();
        c.arc(b.x, 310, 21, 0, Math.PI * 2);
        c.fill();
        this.line(b.x - 34, 287, b.x + 34, 287, "#71593e", 6);
        this.line(b.x, 287, b.x, 313, "#b29769", 1.5);
      } else if (b.kind === "clock") {
        c.fillStyle = "#5c4939";
        c.fillRect(b.x - 16, 276, 32, 69);
        c.fillStyle = "#ede5ce";
        c.beginPath();
        c.arc(b.x, 293, 12, 0, Math.PI * 2);
        c.fill();
        this.line(b.x, 293, b.x, 284, "#4b473c", 1.3);
        this.line(b.x, 293, b.x + 7, 295, "#4b473c", 1.3);
        const dx = this.reduced ? 0 : Math.sin(time * 2.8) * 6;
        this.line(b.x, 310, b.x + dx, 333, "#bb9554", 2);
        c.fillStyle = "#bb9554";
        c.beginPath();
        c.arc(b.x + dx, 334, 4, 0, Math.PI * 2);
        c.fill();
      } else if (b.kind === "lantern") {
        c.fillStyle = "#888d7c";
        c.fillRect(b.x - 7, 301, 14, 39);
        c.fillRect(b.x - 21, 337, 42, 6);
        c.fillRect(b.x - 18, 283, 36, 24);
        c.beginPath();
        c.moveTo(b.x - 28, 283);
        c.lineTo(b.x, 265);
        c.lineTo(b.x + 28, 283);
        c.fill();
        c.fillStyle = year === 1979 ? "#d2a353" : "#d6d2bc";
        c.fillRect(b.x - 10, 286, 20, 16);
      } else {
        c.fillStyle = "#8b6744";
        c.fillRect(b.x - 16, 278, 32, 67);
        for (let i = 0; i < 4; i++)
          this.line(b.x - 11 + i * 7, 280, b.x - 9 + i * 7, 344, "#c7a477", 1);
        c.strokeStyle = "#4c4639";
        c.strokeRect(b.x - 16, 278, 32, 67);
      }
      this.text(tr(b.label, lang), b.x, 365, 14);
    }
    c.fillStyle = "#343c37";
    for (const wall of w.walls) {
      if (wall === SEASIDE.rail || SEASIDE.caps.some(cap => cap === wall)
        || w.branches.some((b) => wall.x === b.x - 45 && wall.y === 238))
        continue;
      c.fillRect(wall.x, wall.y, wall.w, wall.h);
      c.fillStyle = "#fcf7ea";
      if (wall.w > 20) c.fillRect(wall.x + 2, wall.y + 3, wall.w - 4, 1);
      c.fillStyle = "#343c37";
    }
    windowFrames(c, weather);
    // Drawing dimensions and room openings share the same geometry as collision.
    this.line(60, 38, 900, 38, "#7c8071", 0.7);
    for (const x of [60, 300, 480, 660, 900]) {
      this.line(x, 33, x, 43, "#7c8071", 0.7);
      this.text(String(x === 60 ? 0 : x - 60), x, 29, 10, "#727767", "Mono");
    }
    // Hide the entire cartouche or ruler as it leaves the magnified map.
    const fits = (left:number, right:number) =>
      left * this.scale + this.ox >= 4 && right * this.scale + this.ox <= rect.width - 4;
    if (fits(388,572)) this.text("SHIOMI-SO  /  " + String(year), 480, 592, 13, "#666e60", "Mono");
    if (fits(19,37)) {
      this.text("N", 28, 82, 13, "#565d50", "Mono");
      this.line(28, 88, 28, 116);
      this.line(24, 94, 28, 88);
      this.line(32, 94, 28, 88);
    }
    if (fits(65,167)) {
      this.line(66, 587, 166, 587);
      this.line(66, 583, 66, 591);
      this.line(166, 583, 166, 591);
      this.text("5 m", 116, 605, 11, "#65705f", "Mono");
    }
    for (const m of w.memories.filter((m) => m.sheet === sheetKey(s.sheet))) {
      drawCorrespondence(c, m, s.notes.includes(m.id), Boolean(m.item));
    }
    const goalInk = ready(s, w) ? "#a64531" : "#687467";
    if (w.goal.x > 800) {
      // The survey mark leads to the actual sill instead of depicting a second door.
      this.line(886, w.goal.y - 12, 886, w.goal.y + 12, goalInk, 1.4);
      this.line(894, w.goal.y - 18, 894, w.goal.y + 18, goalInk, 1.9);
      this.text(tr(w.goalName, lang), w.goal.x - 7, w.goal.y + 34, 13);
    } else {
      c.strokeStyle = goalInk;
      c.lineWidth = 2;
      c.strokeRect(w.goal.x - 17, w.goal.y - 20, 34, 36);
      this.line(w.goal.x, w.goal.y - 13, w.goal.x, w.goal.y + 10, goalInk, 1);
      this.text(tr(w.goalName, lang), w.goal.x, w.goal.y + 37, 13);
    }
    if (path.length) {
      c.setLineDash([2, 5]);
      c.strokeStyle = "#a7483b88";
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(s.pos.x, s.pos.y);
      for (const v of path) c.lineTo(v.x, v.y);
      c.stroke();
      c.setLineDash([]);
    }
    if (overlay) onionSkin(c,w,this.previousSheet);
    for (const prop of PERIOD_OBJECTS) {
      const active = this.activeProp === prop.id && time - this.propTime < 2;
      const sway = active && !this.reduced ? Math.sin((time-this.propTime)*12)*4 : 0;
      drawPeriodObject(c, prop.id, prop.x, prop.y, sway);
    }
    for (const detail of details) {
      drawInnDetail(c, detail, this.activeProp === detail.id ? time - this.propTime : -1, this.reduced);
    }
    drawEraPuzzle(c, eraPuzzleScene(s, w));
    let moving = false;
    if (this.lastPosition) {
      const dx = s.pos.x - this.lastPosition.x, dy = s.pos.y - this.lastPosition.y;
      const distance = Math.hypot(dx, dy);
      if (distance > .045 && distance < 12) {
        this.facing = Math.atan2(dy, dx) + Math.PI / 2;
        this.stride = (this.stride + distance * .44) % (Math.PI * 2);
        moving = !this.reduced;
      }
    }
    this.lastPosition = { ...s.pos };
    umbrellaScene(c, s, details, weatherTime);
    drawSurveyor(c, s.pos, this.facing, this.stride, moving);
    if (year === 1979) {
      for (let i = 0; i < 7; i++) {
        const x = 363 + i * 37;
        this.line(x, 65, x, 76, "#695847", 0.7);
        c.fillStyle = "#ad543e";
        c.beginPath();
        c.ellipse(x, 82, 6, 9, 0, 0, Math.PI * 2);
        c.fill();
        this.line(x, 91, x, 96, "#9a5d3d", 0.5);
      }
    }
    if(this.graphicsQuality)paperGrain(c,SURVEY_PLATE.w,SURVEY_PLATE.h);
  }
}
