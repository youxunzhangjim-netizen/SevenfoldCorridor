import { chromium } from "playwright";
import { readFile, mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const zh = process.argv.includes("--zh");
const out = zh ? "reports/red-umbrella-zh" : "reports/red-umbrella";
await mkdir(out, { recursive: true });
const type = await readFile(
  zh ? "src/assets/fonts/noto.woff2" : "src/assets/fonts/cormorant.ttf",
  "base64",
);
const mono = await readFile("src/assets/fonts/plex.ttf", "base64");
const captions = zh
  ? [
      ["1989", "誰把紅傘忘在這裡了？"],
      ["1989", "我把它掛在海邊的欄杆上。"],
      ["", "我繞著古井走了一圈。"],
      ["1999", "這把傘是誰補的？"],
    ]
  : [
      ["1989", "Someone left a red umbrella."],
      ["1989", "I hung it by the sea."],
      ["", "Once around the well…"],
      ["1999", "Who mended it?"],
    ];
const b = await chromium.launch();
try {
  const p = await b.newPage({
    viewport: { width: 360, height: 640 },
    deviceScaleFactor: 3,
  });
  await p.setContent(`<style>
 @font-face{font-family:Inn;src:url(data:font/${zh ? "woff2" : "ttf"};base64,${type})}
 @font-face{font-family:Date;src:url(data:font/ttf;base64,${mono})}
 *{box-sizing:border-box}
 body{margin:0;font-family:Inn;color:#f5ebcf;text-align:center;font-synthesis:none}
 header,footer{position:absolute;width:100%;background:#202e29}
 header{top:0;height:112px;font-size:24px;line-height:32px;padding-top:56px;letter-spacing:.25px}
 footer{top:472px;bottom:0;padding:19px 40px 0}
 time{height:21px;display:block;font:14px/21px Date;letter-spacing:2px;color:#d2b784}
 p{font-size:${zh ? 18 : 20}px;line-height:${zh ? 28 : 24}px;margin:5px auto 0;text-wrap:balance}
 </style><header>${zh ? "回廊七日" : "Sevenfold Corridor"}</header><footer><time></time><p></p></footer>`);
  for (const [i, [year, words]] of captions.entries()) {
    await p.evaluate(
      async ([year, words]) => {
        document.querySelector("time").textContent = year;
        document.querySelector("p").textContent = words;
        const fonts = await Promise.all([
          document.fonts.load(
            "24px Inn",
            document.querySelector("header").textContent,
          ),
          document.fonts.load("20px Inn", words),
          document.fonts.load("14px Date", "1989"),
        ]);
        if (
          fonts.some(
            (list) => !list.length || list.some((f) => f.status !== "loaded"),
          )
        )
          throw Error("Missing typeface");
      },
      [year, words],
    );
    const bounds = await p.locator("p").boundingBox();
    assert(bounds.y + bounds.height <= 575);
    await p.screenshot({
      path: out + "/frame" + i + ".png",
      omitBackground: true,
    });
  }
} finally {
  await b.close();
}
