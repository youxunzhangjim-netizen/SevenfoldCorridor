import assert from "node:assert/strict";
import { chromium } from "playwright";
import fs from "node:fs/promises";
import path from "node:path";
const zh = process.argv.includes("--zh");
const destination = path.resolve(
  zh ? "reports/red-umbrella-zh" : "reports/red-umbrella",
);
await fs.mkdir(destination, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1650, height: 980 },
  deviceScaleFactor: 2,
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const map = page.locator("#map");
const fps = 24;
await page.addInitScript((fps) => {
  let id = 0,
    now = 0;
  const callbacks = new Map();
  window.requestAnimationFrame = (f) => {
    callbacks.set(++id, f);
    return id;
  };
  window.cancelAnimationFrame = (id) => callbacks.delete(id);
  window.stepFrame = () => {
    const todo = [...callbacks.values()];
    callbacks.clear();
    now += 1000 / fps;
    todo.forEach((fn) => fn(now));
  };
}, fps);
const tap = async (x, y) => {
  const b = await map.boundingBox(),
    [w, h] = (await map.getAttribute("data-world")).split(",").map(Number);
  const k = Math.min(b.width / w, b.height / h);
  await page.mouse.click(
    b.x + b.width / 2 + (x - w / 2) * k,
    b.y + b.height / 2 + (y - h / 2) * k,
  );
};
async function go(x, y) {
  await tap(x, y);
  const end = await map.evaluate((el) => {
    let last = "",
      stops = 0;
    for (let i = 0; i < 390 && stops < 4; i++) {
      window.stepFrame();
      const xy = el.dataset.position;
      stops = xy === last ? stops + 1 : 0;
      last = xy;
    }
    return last.split(",").map(Number);
  });
  assert(
    Math.hypot(end[0] - x, end[1] - y) < 16,
    "Walk stopped at " + end + " instead of " + [x, y],
  );
}
let index = 0;
async function film(tag, seconds, center, span, changeAt = -1) {
  const length = Math.round(seconds * fps);
  for (let i = 0; i < length; i++) {
    if (i === Math.round(changeAt * fps)) await page.keyboard.press("e");
    const frame = await map.evaluate(
      (map, { center, span, progress }) => {
        window.stepFrame();
        const [w, h] = map.dataset.world.split(",").map(Number);
        const k = Math.min(map.width / w, map.height / h);
        const size = span * (1 - 0.058 * progress);
        const [x, y] = center;
        const output = (window.filmCanvas ??= document.createElement("canvas"));
        if (output.width !== 1080) output.width = output.height = 1080;
        const c = output.getContext("2d", { alpha: false });
        c.imageSmoothingQuality = "high";
        c.drawImage(
          map,
          map.width / 2 + (x - w / 2 - size / 2) * k,
          map.height / 2 + (y - h / 2 - size / 2) * k,
          size * k,
          size * k,
          0,
          0,
          1080,
          1080,
        );
        return output.toDataURL("image/jpeg", 0.982).split(",")[1];
      },
      { center, span, progress: i / length },
    );
    await fs.writeFile(
      path.join(destination, String(index++).padStart(4, "0") + ".jpg"),
      Buffer.from(frame, "base64"),
    );
  }
  const result = await map.evaluate((el) => [
    el.dataset.sheet,
    el.dataset.umbrella,
    el.dataset.position,
  ]);
  console.log(tag, index, result);
  return result.slice(0, 2);
}
try {
  await page.goto(
    new URL(
      "../SevenfoldCorridor.html?lang=" + (zh ? "zh" : "en"),
      import.meta.url,
    ).href,
  );
  await page.locator("#entryNew").evaluate((e) => e.click());
  await page.evaluate(async () => {
    await document.fonts.ready;
    window.stepFrame();
    window.stepFrame();
  });
  await go(570, 410);
  await go(570, 210);
  await go(390, 210);
  await go(210, 450);
  await tap(250, 490);
  assert.deepEqual(await film("lounge", 4, [214, 473], 239, 2.5), [
    "1:0",
    "carried",
  ]);
  await go(210, 390);
  await go(390, 230);
  await go(570, 230);
  await go(830, 310);
  await tap(970, 290);
  assert.deepEqual(await film("rain", 5, [967, 310], 294, 2), ["1:0", "hung"]);
  await go(570, 410);
  await tap(390, 410);
  assert.deepEqual(await film("well", 3.5, [480, 328], 308), ["0:0", "hung"]);
  await go(390, 230);
  await go(570, 230);
  await go(830, 310);
  await tap(970, 290);
  assert.deepEqual(await film("summer", 5, [967, 310], 294), ["0:0", "hung"]);
  assert.deepEqual(errors, []);
  await fs.writeFile(
    path.join(destination, "record.json"),
    JSON.stringify({ fps, frames: index, shots: [4, 5, 3.5, 5] }),
  );
} finally {
  await browser.close();
}
