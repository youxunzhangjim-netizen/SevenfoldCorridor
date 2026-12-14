import type { InnWeather } from "../data/innAtmosphere";
import { WORLD, type Point, type Room } from "../engine/model";
import { SEASIDE } from "../data/innGrounds";
import type { InnDetail } from "../data/innDetails";
import type { PERIOD_OBJECTS } from "../data/periodObjects";

const ink = "#4c5041";
const brass = "#aa8555";
const outline = "#695a42";
const panes = [177, 456, 713];
const sky = {
  clear: ["#f4ddb2", "#b1c5b6", "#799895"],
  overcast: ["#d7d8cc", "#abc1ba", "#829693"],
  rain: ["#c0ccc7", "#819e9f", "#5e8185"],
};

function stroke(c: CanvasRenderingContext2D, points: readonly [number, number][], color: string, width = 1) {
  c.beginPath();
  c.moveTo(...points[0]);
  for (const point of points.slice(1)) c.lineTo(...point);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function oval(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}

function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string | CanvasGradient, edge = outline) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
  c.strokeStyle = edge;
  c.lineWidth = .85;
  c.strokeRect(x, y, w, h);
}

export function coastalView(c: CanvasRenderingContext2D, year: number, weather: InnWeather, time: number) {
  const { deck, rail, caps, threshold } = SEASIDE;
  const right = WORLD.w - 3;
  const mist = weather !== "clear";
  c.save();
  c.beginPath();
  c.rect(deck.x, 66, right - deck.x, 480);
  c.clip();

  const [upper, haze, water] = sky[weather];
  const wash = c.createLinearGradient(right - 34, 66, deck.x + 17, 365);
  wash.addColorStop(0, year < 1960 && !mist ? "#f0cc99" : upper);
  wash.addColorStop(.49, haze);
  wash.addColorStop(1, water);
  c.fillStyle = wash;
  c.fillRect(deck.x, 66, right - deck.x, 480);
  const sunY = year < 1960 ? 140 : 113;
  if (!mist) oval(c, right - 19, sunY, 10, 13, "#f5e7b6");
  c.fillStyle = weather === "rain" ? "#637569" : "#839181";
  c.beginPath();
  c.moveTo(deck.x, 244);
  c.bezierCurveTo(deck.x + 24, 230, right - 66, 207, right - 46, 226);
  c.bezierCurveTo(right - 33, 242, right - 23, 207, right, 229);
  c.lineTo(right, 265);
  c.lineTo(deck.x, 260);
  c.closePath();
  c.fill();
  c.fillStyle = water;
  c.fillRect(deck.x, 260, right - deck.x, 286);
  for (let i = 0; i < 22; i++) {
    const y = 269 + i * 12 + Math.sin(time * .55 + i) * 2;
    const x = rail.x + (i * 31) % 53;
    stroke(c, [[x, y], [x + 12, y - 1], [x + 27, y]], "#e6eee063", .85);
  }

  // The cliff path is visible below the actual railing. Playable boards stop at the rail.
  c.fillStyle = weather === "rain" ? "#96998a" : "#b3aa90";
  c.beginPath();
  c.moveTo(deck.x, 123);
  c.lineTo(rail.x + 5, 123);
  c.quadraticCurveTo(rail.x + 11, 153, rail.x + 15, 179);
  c.bezierCurveTo(rail.x + 17, 240, rail.x + 12, 279, rail.x + 16, 311);
  c.bezierCurveTo(rail.x + 25, 389, rail.x + 11, 430, rail.x + 4, 483);
  c.lineTo(deck.x, 483);
  c.closePath();
  c.fill();
  for (let i = 0; i < 12; i++) {
    const y = 189 + 21 * i;
    oval(c, rail.x + 8 + (i % 3) * 2, y, 4 + i % 2, 1.6, i % 2 ? "#8d8b78" : "#c2bda6");
  }
  if (weather === "rain") {
    for (let i = 0; i < 21; i++) {
      const y = 73 + (i * 61.7 + time * 83) % 468;
      const x = rail.x + 4 + (i * 11) % (right - rail.x);
      stroke(c, [[x, y], [x - 4, y + 10]], "#e8eee98a", .8);
    }
  } else if (weather === "overcast") {
    for (let i = 0; i < 5; i++) oval(c, rail.x + i * 9, 105 + i * 7, 20, 2.2, "#e8e9df77");
  }

  c.fillStyle = "#48483e29";
  c.fillRect(deck.x + 3, deck.y + 4, deck.w + 10, deck.h + 7);
  const timber = c.createLinearGradient(deck.x, 0, rail.x, 0);
  timber.addColorStop(0, weather === "rain" ? "#8f8774" : year < 1970 ? "#a48e6b" : "#b6a286");
  timber.addColorStop(.64, weather === "rain" ? "#9ba49a" : "#c5b28f");
  timber.addColorStop(1, weather === "rain" ? "#87938d" : "#aca083");
  box(c, deck.x, deck.y, deck.w, deck.h, timber, "#625a49");
  for (let y = deck.y + 12; y < deck.y + deck.h; y += 16) {
    stroke(c, [[deck.x + 1, y], [rail.x, y]], "#524e3e4a", .9);
    stroke(c, [[deck.x + 2, y + 1.4], [rail.x - 2, y + 1.4]], "#eee9cb44", .65);
  }
  const shadow = c.createLinearGradient(deck.x, 0, deck.x + 39, 0);
  shadow.addColorStop(0, "#343a2b45");
  shadow.addColorStop(1, "#343a2b00");
  c.fillStyle = shadow;
  c.fillRect(deck.x, deck.y, 39, deck.h);
  for (const cap of caps) box(c, cap.x, cap.y, cap.w, cap.h, "#665f4d");
  box(c, rail.x, rail.y, rail.w, rail.h, "#61594a");
  for (let y = rail.y + 6; y < rail.y + rail.h - 1; y += 32)
    box(c, rail.x - 1, y - 3, rail.w + 2, 6, "#88785e");
  box(c, deck.x + 41, deck.y + 19, 25, 35, "#a28c68", "#6a604e");
  stroke(c, [[deck.x + 45, deck.y + 25], [deck.x + 45, deck.y + 48]], "#d0b994", 1.8);
  stroke(c, [[deck.x + 61, deck.y + 25], [deck.x + 61, deck.y + 48]], "#d0b994", 1.8);

  box(c, threshold.x, threshold.y, threshold.w + 14, threshold.h, weather === "rain" ? "#9b927a" : "#dbc296", "#786f56");
  for (const side of [2, threshold.h - 5]) {
    box(c, threshold.x - 2, threshold.y + side, 13, 4, "#615541");
  }
  if (weather === "rain") {
    const fall = time * 13;
    for (let i = 0; i < 7; i++) {
      const x = rail.x - 9 + i % 3 * 3;
      const y = deck.y + 20 + i * 36;
      const ripple = 3 + ((fall + i) % 8);
      stroke(c, [[x, y], [x - 2, y + 8]], "#d8e5db70", .7);
      c.beginPath();
      c.ellipse(x - 3, y + 10, ripple, ripple * .3, 0, 0, Math.PI * 2);
      c.strokeStyle = "#d4e0d94d";
      c.lineWidth = .65;
      c.stroke();
    }
  }
  c.restore();
}

