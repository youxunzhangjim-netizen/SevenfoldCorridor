import { chromium } from "playwright";
import fs from "node:fs/promises";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import path from "node:path";
const browser = await chromium.launch({ headless: true });
const errors = [],
  external = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.on("request", (r) => {
  if (/^https?:/.test(r.url()) && !r.url().startsWith("http://127.0.0.1:4179"))
    external.push(r.url());
});
await page.addInitScript(() => {
  const A = window.Audio;
  window.__audio = [];
  window.Audio = class extends A {
    constructor(...args) {
      super(...args);
      window.__audio.push(this);
    }
  };
});
const tick = async (n) => page.clock.runFor(n);
const pos = async () =>
  (await page.locator("#map").getAttribute("data-position"))
    .split(",")
    .map(Number);
const sheet = async () => page.locator("#map").getAttribute("data-sheet");
async function go(x, y) {
  const box = await page.locator("#map").boundingBox(),
    size = (await page.locator("#map").getAttribute("data-world")).split(",").map(Number),
    scale = Math.min(box.width / size[0], box.height / size[1]);
  await page.mouse.click(
    box.x + (box.width - size[0] * scale) / 2 + x * scale,
    box.y + (box.height - size[1] * scale) / 2 + y * scale,
  );
  let previous = await pos();
  for (let i = 0; i < 24; i++) {
    await tick(700);
    const p = await pos();
    if (Math.hypot(p[0] - x, p[1] - y) < 18) return;
    if (i > 1 && Math.hypot(p[0] - previous[0], p[1] - previous[1]) < 0.2)
      throw Error(`Walk stalled ${p} -> ${x},${y}, paper ${await sheet()}`);
    previous = p;
  }
  throw Error("Walk timed out");
}
async function route(points) {
  for (const [x, y] of points) await go(x, y);
}
async function loop() {
  await route([
    [398, 400],
    [398, 205],
    [562, 205],
    [562, 400],
    [398, 400],
  ]);
}
async function read(x, y) {
  await go(x, y);
  assert.equal(await page.locator("#interact").isEnabled(), true);
  await page.keyboard.press("e");
  assert.equal(await page.locator("#modal").isVisible(), true);
  assert.ok(await page.evaluate(() => !window.__audio[3].paused), "Reading keeps the piano playing");
  await page.locator("#modal-content .primary").click();
  await tick(50);
}
async function finish(x, y) {
  await go(x, y);
  await page.keyboard.press("e");
  await tick(1100);
  assert.equal(await page.locator("#modal").isVisible(), true);
  await page.locator("#modal-content .primary").click();
  if (await page.locator("#modal-content .primary").count())
    await page.locator("#modal-content .primary").click();
  await tick(50);
}
try {
  await page.goto("http://127.0.0.1:4179");
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  await page.evaluate(() => document.fonts.ready);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#entryNew").isVisible(), true);
  await page.locator("#modal-content .primary").click();
  await page.waitForTimeout(300);
  await page.clock.install();
  await tick(50);
  const initial = await pos();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#entryContinue").isVisible(), true);
  await page.keyboard.down("ArrowUp");
  await tick(400);
  await page.keyboard.up("ArrowUp");
  assert.deepEqual(await pos(), initial);
  await page.locator("#entrySettings").click();
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#entryContinue").isVisible(), true);
  await page.keyboard.press("Escape");
  await page.keyboard.down("ArrowUp");
  assert.equal(await page.locator("#modal").isVisible(), false);
  await tick(300);
  await page.keyboard.up("ArrowUp");
  assert.ok((await pos())[1] < initial[1] - 20);
  assert.equal(await page.evaluate(() => scrollY), 0);
  await read(357, 310);
  await loop();
  assert.equal(await sheet(), "1:0");
  await read(205, 160);
  await route([
    [205, 260],
    [398, 260],
    [398, 400],
  ]);
  await loop();
  assert.equal(await sheet(), "0:0");
  await finish(864, 310);
  assert.equal(await page.locator("#map").getAttribute("data-wing"), "1");
  console.log("Browser: wing 1 completed");
  await loop();
  await read(205, 491);
  await route([
    [205, 400],
    [398, 400],
  ]);
  await loop();
  await read(205, 160);
  await route([
    [205, 260],
    [398, 260],
    [398, 400],
  ]);
  await loop();
  await finish(864, 310);
  assert.equal(await page.locator("#map").getAttribute("data-wing"), "2");
  console.log("Browser: wing 2 completed");
  await route([
    [480, 410],
    [480, 205],
    [650, 205],
    [650, 400],
    [508, 400],
  ]);
  assert.equal(await sheet(), "0:1");
  await read(205, 491);
  await route([
    [205, 400],
    [312, 400],
    [312, 205],
    [452, 205],
    [452, 400],
    [312, 400],
  ]);
  assert.equal(await sheet(), "1:1");
  await read(755, 491);
  await route([
    [755, 400],
    [648, 400],
    [648, 205],
    [312, 205],
    [312, 400],
    [648, 400],
  ]);
  assert.equal(await sheet(), "0:0");
  await finish(480, 90);
  assert.equal(await page.locator("#map").getAttribute("data-wing"), "3");
  console.log("Browser: wing 3 completed");
  for (let i = 0; i < 5; i++) {
    await read(357, 310);
    if (i < 4) await loop();
  }
  await read(205, 160);
  await go(864, 310);
  await page.keyboard.press("e");
  await tick(1100);
  assert.equal(await page.locator("#modal").isVisible(), true);
  await page.locator("#modal-content .dialog-actions button").first().click();
  await tick(200);
  await page.keyboard.press('e');
  await page.locator('#modal-content .primary').click();
  await page.locator('#modal-content .primary').click();
  await tick(100);
  assert.equal(await page.locator('#map').getAttribute('data-wing'),'4');
  await page.locator('#map').focus();await page.keyboard.down('Tab');await tick(100);assert.equal(await page.locator('#map').getAttribute('data-onion'),'true');await page.keyboard.up('Tab');await tick(100);assert.equal(await page.locator('#map').getAttribute('data-onion'),'false');
  const fifth=JSON.parse(await fs.readFile('scripts/fifth-route.json','utf8'));
  await go(350,510);await route(fifth.mother);assert.equal(await sheet(),'5:0');await read(205,160);await route(fifth.child);assert.equal(await sheet(),'1:0');await read(755,160);await route(fifth.finish);assert.equal(await sheet(),'0:0');
  await page.screenshot({path:'reports/fifth-rooms.png'});await page.keyboard.press('e');await tick(1100);await page.locator('#modal-content .dialog-actions button').first().click();await tick(200);
  await page.screenshot({ path: "reports/ending.png" });
  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("yfind.sevenfold.v1")),
  );
  assert.deepEqual(stored.state.completed, [0, 1, 2, 3, 4]);
  console.log("Browser: all five wings completed using inputs only");
  await page.locator("#language").click();
  assert.equal(await page.locator("html").getAttribute("lang"), "zh-Hant");
  await page.locator("#language").click();
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  await page.locator("#settings").click();
  await tick(200);
  assert.ok(await page.evaluate(() => window.__audio.every((a) => a.paused)));
  await page.locator("#modal .close").click();
  await page.waitForFunction(
    () => window.__audio.slice(0, 4).some((a) => !a.paused),
    null,
    { polling: 50, timeout: 8000 },
  );
  await page.keyboard.press("m");
  await tick(200);
  assert.ok(
    await page.evaluate(() =>
      window.__audio.slice(0, 4).every((a) => a.paused),
    ),
  );
  await page.keyboard.press("m");
  await tick(400);
  assert.ok(
    await page.evaluate(() =>
      window.__audio.slice(0, 4).some((a) => !a.paused),
    ),
  );
  const playing = await page.evaluate(() =>
    window.__audio
      .slice(0, 4)
      .map((a) => ({ duration: a.duration, readyState: a.readyState })),
  );
  assert.ok(
    playing[3].duration > 136 && playing[3].duration < 138 && playing[3].readyState >= 2,
    "Complete piano track decoded",
  );
  await page.reload();
  await page.locator("#modal-content .primary").click();
  await tick(200);
  assert.equal(await page.locator("#map").getAttribute("data-wing"), "4");
  assert.equal(await page.locator("html").getAttribute("lang"), "en");
  assert.equal(await page.locator("#map").getAttribute("data-sheet"), "0:0");
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  mobile.on("pageerror", (e) => errors.push(e.message));
  await mobile.goto("http://127.0.0.1:4179");
  await mobile.locator("#modal-content .primary").click();
  await mobile.evaluate(() => document.fonts.ready);
  await mobile.clock.install();
  const before = (await mobile.locator("#map").getAttribute("data-position"))
    .split(",")
    .map(Number);
  const up = await mobile.locator("[data-dir=up]").boundingBox();
  await mobile.mouse.move(up.x + up.width / 2, up.y + up.height / 2);
  await mobile.mouse.down();
  await mobile.clock.runFor(500);
  await mobile.mouse.up();
  const after = (await mobile.locator("#map").getAttribute("data-position"))
    .split(",")
    .map(Number);
  assert.ok(after[1] < before[1] - 30);
  assert.equal(
    await mobile.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  assert.equal(await mobile.locator("html").getAttribute("lang"), "en");
  await mobile.screenshot({ path: "reports/mobile-en.png" });
  await mobile.close();
  const offline = await browser.newPage();
  await offline.context().setOffline(true);
  await offline.goto(
    pathToFileURL(path.resolve("SevenfoldCorridor.html")).href,
  );
  await offline.locator("#modal-content .primary").click();
  assert.equal(await offline.locator("#map").getAttribute("data-sheet"), "0:0");
  await offline.close();
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  const result = {
    passed: true,
    engineCampaign: "five wings; movement and interaction only",
    browserCampaign: "five wings; pointer and keyboard inputs only",
    checks: [
      "keyboard no scroll",
      "Chinese and English",
      "mobile D-pad",
      "no horizontal overflow",
      "save and reload",
      "panel audio pause",
      "mute",
      "offline file",
      "CSP and console",
      "no external requests",
    ],
    errors,
    external,
  };
  await fs.writeFile(
    "reports/browser-results.json",
    JSON.stringify(result, null, 2),
  );
  console.log(JSON.stringify(result, null, 2));
} catch (e) {
  await page.screenshot({ path: "reports/browser-failure.png" });
  console.error(e);
  process.exitCode = 1;
} finally {
  await browser.close();
}
