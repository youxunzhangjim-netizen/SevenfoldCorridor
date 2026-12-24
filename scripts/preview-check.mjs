import { chromium } from "playwright";
import fs from "node:fs/promises";
import assert from "node:assert/strict";
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ locale: "zh-TW", viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
try {
await page.goto("http://127.0.0.1:4179");
assert.equal(await page.locator("html").getAttribute("lang"), "en");
await page.evaluate(() => document.fonts.ready);
await page.locator("#modal-content .primary").click();
await page.waitForTimeout(600);
await page.screenshot({ path: "reports/desktop-en.png" });
const folded=await page.locator("#field-panel").boundingBox();
await page.locator("#field-panel").hover();
await page.waitForTimeout(150);
assert((await page.locator("#field-panel").boundingBox()).width > folded.width);
assert(await page.locator("#papers .paper").first().isVisible());
await page.locator("#papers .paper").first().focus();
assert(await page.locator("#papers .paper").first().getAttribute("aria-label"));
await page.screenshot({path:"reports/field-notes-hover.png"});
await page.locator("#map").focus();
await page.mouse.move(20,400);
await page.locator("#language").click();
assert.equal(await page.locator("html").getAttribute("lang"), "zh-Hant");
await page.screenshot({ path: "reports/desktop-zh.png" });
await page.goto("http://127.0.0.1:4179?lang=en");
assert.equal(await page.locator("html").getAttribute("lang"), "en");
await page.goto("http://127.0.0.1:4179");
assert.equal(await page.locator("html").getAttribute("lang"), "zh-Hant");
const mobile = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
});
mobile.on("pageerror", (e) => errors.push(e.message));
await mobile.goto("http://127.0.0.1:4179");
await mobile.evaluate(() => document.fonts.ready);
await mobile.locator("#modal-content .primary").click();
await mobile.screenshot({ path: "reports/mobile-en.png" });
assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
const mapBox=await mobile.locator("#map").boundingBox();
const zoom=await mobile.locator('.zoom').boundingBox();
const year=await mobile.locator('#field-panel').boundingBox();
assert(year.y + year.height <= zoom.y, 'The year label must leave the zoom controls exposed.');

assert(mapBox.height>680,"Mobile drawing should occupy most of the viewport");
for (const selector of ['[data-dir="up"]', '[data-dir="left"]', '[data-dir="down"]', '[data-dir="right"]', '#interact']) {
  const button = await mobile.locator(selector).boundingBox();
  assert(button.width >= 44 && button.height >= 44, selector + ' must be easy to tap');
  assert(button.y >= mapBox.y + mapBox.height && button.y + button.height <= 844, selector + ' must fit below the drawing');
}

await mobile.locator("#field-notes").click();
assert(await mobile.locator("#papers .paper").first().isVisible());
await mobile.locator("#field-notes").click();
await mobile.locator("#language").click();
await mobile.screenshot({ path: "reports/mobile-zh.png" });
console.log(
  JSON.stringify(
    {
      errors,
      desktop: await page.locator("#map").getAttribute("data-position"),
      mobileOverflow: await mobile.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
    },
    null,
    2,
  ),
);
assert.deepEqual(errors,[]);
} finally { await browser.close(); }