export function windowLight(c: CanvasRenderingContext2D, year: number, weather: InnWeather) {
  c.save();
  c.beginPath();
  c.rect(60, 62, 840, 496);
  c.clip();
  const coldGlow = weather === "rain" ? "#bbd4d998" : "#d6ddd37d";
  const light = weather === "clear" ? year < 1960 ? "#efd2a276" : "#f7dc9f84" : coldGlow;
  const fan = weather === "clear" ? year < 1960 ? -26 : -15 : -10;
  for (const x of panes) {
    const glow = c.createLinearGradient(x, 60, x + fan, 115);
    glow.addColorStop(0, light);
    glow.addColorStop(1, "#f2ead600");
    c.fillStyle = glow;
    c.beginPath();
    c.moveTo(x, 62);
    c.lineTo(x + 69, 62);
    c.lineTo(x + 69 + fan, 115);
    c.lineTo(x + fan, 115);
    c.closePath();
    c.fill();
    if (weather === "clear") stroke(c, [[x + 34, 63], [x + 34 + fan * .8, 110]], "#856d4529", 2);
  }
  const { threshold } = SEASIDE;
  const spill = c.createLinearGradient(900, 0, 844, 0);
  spill.addColorStop(0, light);
  spill.addColorStop(1, "#f2ead600");
  c.fillStyle = spill;
  c.beginPath();
  c.moveTo(900, threshold.y);
  c.lineTo(900, threshold.y + threshold.h);
  c.lineTo(843, threshold.y + threshold.h - 6);
  c.lineTo(843, threshold.y + 15);
  c.closePath();
  c.fill();

  if (weather !== "clear" || year < 1960) {
    const lamp = c.createRadialGradient(795, 367, 3, 795, 367, 48);
    lamp.addColorStop(0, "#dfb77877");
    lamp.addColorStop(1, "#dfb77800");
    c.fillStyle = lamp;
    c.fillRect(747, 319, 96, 96);
    box(c, 791, 364, 8, 6, "#c2a471", "#756749");
  }
  c.restore();
}

