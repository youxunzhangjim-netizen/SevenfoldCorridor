import { chromium } from "playwright";
import fs from "node:fs/promises";
import assert from "node:assert/strict";
const browser = await chromium.launch();
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:4179");
  await page.locator("#modal-content .primary").click();
  await page.clock.install();
  const tick = (n) => page.clock.runFor(n);
  const pos = async () =>
    (await page.locator("#map").getAttribute("data-position"))
      .split(",")
      .map(Number);
  async function go(x, y) {
    const b = await page.locator("#map").boundingBox(),
      size = (await page.locator("#map").getAttribute("data-world")).split(",").map(Number),
      k = Math.min(b.width / size[0], b.height / size[1]);
    await page.mouse.click(
      b.x + (b.width - size[0] * k) / 2 + x * k,
      b.y + (b.height - size[1] * k) / 2 + y * k,
    );
    for (let i = 0; i < 24; i++) {
      await tick(700);
      const p = await pos();
      if (Math.hypot(p[0] - x, p[1] - y) < 18) return;
    }
    throw Error(
      "Route blocked " + JSON.stringify(await pos()) + " to " + [x, y],
    );
  }
  async function route(a) {
    for (const xy of a) await go(...xy);
  }
  await page.click("#journal");
  assert(await page.locator("#startNightRounds").isDisabled());
  await page.locator("#modal-content .primary").click();
  const r = JSON.parse(await fs.readFile("scripts/night-route.json", "utf8"));
  for (let i = 0; i < r.discover.length; i++) {
    await go(...r.discover[i]);
    if ([0, 3, 6, 8].includes(i)) {
      await page.keyboard.press("e");
      await tick(100);
    }
  }
  await page.reload();
  await page.locator("#modal-content .primary").click();
  await page.click("#journal");
  assert.equal(
    await page
      .locator('[data-achievement="props"]')
      .getAttribute("data-earned"),
    "true",
  );
  assert(await page.locator("#startNightRounds").isEnabled());
  await page.click("#startNightRounds");
  await page.locator("#modal-content .primary").click();
  assert.equal(await page.locator("#map").getAttribute("data-night"), "true");
  assert(await page.locator("#hint").isDisabled());
  assert(await page.locator("#blueprint").isDisabled());
  const before = await page.evaluate(() =>
    JSON.stringify(
      JSON.parse(localStorage.getItem("yfind.sevenfold.v1")).state,
    ),
  );
  for (const [name, n] of [
    ["boots", 1],
    ["radio", 2],
    ["chime", 3],
    ["curtain", 4],
  ]) {
    await route(r[name]);
    await page.keyboard.press("e");
    await tick(50);
    assert.equal(
      await page.locator("#map").getAttribute("data-night-step"),
      String(n),
    );
  }
  await route(r.exit);
  await page.keyboard.press("e");
  await tick(100);
  assert.equal(await page.locator("#map").getAttribute("data-night"), "false");
  assert.equal(
    await page.evaluate(() =>
      JSON.stringify(
        JSON.parse(localStorage.getItem("yfind.sevenfold.v1")).state,
      ),
    ),
    before,
  );
  await page.locator("#modal-content .primary").click();
  await page.click("#journal");
  assert.equal(
    await page
      .locator('[data-achievement="night"]')
      .getAttribute("data-earned"),
    "true",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "reports/achievements-mobile.png" });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.reload();
  await page.locator("#modal-content .primary").click();
  await page.click("#journal");
  assert.equal(
    await page
      .locator('[data-achievement="night"]')
      .getAttribute("data-earned"),
    "true",
  );
  assert.deepEqual(errors, []);
  await fs.writeFile(
    "reports/achievements-browser.json",
    JSON.stringify(
      {
        passed: true,
        checks: [
          "locked start",
          "four distinct prop interactions",
          "reload unlock",
          "four year-specific route steps",
          "real exit completion",
          "mobile journal",
          "persisted completion",
        ],
        errors,
      },
      null,
      2,
    ),
  );
  console.log("Sevenfold achievement checks passed");
} finally {
  await browser.close();
}
