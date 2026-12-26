import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin =
  process.env.SEVEN_URL ||
  new URL("../SevenfoldCorridor.html", import.meta.url).href;
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1280, height: 800 },
  hasTouch: true,
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(7000);
const map = page.locator("#map");
const status = async () =>
  map.evaluate((el) => [el.dataset.sheet, el.dataset.umbrella]);
const click = (id) => page.locator(id).evaluate((b) => b.click());
const shot = async (name) =>
  page.screenshot({ path: "reports/umbrella-" + name + ".png" });
// Run the actual animation loop with a 20 Hz frame clock, without writing saves,
// moving the player programmatically or jumping between sheets.
await page.addInitScript(() => {
  let n = 0,
    t = 0;
  const raf = new Map();
  window.requestAnimationFrame = (cb) => {
    raf.set(++n, cb);
    return n;
  };
  window.cancelAnimationFrame = (id) => raf.delete(id);
  window.advanceFrame = () => {
    t += 50;
    const callbacks = [...raf.values()];
    raf.clear();
    for (const cb of callbacks) cb(t);
  };
});
async function advance(n = 2) {
  await page.evaluate((n) => {
    for (let i = 0; i < n; i++) window.advanceFrame();
  }, n);
}
async function go(x, y) {
  const r = await map.boundingBox(),
    [ww, hh] = (await map.getAttribute("data-world")).split(",").map(Number);
  const scale = Math.min(r.width / ww, r.height / hh);
  await page.mouse.click(
    r.x + r.width / 2 + (x - ww / 2) * scale,
    r.y + r.height / 2 + (y - hh / 2) * scale,
  );
  const result = await map.evaluate(
    (el, [x, y]) => {
      let prev = "",
        stops = 0;
      for (let i = 0; i < 330; i++) {
        window.advanceFrame();
        const pos = el.dataset.position;
        stops = pos === prev ? stops + 1 : 0;
        prev = pos;
        if (stops > 3) break;
      }
      return prev.split(",").map(Number);
    },
    [x, y],
  );
  if (x === 970 && y === 290) {
    assert(
      Math.hypot(950 - result[0], 310 - result[1]) < 16,
      "Stand beside the hook",
    );
    return;
  }
  if (x === 250 && y === 490) {
    assert(
      Math.hypot(230 - result[0], 510 - result[1]) < 16,
      "Stand beside the rack",
    );
    return;
  }
  assert(
    Math.hypot(x - result[0], y - result[1]) < 16,
    "Unreachable " + [x, y] + " from " + result + " on " + (await status()),
  );
}
const act = async () => {
  await page.keyboard.press("e");
  await advance();
};
const close = async () => {
  await click("#modal-content .primary");
  await advance();
};
try {
  await page.goto(origin);
  await click("#entryNew");
  await advance(3);
  await shot("hall");
  await go(570, 410);
  await go(570, 210);
  await go(390, 210);
  await go(210, 270);
  await go(210, 170);
  await act();
  await close();
  await go(210, 450);
  await go(150, 490);
  await act();
  assert.match(await page.locator("#nearby").innerText(), /borrowed/);
  await shot("lounge");
  await go(250, 490);
  await act();
  assert.deepEqual(await status(), ["1:0", "carried"]);
  await go(970, 290);
  await act();
  assert.deepEqual(await status(), ["1:0", "hung"]);
  await shot("rain");
  await act();
  assert.deepEqual(await status(), ["1:0", "carried"]);
  await act();
  assert.deepEqual(await status(), ["1:0", "hung"]);
  await go(570, 410);
  await go(390, 410);
  await go(970, 290);
  assert.deepEqual(await status(), ["0:0", "hung"]);
  await shot("summer");
  await page.setViewportSize({ width: 390, height: 844 });
  await advance(4);
  const tapButton = async (id) => {
    const box = await page.locator(id).boundingBox();
    assert(box && box.width >= 40 && box.height >= 40, "Touch area for " + id);
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await advance(2);
  };
  await page.waitForTimeout(160);
  await advance();
  await shot("phone-fit");
  // Walk away, then tap the umbrella from the doorway at the default portrait zoom.
  // The camera is centered over the player here. No positions are injected.
  async function tapFromPlayer(dx, dy) {
    const bounds = await map.boundingBox();
    const height = Number((await map.getAttribute("data-world")).split(",")[1]);
    const pxPerUnit = (bounds.height * 0.98) / height;
    await page.touchscreen.tap(
      bounds.x + bounds.width / 2 + dx * pxPerUnit,
      bounds.y + bounds.height / 2 + dy * pxPerUnit,
    );
    await advance(35);
    return (await map.getAttribute("data-position")).split(",").map(Number);
  }
  const [doorX, doorY] = await tapFromPlayer(-80, 0);
  assert(
    Math.abs(doorX - 870) < 16,
    "Walk from the railing to the entrance on mobile",
  );
  const [railX, railY] = await tapFromPlayer(970 - doorX, 290 - doorY);
  assert(
    Math.hypot(950 - railX, 310 - railY) < 16,
    "Tap the umbrella on mobile",
  );

  for (let i = 0; i < 6; i++) await tapButton("#zoom-in");
  await shot("phone");
  await tapButton("#interact");
  assert.deepEqual(await status(), ["0:0", "tickets"]);
  await shot("phone-stubs");
  await page.setViewportSize({ width: 1280, height: 800 });
  assert.match(await page.locator("#modal-content").innerText(), /one child/);
  await close();
  await page.goto(origin + "?lang=zh");
  await click("#entryContinue");
  await advance(4);
  assert.deepEqual(await status(), ["0:0", "tickets"]);
  await go(750, 190);
  await act();
  assert.deepEqual(await status(), ["0:0", "signed"]);
  assert.match(
    await page.locator("#modal-content").innerText(),
    /一把歪歪的傘/,
  );
  await close();
  await click("#journal");
  assert.equal(
    await page
      .locator('[data-achievement="umbrella"]')
      .getAttribute("data-earned"),
    "true",
  );
  await close();
  await go(870, 310);
  await act();
  await page.waitForTimeout(1000);
  await advance(26);
  assert.match(await page.locator("#modal-content").innerText(), /趕上了/);
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await advance(3);
    assert(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth + 1),
    );
    await shot("zh-" + width);
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS: borrowed umbrella, hang/take back, two decades, new ticket stubs, reload, ledger, journal, optional ending.",
  );
} finally {
  await browser.close();
}