export function windowFrames(c: CanvasRenderingContext2D, weather: InnWeather) {
  for (const x of panes) {
    box(c, x, 55, 69, 7, "#70644e", "#40483c");
    box(c, x + 3, 56, 63, 4, sky[weather][1], "#e6dfc4");
    stroke(c, [[x + 34, 55], [x + 34, 63]], "#615840", 2);
  }
  box(c, 901, 172, 7, 88, "#70644e", "#40483c");
  box(c, 902, 176, 4, 80, sky[weather][1], "#e6dfc4");
  stroke(c, [[901, 216], [909, 216]], "#615840", 2);
}

export function drawWellPaving(c: CanvasRenderingContext2D, x: number, y: number, weather: InnWeather) {
  const wet = weather === "rain";
  const stones = wet
    ? ["#a1a69c", "#b0b2a5", "#9ea598", "#b7b9ac"]
    : ["#c8c5b0", "#cfcab7", "#bbb9a8", "#d2cdbc"];
  c.save();
  box(c, x + 1, y + 1, 88, 142, wet ? "#858a7e" : "#9e9b88", "#626a59");
  box(c, x + 5, y + 6, 80, 131, wet ? "#a6aaa0" : "#c2bdab", "#868674");
  const size = 24;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 3; col++) {
      const left = x + 9 + col * size;
      const top = y + 12 + row * size;
      c.fillStyle = stones[(row * 7 + col * 2 + row * col) % stones.length];
      c.fillRect(left + .5, top + .5, size - 1, size - 1);
      stroke(c, [[left + 1.4, top + size - 1], [left + size - 1, top + size - 1]], "#615f503e", .7);
      if ((row + col) % 3 === 0) {
        stroke(c, [[left + 3, top + 17], [left + 8, top + 15], [left + 14, top + 16]], "#edebd55c", .7);
      }
    }
  }
  c.restore();
}

export function drawRoomFurnishings(c: CanvasRenderingContext2D, room: Room, index: number, year: number) {
  c.save();
  c.translate(room.x, room.y);
  const y = 72;
  if (index % 2 === 0) {
    // Tatami table, tea pot, cups and a folded cloth.
    box(c, 19, y - 12, 56, 36, "#aa9471");
    box(c, 22, y - 10, 49, 30, "#bba581");
    stroke(c, [[24, y + 16], [68, y + 16]], "#735f4766");
    oval(c, 41, y + 2, 12, 9, "#6f7559");
    oval(c, 40, y, 4, 3, "#bcb796");
    oval(c, 61, y + 1, 5, 4, "#e9dbb7");
    oval(c, 59, y + 12, 4, 3, "#e9dbb7");
  } else {
    // Woven bedding folded beside a low shelf.
    box(c, 21, y - 17, 44, 44, "#8d7558");
    box(c, 24, y - 13, 38, 33, year < 1970 ? "#c8be9c" : "#b5b7a5");
    stroke(c, [[25, y - 2], [61, y - 2]], "#77745984");
    stroke(c, [[25, y + 8], [61, y + 8]], "#77745984");
    for (let x = 27; x < 61; x += 4) stroke(c, [[x, y + 19], [x, y + 24]], "#a9926d", .7);
  }
  const x = room.w - 58;
  if (year < 1970) {
    box(c, x, y + 5, 34, 31, "#a0875d");
    for (let i = 8; i < 31; i += 6) stroke(c, [[x + i, y + 7], [x + i, y + 34]], "#735e40", .65);
    stroke(c, [[x + 13, y + 10], [x + 21, y + 10]], "#5f503c", 1.8);
  } else {
    box(c, x, y + 8, 37, 25, "#8c7756");
    stroke(c, [[x + 9, y + 9], [x + 9, y + 32]], "#dac999", 2);
    stroke(c, [[x + 27, y + 9], [x + 27, y + 32]], "#dac999", 2);
    stroke(c, [[x + 13, y + 8], [x + 13, y + 4], [x + 23, y + 4], [x + 23, y + 8]], outline, 1.2);
  }
  c.restore();
}

