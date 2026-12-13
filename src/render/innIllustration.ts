import type { InnWeather } from "../data/innAtmosphere";
import type { Point, Room } from "../engine/model";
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

function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, edge = outline) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
  c.strokeStyle = edge;
  c.lineWidth = .85;
  c.strokeRect(x, y, w, h);
}

export function coastalView(c: CanvasRenderingContext2D, year: number, weather: InnWeather, time: number) {
  c.save();
  c.beginPath();
  c.rect(909, 66, 49, 480);
  c.clip();
  const [upper, haze, water] = sky[weather];
  const wash = c.createLinearGradient(909, 66, 958, 280);
  wash.addColorStop(0, upper);
  wash.addColorStop(.65, haze);
  wash.addColorStop(1, water);
  c.fillStyle = wash;
  c.fillRect(909, 66, 49, 480);
  if (weather === "clear") oval(c, 944, 113, 12, 15, "#f7e8bc");
  c.fillStyle = weather === "rain" ? "#637569" : "#839181";
  c.beginPath();
  c.moveTo(909, 243);
  c.bezierCurveTo(917, 236, 922, 215, 929, 222);
  c.bezierCurveTo(935, 230, 942, 211, 958, 231);
  c.lineTo(958, 264);
  c.lineTo(909, 260);
  c.closePath();
  c.fill();
  c.fillStyle = water;
  c.fillRect(909, 260, 49, 286);
  for (let i = 0; i < 18; i++) {
    const y = 272 + i * 14 + Math.sin(time * .55 + i) * 2;
    const x = 912 + (i * 13) % 30;
    stroke(c, [[x, y], [x + 13, y - 2], [x + 27, y - 1]], "#e6eee057", .8);
  }
  if (year >= 1979) {
    stroke(c, [[909, 327], [929, 318], [929, 324]], "#655d47b2", 2.7);
    stroke(c, [[928, 321], [928, 346]], "#6c6556aa", 1.1);
  }
  if (weather === "rain") {
    for (let i = 0; i < 25; i++) {
      const y = 70 + (i * 61.7 + time * 83) % 477;
      const x = 911 + (i * 11) % 49;
      stroke(c, [[x, y], [x - 4, y + 12]], "#e8eee994", .8);
    }
  } else if (weather === "overcast") {
    for (let i = 0; i < 5; i++) oval(c, 919 + i * 8, 105 + i * 10, 19, 2.5, "#e8e9df87");
  }
  c.restore();
}

export function windowLight(c: CanvasRenderingContext2D, weather: InnWeather, time: number) {
  for (const x of panes) {
    const glow = c.createLinearGradient(x, 60, x, 112);
    glow.addColorStop(0, weather === "clear" ? "#f7e3a977" : weather === "rain" ? "#bdd5d85e" : "#d6ddd35b");
    glow.addColorStop(1, "#f2ead600");
    c.fillStyle = glow;
    c.beginPath();
    c.moveTo(x, 62);
    c.lineTo(x + 69, 62);
    c.lineTo(x + 54, 113);
    c.lineTo(x - 16, 113);
    c.closePath();
    c.fill();
    if (weather === "clear") {
      stroke(c, [[x + 34, 63], [x + 17, 100]], "#856d4529", 2);
    } else if (weather === "rain") {
      for (let i = 0; i < 5; i++) {
        const dx = i * 11 + ((time * 2 + i) % 6);
        stroke(c, [[x + dx, 65], [x + dx - 4, 79]], "#ecf0d671", .9);
      }
    }
  }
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

export function drawCorrespondence(c: CanvasRenderingContext2D, pos: Point, read: boolean, envelope: boolean) {
  c.save();
  c.translate(pos.x, pos.y);
  c.rotate(envelope ? -.19 : .08);
  oval(c, 2, 8, 19, 5, "#4f402b36");
  const border = read ? "#928167" : "#8a4e3b";
  if (envelope || !read) {
    box(c, -16, -10, 32, 21, read ? "#d6ccb6" : "#f4e7c4", border);
    stroke(c, [[-15,-9],[0,1],[15,-9]], "#a38262", .9);
    stroke(c, [[-15,10],[-6,0]], "#a382627a", .75);
    stroke(c, [[15,10],[6,0]], "#a382627a", .75);
    oval(c, 0, 1, 3.9, 3.6, read ? "#a59374" : "#9e4939");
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
