import type { InnWeather } from "../data/innAtmosphere";
import { SEASIDE } from "../data/innGrounds";
import { WORLD } from "../engine/model";

export const SURVEY_PLATE = { w: 1168, h: WORLD.h } as const;

const top = 54;
const bottom = 566;
const west = SEASIDE.deck.x;
const east = SURVEY_PLATE.w - 12;

// The shoreline describes ground coordinates on the same plan as the inn.
const waterline = new Path2D();
waterline.moveTo(1055, top);
waterline.bezierCurveTo(1069, 93, 1061, 124, 1048, 149);
waterline.bezierCurveTo(1024, 191, 1012, 222, 1023, 271);
waterline.bezierCurveTo(1026, 306, 1049, 331, 1058, 365);
waterline.bezierCurveTo(1073, 416, 1064, 449, 1043, 479);
waterline.bezierCurveTo(1028, 506, 1023, 546, 1029, bottom);

const shore = new Path2D(waterline);
shore.lineTo(west, bottom);
shore.lineTo(west, top);
shore.closePath();

const pigment = {
  clear: { deep: "#648787", shallow: "#86a49b", ground: "#c5b38e", rock: "#a79e82", leaf: "#7c8464", wood: "#c9ae83" },
  overcast: { deep: "#678081", shallow: "#8b9d94", ground: "#b8ae91", rock: "#9d9c83", leaf: "#797e67", wood: "#baa788" },
  rain: { deep: "#506f75", shallow: "#6e8d8e", ground: "#a8a493", rock: "#878f83", leaf: "#697865", wood: "#a49b83" },
} as const;

const outcrops = [
  [931, 86, 15, .1], [946, 106, 12, -.35], [984, 86, 20, .46],
  [1031, 100, 19, .55], [1035, 134, 14, -.56], [1016, 157, 11, .2],
  [1008, 211, 8, -.3], [1013, 313, 10, .4], [1029, 341, 14, -.3],
  [1033, 393, 20, -.74], [1051, 429, 13, .1], [1027, 458, 12, .5],
  [996, 466, 16, .65], [955, 501, 20, -.3], [981, 519, 14, .41],
  [1016, 536, 17, .7], [949, 541, 15, .23], [920, 496, 10, -.7],
] as const;

const rockEdges = [
  [[-.97, -.02], [-.77, -.53], [-.19, -.71], [.61, -.55], [.95, -.1], [.72, .42], [.31, .62], [-.48, .49]],
  [[-.88, -.14], [-.62, -.48], [.04, -.65], [.49, -.46], [.92, -.22], [.87, .2], [.53, .53], [-.4, .59], [-.75, .27]],
  [[-.96, .13], [-.88, -.37], [-.51, -.61], [.07, -.62], [.63, -.42], [.91, -.02], [.62, .33], [.16, .59], [-.53, .5]],
] as const;

const breakers = [
  [1064, 69, 20, 5], [1072, 108, 27, -6], [1054, 147, 19, -11],
  [1033, 180, 28, -11], [1025, 229, 34, 2], [1030, 279, 26, 8],
  [1048, 319, 32, 12], [1066, 368, 20, 8], [1076, 414, 34, -7],
  [1054, 469, 26, -12], [1037, 510, 26, -5], [1036, 546, 17, 2],
] as const;

function stroke(c: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, color: string, width = 1) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + dx, y + dy);
  c.stroke();
}

function stone(c: CanvasRenderingContext2D, x: number, y: number, scale: number, turn: number, color: string, variant: number) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(scale, scale);
  // Silhouettes, edge highlights and fractures are all viewed from above.
  c.fillStyle = "#3f49483b";
  c.beginPath();
  c.ellipse(.19, .22, 1.02, .72, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  const [head, ...edges] = rockEdges[variant];
  c.moveTo(head[0], head[1]);
  for (const [px, py] of edges) c.lineTo(px, py);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.strokeStyle = "#52594d66";
  c.lineWidth = .047;
  c.stroke();
  c.fillStyle = "#79786334";
  c.beginPath();
  c.moveTo(.07, .12);
  c.lineTo(.62, .02);
  c.lineTo(.73, .21);
  c.lineTo(.41, .42);
  c.lineTo(-.07, .47);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(-.75, -.31);
  c.lineTo(-.22, -.49);
  c.lineTo(.15, -.42);
  c.lineTo(.53, -.23);
  c.strokeStyle = "#efe5cd76";
  c.lineWidth = .062;
  c.stroke();
  c.beginPath();
  c.moveTo(.06, -.59);
  c.lineTo(.24, -.23);
  c.lineTo(.14, .03);
  c.lineTo(.35, .36);
  c.strokeStyle = "#5d62515e";
  c.lineWidth = .038;
  c.stroke();
  c.restore();
}