type PropId = typeof PERIOD_OBJECTS[number]["id"];

export function drawPeriodObject(c: CanvasRenderingContext2D, id: PropId, x: number, y: number, sway: number) {
  c.save();
  c.translate(x, y);
  oval(c, 1, 13, 19, 4.5, "#453c2b28");
  if (id === "radio") {
    box(c, -16, -10, 32, 20, "#967b58");
    box(c, -12, -6, 15, 12, "#b39a71");
    for (let i = -9; i < 4; i += 3) stroke(c, [[i, -5], [i, 5]], "#715c44", .75);
    oval(c, 9, 1, 3.7, 3.7, "#598070");
    stroke(c, [[8, -9], [16, -21]], outline, 1.4);
  } else if (id === "boots") {
    for (const side of [-1, 1]) {
      const x = side * 7;
      c.fillStyle = "#57695d";
      c.strokeStyle = ink;
      c.lineWidth = .9;
      c.beginPath();
      c.moveTo(x - 5, -12);
      c.lineTo(x + 3, -12);
      c.quadraticCurveTo(x + 4, 3, x + 10, 4);
      c.quadraticCurveTo(x + 12, 8, x + 8, 10);
      c.lineTo(x - 5, 10);
      c.closePath();
      c.fill();c.stroke();
      stroke(c, [[x - 4, 8], [x + 9, 8]], "#a49c7d", 1.2);
    }
  } else if (id === "chime") {
    stroke(c, [[0, -19], [sway, -6]], ink, .9);
    oval(c, sway, 0, 8, 7, "#b8c9be");
    oval(c, sway, 3, 5.5, 2.1, "#6c8d85");
    stroke(c, [[sway, 3], [sway * 1.5, 14]], outline, .8);
    box(c, sway * 1.5 - 3, 12, 6, 11, "#b07d62");
  } else {
    box(c, -16, -17, 32, 34, "#d4c6a4");
    for (let x = -13; x < 15; x += 6) {
      c.beginPath();c.moveTo(x, -17);
      c.quadraticCurveTo(x + 4 + sway, 0, x + sway, 17);
      c.strokeStyle = "#94805b";c.lineWidth = 1.25;c.stroke();
    }
    stroke(c, [[-19, -19], [19, -19]], "#6b5b42", 2);
  }
  c.restore();
}

