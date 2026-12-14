import type { eraPuzzleScene } from "../engine/eraPuzzle";

type PuzzleScene = ReturnType<typeof eraPuzzleScene>;
type Structure = PuzzleScene["objects"][number];
type Obstacle = PuzzleScene["blocks"][number];

function wood(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  c.fillStyle = "#7c654c";
  c.fillRect(x, y, w, h);
  c.fillStyle = "#ac9068";
  c.fillRect(x + 1, y + 1, w - 2, 2);
  c.strokeStyle = "#534b3d";
  c.lineWidth = .8;
  c.strokeRect(x, y, w, h);
}

function line(c: CanvasRenderingContext2D, points: readonly [number, number][], ink: string, width: number) {
  c.beginPath();
  c.moveTo(...points[0]);
  for (const point of points.slice(1)) c.lineTo(...point);
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.stroke();
}

function drawObstacle(c: CanvasRenderingContext2D, block: Obstacle) {
  c.save();
  c.translate(block.x, block.y);
  c.beginPath();
  c.rect(0, 0, block.w, block.h);
  c.clip();
  if (block.id === "flooded-deck") {
    c.fillStyle = "#506e6dcc";
    c.fillRect(0, 0, block.w, block.h);
    line(c, [[0, 1], [block.w, 1]], "#3e5653", 1.5);
    line(c, [[0, block.h - 1], [block.w, block.h - 1]], "#575c4f", 1.5);
    for (const [left, middle, right, height] of [[3, 11, 24, 4], [26, 40, 53, 9], [53, 65, 73, 4]]) {
      line(c, [[left, height], [middle, height + .7], [right, height - .8]], "#c5d3bdac", 1);
    }
  } else {
    c.fillStyle = "#584c3fbd";
    c.fillRect(0, 0, block.w, block.h);
    wood(c, 2, .75, block.w - 4, 5.5);
    wood(c, 5, 7, block.w - 12, 5);
    line(c, [[12, 0], [19, 14]], "#bc9b72", 2.7);
    line(c, [[block.w - 16, 1], [block.w - 23, 14]], "#bc9b72", 2.5);
  }
  c.restore();
}

function drawStructure(c: CanvasRenderingContext2D, item: Structure) {
  const { id, mode, x, y } = item;
  c.save();
  c.translate(x, y);
  const brass = "#ae8e56";
  const darkIron = "#57594b";
  if (id === "crank") {
    wood(c, -13, -9, 26, 18);
    line(c, [[-7, 1], [-7, -4], [-4, -5]], darkIron, 1.3);
    if (mode === "available") {
      line(c, [[-11, -3], [-11, 4], [0, 4], [0, -4], [9, -4]], darkIron, 3.6);
      line(c, [[-10.5, -3.5], [-10.5, 3.5], [-.5, 3.5], [-.5, -4.5], [9, -4.5]], brass, 1.65);
      wood(c, 6, -6, 8, 4);
    }
  } else if (id === "bracket") {
    if (mode === "available") {
      line(c, [[-9, 6], [-9, -6], [10, -6]], darkIron, 4.6);
      line(c, [[-9, 6], [-9, -6], [10, -6]], brass, 2.4);
      c.fillStyle = "#645d4b";
      c.fillRect(0, -6.7, 2, 1.4);
      c.fillRect(-9.7, 0, 1.4, 2);
    } else {
      line(c, [[-7, 7], [-7, -5], [8, -5]], "#77645068", 2.1);
    }
  } else if (id === "sluice") {
    c.fillStyle = "#6c7162";
    c.fillRect(-13, -9, 26, 18);
    c.strokeStyle = "#4e554b";
    c.lineWidth = 1;
    c.strokeRect(-13, -9, 26, 18);
    for (let dx = -9; dx <= 9; dx += 6) line(c, [[dx, -6], [dx, 6]], "#b8b9a2", 1.1);
    c.beginPath();
    c.arc(0, 0, 3.5, 0, Math.PI * 2);
    c.fillStyle = "#424839";
    c.fill();
    if (mode === "installed") {
      line(c, [[0, 0], [0, -8.5], [10, -8.5]], brass, 2.6);
      wood(c, 7, -10.7, 7, 4.5);
    }
  } else if (id === "shelf") {
    if (mode === "missing") {
      line(c, [[-12, -5], [12, -5]], "#746f59", 2);
      c.fillStyle = "#54584a";
      c.fillRect(-10, -8, 4, 7);
      c.fillRect(6, -8, 4, 7);
    } else {
      wood(c, -15, -10, 30, 20);
      line(c, [[-13, -2], [13, -2]], "#d5bea1", .75);
    }
  } else if (id === "register" && mode !== "missing") {
    wood(c, -15, -10, 30, 20);
    c.rotate(.11);
    c.fillStyle = mode === "read" ? "#d9d0ad" : "#eddeb3";
    c.fillRect(-9, -7, 18, 14);
    c.strokeStyle = "#746247";
    c.lineWidth = .7;
    c.strokeRect(-9, -7, 18, 14);
    c.fillStyle = "#8c6048";
    c.fillRect(-9, -7, 3, 14);
    for (const y of [-3, 0, 3]) line(c, [[-3, y], [6, y]], "#786f59a3", .68);
  }
  c.restore();
}

export function drawEraPuzzle(c: CanvasRenderingContext2D, scene: PuzzleScene) {
  for (const block of scene.blocks) drawObstacle(c, block);
  for (const object of scene.objects) drawStructure(c, object);
}
