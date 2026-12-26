import {readGameShell} from './identity.mjs';
import {verifyProductionAssets,optionalGeneratedAssets} from './production-assets.mjs';
await verifyProductionAssets();
import { build } from "esbuild";
import fs from "node:fs/promises";
import crypto from "node:crypto";
await fs.mkdir("dist", { recursive: true });
await fs.mkdir("reports", { recursive: true });
const rows = JSON.parse(await fs.readFile("src/assets/manifest.json", "utf8"));
for (const row of rows) {
  const b = await fs.readFile("src/assets/" + row.file);
  if (crypto.createHash("sha256").update(b).digest("hex") !== row.sha256)
    throw Error("Asset changed: " + row.file);
}
let fonts = "";
for (const [name, file, type] of [
  ["HotelText", "noto.woff2", "woff2"],
  ["Literary", "cormorant.ttf", "truetype"],
  ["Mono", "plex.ttf", "truetype"],
]) {
  const data = await fs.readFile("src/assets/fonts/" + file);
  fonts += `@font-face{font-family:${name};src:url(data:font/${type === "woff2" ? "woff2" : "ttf"};base64,${data.toString("base64")}) format('${type}');font-display:swap;}`;
}
const bundle = await build({plugins:[optionalGeneratedAssets],
  entryPoints: ["src/SevenfoldCorridor.ts"],
  bundle: true,
  write: false,
  minify: true,
  format: "iife",
  target: "es2022",
  loader: { ".ogg":"dataurl", ".webp":"dataurl",".png":"dataurl", ".jpg": "dataurl", ".mp3": "dataurl" },
});
const js = bundle.outputFiles[0].text.replaceAll("</script", "<\\/script");
const css = fonts + (await fs.readFile("src/styles.css", "utf8"));
let fontNotices = "";
// Keep the bundled notices identical on Windows and Cloudflare's Linux builder.
const licenseFiles = (await fs.readdir("licenses")).sort((a, b) => a.localeCompare(b, "en"));
for (const name of licenseFiles)
  if (name.endsWith(".txt"))
    fontNotices +=
      "\n\n" + name + "\n" + (await fs.readFile("licenses/" + name, "utf8"));
const notices =
  "SEVENFOLD CORRIDOR — YFind Digital Studio\n\n" +
  rows
    .map(
      (r) =>
        `${r.file}\n${r.author} · ${r.license}\n${r.source}\nChanges: ${r.changes}\n`,
    )
    .join("\n") +
  "\n'Childhood' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au\nhttps://creativecommons.org/licenses/by/4.0/\n\nFonts: Noto Serif TC, Cormorant, IBM Plex Mono — SIL OFL 1.1.\n" +
  fontNotices;
const embeddedNotices = notices.replace(/\r\n?/g, "\n").replace(/[ \t]+$/gm, "").replaceAll("-->", "-- >");
const html = (await readGameShell())
  .replace("<!-- APP_STYLE -->", () => "<style>" + css + "</style>")
  .replace("<!-- APP_SCRIPT -->", () => "<script>" + js + "</script>")
  .replace(
    "</head>",
    () => "<!--\n" + embeddedNotices + "-->\n</head>",
  );
await fs.writeFile("SevenfoldCorridor.html", html);
await fs.writeFile("dist/index.html", html);
await fs.writeFile("THIRD_PARTY_NOTICES.txt", notices);
await fs.writeFile("dist/THIRD_PARTY_NOTICES.txt", notices);
await fs.mkdir("dist/licenses", { recursive: true });
// Remove only stale generated HTML license snapshots; source evidence lives outside dist.
for (const name of await fs.readdir("dist/licenses"))
  if (name.endsWith(".html") && !name.includes("/") && !name.includes("\\"))
    await fs.unlink("dist/licenses/" + name);
for (const name of licenseFiles)
  if (name.endsWith(".txt"))
    await fs.copyFile("licenses/" + name, "dist/licenses/" + name);
const hash = crypto.createHash("sha256").update(js).digest("base64");
const headers = `/*\n  Cache-Control: public, no-transform, max-age=0, must-revalidate\n  Content-Security-Policy: default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n`;
await fs.writeFile("public/_headers", headers);
await fs.writeFile("dist/_headers", headers);
console.log(
  "Built standalone game:",
  Buffer.byteLength(html),
  "bytes. Assets verified:",
  rows.length,
);

// The identical, fully embedded file is available from the public download link.
await fs.copyFile('SevenfoldCorridor.html','dist/SevenfoldCorridor.html');
// Last release's standalone artifact is superseded; its URL redirects at the edge.
await fs.rm("dist/sevenfold_corridor.html", { force: true });
await fs.copyFile("public/_redirects", "dist/_redirects");