export function drawInnDetail(c: CanvasRenderingContext2D, detail: InnDetail, age: number, reduced: boolean) {
  const { id, x, y } = detail;
  c.save();
  c.translate(x, y);
  const active = age >= 0 && age < 3.2;
  const motion = active && !reduced ? Math.min(1, age / .65) : 1;
  if (id === "tea") {
    if (active) {
      for (let i = 0; i < 3; i++) {
        const dx = 4 + i * 3;
        const rise = reduced ? 0 : age * 2;
        c.beginPath();
        c.moveTo(dx, -2 - rise);
        c.bezierCurveTo(dx - 3, -6 - rise, dx + 5, -10 - rise, dx + 1, -15 - rise);
        c.strokeStyle = "#f5e8cfbf";
        c.lineWidth = .95;
        c.stroke();
      }
    }
  } else if (id === "ledger") {
    c.rotate(-.09);
    box(c, -10, -7, 20, 14, active ? "#e4d6b6" : "#746955", "#5f5745");
    stroke(c, [[0, -6], [0, 6]], active ? "#aa9676" : "#bba584", 1);
    if (active) {
      for (let yy = -4; yy < 5; yy += 3) {
        stroke(c, [[-7, yy], [-2, yy]], "#87775897", .6);
        stroke(c, [[3, yy], [7, yy]], "#87775897", .6);
      }
    }
  } else if (id === "well") {
    const dip = active ? -4 * Math.sin(Math.PI * motion) : 0;
    stroke(c, [[-5, -4 + dip], [-4, -10 + dip], [4, -10 + dip], [5, -4 + dip]], "#756448", 1);
    box(c, -6, -5 + dip, 12, 10, active ? "#9ba798" : "#a79069");
    if (active) stroke(c, [[-3, dip], [0, -1 + dip], [3, dip]], "#dddcc1", .9);
  } else if (id === "barrel") {
    oval(c, 1, 8, 11, 3, "#42392931");
    box(c, -8, -9, 16, 18, "#9f8863", "#665b43");
    stroke(c, [[-7, 3], [7, 3]], "#70664d", 1.3);
    oval(c, 0, -8, 8, 4, "#606d65");
    if (active) {
      const t = reduced ? 0 : Math.sin(age * 3);
      oval(c, t, -8, 5, 1.25, "#c3cec0");
      stroke(c, [[4, -6], [9, -12], [12, -10]], "#c9b58c", 1.2);
    }
  }
  c.restore();
}

export function drawCorrespondence(c: CanvasRenderingContext2D, pos: Point, read: boolean, envelope: boolean) {
  c.save();
  c.translate(pos.x, pos.y);
  c.rotate(envelope ? -.19 : .08);
  oval(c, 2, 8, 19, 5, "#4f402b36");
  const border = read ? "#928167" : "#8a4e3b";
  if (!read) {
    box(c, -16, -10, 32, 21, "#f4e7c4", border);
    stroke(c, [[-15,-9],[0,1],[15,-9]], "#a38262", .9);
    stroke(c, [[-15,10],[-6,0]], "#a382627a", .75);
    stroke(c, [[15,10],[6,0]], "#a382627a", .75);
    oval(c, 0, 1, 3.9, 3.6, "#9e4939");
  } else {
    box(c, -14, -11, 28, 22, "#e8dfc8", border);
    for (const [y, length] of [[-6, 17], [-2, 19], [2, 14], [6, 9]]) {
      stroke(c, [[-10, y], [-2, y-.35], [-10+length,y]], "#90816a", .78);
    }
  }
  c.restore();
}

export function drawSurveyor(c: CanvasRenderingContext2D, pos: Point, facing: number, stride: number, moving: boolean) {
  c.save();
  c.translate(pos.x, pos.y);
  oval(c, 2, 7, 13, 7, "#493b2e36");
  c.rotate(facing);
  const step = moving ? Math.sin(stride) * 3 : 0;
  oval(c, -4.4, 9 + step, 3, 5, "#423e36");
  oval(c, 4.4, 9 - step, 3, 5, "#423e36");
  c.beginPath();c.moveTo(-8,-7);
  c.quadraticCurveTo(0,-12,8,-7);
  c.quadraticCurveTo(12,-2,8,7);
  c.quadraticCurveTo(0,11,-8,7);
  c.quadraticCurveTo(-11,0,-8,-7);
  const wool=c.createLinearGradient(-9,-6,9,8);
  wool.addColorStop(0,"#7c8c7f");wool.addColorStop(1,"#4b5c53");
  c.fillStyle=wool;c.fill();c.strokeStyle="#3f493e";c.lineWidth=1.3;c.stroke();
  stroke(c, [[-7,-4],[-5,4]], "#b5bda0", .85);
  stroke(c, [[6,-4],[7,3]], "#a6b09b", .8);
  oval(c, 0, -7, 5.3, 5.9, "#cfbea1");
  oval(c, -.5, -9, 5.8, 4.6, "#6d604b");
  box(c, 7, -1, 6, 11, "#b9986d", "#745d43");
  stroke(c, [[9,1],[11,7]], "#f0dfb8", .6);
  c.restore();
}