function foam(c: CanvasRenderingContext2D, weather: InnWeather, time: number) {
  c.save();
  for (const [index, [x, y, length, curve]] of breakers.entries()) {
    const tide = (1 + Math.sin(.91 * time + index * 1.83)) / 2;
    const origin = x + 1 + tide * 4.8;
    c.lineCap = "round";
    c.globalAlpha = .3 + tide * .38;
    c.strokeStyle = weather === "rain" ? "#dbebe283" : "#edf1d6b0";
    c.lineWidth = 1.55;
    c.beginPath();
    c.moveTo(origin, y);
    c.bezierCurveTo(origin + 2, y + length * .35, origin + curve * .3, y + length * .7, origin + curve, y + length);
    c.stroke();

    c.globalAlpha = .2 + (1 - tide) * .32;
    c.lineWidth = .85;
    c.beginPath();
    c.moveTo(origin + 6.5, y + 7);
    c.quadraticCurveTo(origin + 10, y + length * .55, origin + curve * .66 + 7, y + length * .85);
    c.stroke();
  }
  c.restore();
}

// The shore, skiff and jetty use the plan's scale and orientation. Only
// the reflection and rope move with the tide. There is no horizon in plan.
function shoals(c: CanvasRenderingContext2D, weather: InnWeather, year:number, time:number) {
  c.save();
  c.lineCap="round";
  const tide=Math.sin(time*.48);
  const wash=c.createLinearGradient(west,0,east,0);
  wash.addColorStop(0,"#e7d8a900");
  wash.addColorStop(.46,"#e8e2bb44");
  wash.addColorStop(.75,"#294a4c3b");
  wash.addColorStop(1,"#122f35a3");
  c.fillStyle=wash;c.fillRect(west,top,east-west,bottom-top);
  for(const [cx,cy,size] of [[1116,305,22],[1101,333,9],[1142,283,13],[1090,476,24],[1070,491,12],[1078,168,12]]){
    c.save();c.translate(cx,cy);c.rotate(-.46);
    c.fillStyle="#223f3d46";
    c.beginPath();c.ellipse(0,0,size*.81,size*1.21,0,0,Math.PI*2);c.fill();
    for(let i=-2;i<=2;i++){
      const x=i*size*.29;
      stroke(c,x,0,.2*size,size*(.8-i*.06),"#9daca157",.8);
    }
    c.restore();
  }
  for(let i=0;i<64;i++){
    const x=1023+(i*41.1)%147+Math.sin(i+time*.53)*2.7;
    const y=top+(i*77.61)%(bottom-top);
    const v=Math.sin(time*.83+i*3.46);
    const l=4+5*(i%5)+v;
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+v*2,y+l*.35,x-v*2.5,y+l*.74,x+3,y+l);
    c.lineWidth=(i%3===0?1.3:.75);
    c.strokeStyle=weather==="clear" && i%3===0?"#e6eac095":"#c4dbd855";
    c.globalAlpha=.45+.28*v;c.stroke();
  }
  c.globalAlpha=1;
  // The old mooring is in use during the rainy summer. In 1999 a few
  // split piles are all that remain above the submerged timbers.
  const jettyY=389;
  c.translate(1050,jettyY);
  c.rotate(-.15);
  c.fillStyle="#21383359";c.fillRect(2,1+tide,77,17);
  if(year<1999){
    for(let i=0;i<14;i++) {
      c.fillStyle=i%3===0?"#977956":"#ae9671";
      c.fillRect(i*5.55,-6,5.1,13);
      stroke(c,i*5.55,-6,4.9,0,"#e3cc9a",.75);
    }
  }
  for(const x of [14,43,73]){
    for(const y of [-7,7]){
      if(year===1999 && y>0 && x===43)continue;
      c.fillStyle="#334a4477";c.beginPath();c.arc(x+2,y+2,3.8,0,Math.PI*2);c.fill();
      c.fillStyle="#504533";c.beginPath();c.arc(x,y,2.8,0,Math.PI*2);c.fill();
      c.fillStyle="#c3a97c";c.beginPath();c.arc(x-.6,y-.5,1.7,0,Math.PI*2);c.fill();
      if(x>14){c.beginPath();c.arc(x,y,4.9+tide,.3,2.2);c.strokeStyle="#e3ecdf80";c.lineWidth=.7;c.stroke();}
    }
  }
  c.restore();
}

