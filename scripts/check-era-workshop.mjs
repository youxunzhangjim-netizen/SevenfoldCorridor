import assert from "node:assert/strict";
import { chromium } from "playwright";
import fs from "node:fs/promises";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const origin = "http://127.0.0.1:4179";
const errors = [];
const external = [];
page.on("pageerror", error => errors.push(error.message));
page.on("request", request => {
  if (/^https?:/.test(request.url()) && !request.url().startsWith(origin)) external.push(request.url());
});

const map = page.locator("#map");
const modal = page.locator("#modal");
const primary = page.locator("#modal-content .primary");
const position = async () => (await map.getAttribute("data-position")).split(",").map(Number);
const paper = () => map.getAttribute("data-sheet");
const repair = part => map.getAttribute("data-repair-" + part);
const tick = ms => page.clock.runFor(ms);

async function go(x, y) {
  const box = await map.boundingBox();
  const [w, h] = (await map.getAttribute("data-world")).split(",").map(Number);
  const scale = Math.min(box.width / w, box.height / h);
  await page.mouse.click(box.x + (box.width - w * scale) / 2 + x * scale,
    box.y + (box.height - h * scale) / 2 + y * scale);
  let last = await position();
  for (let i = 0; i < 22; i++) {
    await tick(610);
    const current = await position();
    if (Math.hypot(current[0] - x, current[1] - y) < 15) return;
    if (i > 1 && Math.hypot(current[0] - last[0], current[1] - last[1]) < 0.25) break;
    last = current;
  }
  assert.fail("Unable to reach " + x + "," + y + " on layer " + await paper() + "; current position " + await position());
}

async function route(points) {
  for (const [x, y] of points) await go(x, y);
}

async function read(x, y) {
  await go(x, y);
  await page.keyboard.press("e");
  assert(await modal.isVisible());
  await primary.click();
  await tick(50);
}

async function tryWalk(key, ms = 1050) {
  await page.keyboard.down(key);
  await tick(ms);
  await page.keyboard.up(key);
}

async function changePaper(nextPaper) {
  const previous = await paper();
  assert.notEqual(previous, nextPaper);
  await route([[562, 395], [398, 395]]);
  assert.equal(await paper(), nextPaper);
  await route([[398, 205], [562, 205], [562, 310]]);
  assert.equal(await paper(), nextPaper, "the north arc preserves the active era");
}

async function usePart(x, y, part, expected) {
  await go(x, y);
  assert(await page.locator("#interact").isEnabled());
  await page.keyboard.press("e");
  assert.equal(await repair(part), expected);
  assert.equal(await modal.isVisible(), false, "fittings give in-world feedback");
}

async function openIndex() {
  if (!(await page.locator("#chapters").isVisible())) await page.locator("#field-notes").click();
  await page.locator("#chapters").click();
}

const chapter = id => page.locator('[data-chapter="' + id + '"] button');
const wellLoop = [[398, 400], [398, 205], [562, 205], [562, 400], [398, 400]];
try {
  await page.goto(origin);
  await page.locator("#entryNew").click();
  await page.clock.install();
  await tick(80);
  await openIndex();
  assert(await chapter("veranda").isDisabled(), "the supplement has an early, explicit unlock");
  await page.keyboard.press("Escape");
  const field = page.locator("#field-panel");
  if (await field.evaluate(el => el.classList.contains("expanded"))) {
    await page.locator("#field-notes").click();
  }
  await read(357, 310);
  await route(wellLoop);
  assert.equal(await paper(), "1:0");
  await read(205, 160);
  await route([[205, 260], [398, 260], [398, 400], ...wellLoop]);
  assert.equal(await paper(), "0:0");
  await go(864, 310);
  await page.keyboard.press("e");
  await tick(1100);
  assert(await modal.isVisible());
  await page.locator("#modal-content .dialog-actions button").first().click();
  await openIndex();
  assert.equal(await chapter("lantern").isEnabled(), true);
  assert(await chapter("veranda").isEnabled(), "the supplement opens after the first wing");
  console.log("Browser: first wing unlocked the veranda without skipping the main route.");
  await chapter("veranda").click();
  await primary.click();
  await page.locator("#entryContinue").click();
  await tick(80);

  await go(946, 310);
  assert.equal(await paper(), "0:0");
  assert.equal(await map.getAttribute("data-area"), "veranda");
  await tryWalk("ArrowUp");
  assert((await position())[1] >= 268, "flooding blocks the northern boards");
  await go(946, 310);
  await tryWalk("ArrowDown");
  assert((await position())[1] <= 357, "the fallen shelf blocks the south");
  await usePart(946, 310, "crank", "carried");
  await changePaper("1:0");
  await usePart(946, 210, "crank", "installed");
  await changePaper("0:0");
  await usePart(946, 210, "bracket", "carried");
  await usePart(946, 210, "bracket", "resting");
  await usePart(946, 210, "bracket", "carried");
  await page.reload();
  await page.locator("#entryContinue").click();
  await tick(100);
  assert.equal(await repair("crank"), "installed");
  assert.equal(await repair("bracket"), "carried");

  await changePaper("1:0");
  await usePart(946, 417, "bracket", "installed");
  await usePart(946, 417, "bracket", "carried");
  await usePart(946, 210, "crank", "carried");
  await changePaper("0:0");
  await go(946, 310);
  await tryWalk("ArrowUp");
  assert((await position())[1] >= 268, "undoing the past repair floods the future boards again");
  await go(946, 310);
  await tryWalk("ArrowDown");
  assert((await position())[1] <= 357, "undoing the shelf repair restores its collision");
  console.log("Browser: both undo actions restored their physical barriers.");
  await changePaper("1:0");
  await usePart(946, 210, "crank", "installed");
  await usePart(946, 417, "bracket", "installed");
  await changePaper("0:0");
  await read(946, 417);
  assert.equal(await repair("register"), "true");
  await fs.mkdir("reports", { recursive: true });
  await page.screenshot({ path: "reports/veranda-workshop.png" });
  await go(859, 310);
  await page.keyboard.press("e");
  await tick(1100);
  assert(await modal.isVisible());
  await primary.click();
  assert(await chapter("lantern").isEnabled(), "the original route is still open");
  assert(await chapter("veranda").isEnabled());
  const completed = await page.evaluate(() => {
    const stored = JSON.parse(localStorage.getItem("yfind.sevenfold.v1"));
    return stored.state.completed;
  });
  assert.deepEqual(completed, [0, 5]);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log("Browser: early veranda unlock, two-way fittings, physical undo, reload and register passed.");
} finally {
  await browser.close();
}