function boat(c: CanvasRenderingContext2D, weather: InnWeather, time: number, year:number) {
  const old=year<1999;
  const y=(old?402:117)+Math.sin(time*.91)*(weather==="rain"?1.1:.46);
  const x=(old?1111:1103)+Math.sin(time*.53)*1.3;
  const angle=(old?1.41:-.29)+Math.sin(time*.81)*.033;
  const bow=27;
  c.save();c.lineJoin="round";c.lineCap="round";
  c.beginPath();c.moveTo(old ? 1121 : 1049,old ? 385 : 121);
  c.quadraticCurveTo(old?1135:1079,old?390:y-8,x+Math.sin(angle)*bow,y-Math.cos(angle)*bow);
  c.strokeStyle="#463e2dae";c.lineWidth=.95;c.stroke();
  c.translate(x,y);c.rotate(angle);
  const hull=new Path2D();
  hull.moveTo(0,-bow);
  hull.bezierCurveTo(10,-18,12,7,7,22);
  hull.quadraticCurveTo(0,25,-7,22);
  hull.bezierCurveTo(-12,7,-10,-18,0,-bow);
  c.save();c.translate(3.1,4);c.fillStyle="#1d373c73";c.fill(hull);c.restore();
  c.fillStyle="#735238";c.strokeStyle="#453929";c.lineWidth=1;c.fill(hull);c.stroke(hull);
  c.scale(.87,.935);c.fillStyle="#ccb588";c.fill(hull);c.scale(.86,.94);
  c.fillStyle=old?"#6c7562":"#695943";c.fill(hull);
  for(const sy of [-9,5,17]){
    c.fillStyle="#514234";c.fillRect(-9,sy,18,4);
    c.fillStyle="#c39968";c.fillRect(-9,sy-1,18,3);
  }
  stroke(c,-4,12,7,-28,"#cfbc92",1.6);
  stroke(c,4,-18,1,-4,"#dacda5",3);
  c.beginPath();c.arc(2,11,3.1,0,Math.PI*2);
  c.strokeStyle="#c29d76";c.lineWidth=1.35;c.stroke();
  c.restore();
}


function masonry(c: CanvasRenderingContext2D, color: string) {
  const { rail } = SEASIDE;
  const x = rail.x + rail.w;
  const y = rail.y - 13;
  const height = rail.h + 26;
  c.fillStyle = "#3f443950";
  c.fillRect(x + 3, y + 3, 15, height);
  c.fillStyle = color;
  c.fillRect(x, y, 14, height);
  stroke(c, x + 13, y, 0, height, "#4f564b96", 1.5);
  for (let offset = 0; offset < height; offset += 15) {
    const seam = y + offset;
    stroke(c, x, seam, 14, 0, "#5e63557a", .75);
    stroke(c, x + 1, seam + 1, 11, 0, "#e0d8bc77", .65);
  }
}

function veranda(c: CanvasRenderingContext2D, year: number, weather: InnWeather, woodTexture: HTMLImageElement) {
  const { deck, rail, threshold, caps } = SEASIDE;
  // Distance from rail to the beach is a cast shadow, not another walkable lane.
  c.save();c.translate(rail.x+rail.w,deck.y);
  const shade=c.createLinearGradient(0,0,29,0);
  shade.addColorStop(0,"#3e3b2d69");shade.addColorStop(1,"#473d2d00");
  c.fillStyle=shade;c.fillRect(0,0,29,deck.h);
  c.restore();
  const flood = weather === "rain";
  const wood = pigment[weather].wood;
  const wash = c.createLinearGradient(deck.x, 0, rail.x, 0);
  wash.addColorStop(0, flood ? "#817d6d" : "#8e7e64");
  wash.addColorStop(.25, wood);
  wash.addColorStop(.74, year < 1960 && !flood ? "#b4a080" : wood);
  wash.addColorStop(1, flood ? "#869086" : "#b2a084");
  c.fillStyle = "#44463e44";
  c.fillRect(deck.x + 2, deck.y + 3, deck.w + 3, deck.h + 2);
  c.fillStyle = wash;
  c.fillRect(deck.x, deck.y, deck.w, deck.h);
  if (woodTexture.complete && woodTexture.naturalWidth) {
    c.save();
    c.beginPath();
    c.rect(deck.x, deck.y, deck.w, deck.h);
    c.clip();
    c.globalAlpha = .21;
    for (let y = deck.y; y < deck.y + deck.h; y += 192) {
      c.drawImage(woodTexture, deck.x - 20, y, 192, 192);
    }
    c.restore();
  }
  for (let x = deck.x + 11; x < rail.x; x += 12) {
    stroke(c, x, deck.y + 1, 0, deck.h - 1, "#554d3f75", .78);
    stroke(c, x + 1.1, deck.y + 1, 0, deck.h - 1, "#ecdabc6e", .68);
    const seam = deck.y + 35 + ((x * 11) % (deck.h - 65));
    stroke(c, x, seam, 12, 0, "#59514466", .72);
  }
  if(weather==="clear") {
    for(let y=deck.y+14;y<deck.y+deck.h-4;y+=35)stroke(c,rail.x,y,-21,6,"#3e372d36",3);
    stroke(c,rail.x-21,deck.y+10,0,deck.h-13,"#44382d38",2.6);
  }
  stroke(c, deck.x, deck.y + 1, 0, deck.h - 1, "#504b40cc", 1.6);
  c.fillStyle = "#5e5849";
  for (const cap of caps) c.fillRect(cap.x, cap.y, cap.w, cap.h);
  c.fillRect(rail.x, rail.y, rail.w, rail.h);
  stroke(c, rail.x + 2, rail.y, 0, rail.h, "#c2ac87", 1);
  for (let y = rail.y + 5; y < rail.y + rail.h; y += 35) {
    c.fillStyle = "#77664f";
    c.fillRect(rail.x - 1, y - 3.5, rail.w + 2, 7);
    c.fillStyle = "#beaa84";
    c.fillRect(rail.x, y - 3, 4, 4);
  }
  c.fillStyle = flood ? "#a39b85" : "#d1bb93";
  c.fillRect(threshold.x, threshold.y, threshold.w + 13, threshold.h);
  stroke(c, threshold.x + 2, threshold.y, threshold.w + 11, 0, "#685e4b", 1.3);
  stroke(c, threshold.x + 2, threshold.y + threshold.h, threshold.w + 11, 0, "#685e4b", 1.3);
  stroke(c, threshold.x + threshold.w, threshold.y + 2, 0, threshold.h - 4, "#f2dfb58c", .8);
}

export function coastalView(
  c: CanvasRenderingContext2D,
  year: number,
  weather: InnWeather,
  time: number,
  woodTexture: HTMLImageElement,
) {
  const colors = pigment[weather];
  c.save();
  c.beginPath();
  c.rect(west, top, east - west, bottom - top);
  c.clip();

  const water = c.createLinearGradient(1010, 0, east, 0);
  water.addColorStop(0, colors.shallow);
  water.addColorStop(1, colors.deep);
  c.fillStyle = water;
  c.fillRect(west, top, east - west, bottom - top);

  // Ground and water share this mapped depth edge. Only broken foam rides on top.
  c.save();
  c.translate(5, 0);
  c.strokeStyle = "#ccb89c68";
  c.lineWidth = 23;
  c.stroke(waterline);
  c.restore();
  shoals(c, weather, year, time);
  foam(c, weather, time);

  c.fillStyle = colors.ground;
  c.fill(shore);
  c.strokeStyle = "#776f5769";
  c.lineWidth = 1.45;
  c.stroke(waterline);
  c.save();
  c.clip(shore);
  const bank = c.createLinearGradient(west, 0, 1062, 0);
  bank.addColorStop(0, "#504e3e45");
  bank.addColorStop(.48, "#97855b08");
  bank.addColorStop(1, "#e4d2ad5c");
  c.fillStyle = bank;
  c.fillRect(west, top, 165, bottom - top);
  for (const [index, [x, y, scale, turn]] of outcrops.entries()) {
    for (let grain = 0; grain < 5; grain++) {
      const dx = ((grain * 37 + index * 23) % 38) - 17;
      const dy = ((grain * 17 + index * 13) % 39) - 18;
      c.fillStyle = grain % 2 ? "#706c5566" : "#e7d9b086";
      c.beginPath();
      c.ellipse(x + dx, y + dy, 1.2 + grain * .25, .65 + (index % 3) * .2, turn, 0, Math.PI * 2);
      c.fill();
    }
    stone(c, x, y, scale, turn, index % 4 === 1 ? colors.leaf : colors.rock, index % rockEdges.length);
  }
  c.restore();

  boat(c, weather, time,year);
  masonry(c, colors.rock);
  veranda(c, year, weather, woodTexture);

  if (weather === "rain") {
    c.strokeStyle = "#c8d9d285";
    c.lineWidth = .7;
    for (let i = 0; i < 16; i++) {
      const x = west + 12 + ((i * 73.3) % (east - west - 24));
      const y = top + 12 + ((i * 53.1) % (bottom - top - 24));
      const phase = (i * .43 + time * .62) % 1;
      const radius = 1 + phase * 4;
      c.globalAlpha = (1 - phase) * .76;
      c.beginPath();
      c.arc(x, y, radius, 0, Math.PI * 2);
      c.stroke();
    }
  }
  c.restore();
}
