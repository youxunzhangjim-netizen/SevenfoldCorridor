import { spawnSync, spawn } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
const run = (file, args) => {
  const r = spawnSync(file, args, { stdio: "inherit" });
  if (r.status !== 0)
    throw new Error(`${file} ${args.join(" ")} failed: ${r.status}`);
};
run(process.execPath, ["node_modules/typescript/bin/tsc", "--noEmit"]);
run(process.execPath, ["node_modules/vitest/vitest.mjs", "run"]);
run(process.execPath, ["scripts/build.mjs"]);
const audit = path.resolve(
  "scripts/audit-source.mjs",
);
// Audit authored source, not bundled third-party Zod internals or downloaded license evidence.
const auditDir = await fs.mkdtemp(
  path.join(os.tmpdir(), "sevenfold-source-audit-"),
);
await fs.cp("src", path.join(auditDir, "src"), { recursive: true });
await fs.cp("public", path.join(auditDir, "public"), { recursive: true });
const scan = spawnSync(process.execPath, [audit, auditDir, "--json"], {
  encoding: "utf8",
});
await fs.writeFile("reports/design-audit.json", scan.stdout);
if (scan.status !== 0) throw new Error(scan.stdout + scan.stderr);
console.log("Authored-source design and safety audit passed.");
let server = null;
try {
  await fetch("http://127.0.0.1:4179");
} catch (e) {
  server = spawn(process.execPath, ["scripts/preview.mjs"], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  await once(server.stdout, "data");
}
try {
  run(process.execPath, ["scripts/preview-check.mjs"]);
  run(process.execPath, ["scripts/verify-fonts.mjs"]);
  run(process.execPath, ["scripts/check-audio.mjs"]);
  run(process.execPath, ["scripts/browser-test.mjs"]);
  run(process.execPath, ["scripts/check-achievements.mjs"]);
  run(process.execPath, ["scripts/check-era-workshop.mjs"]);
  run(process.execPath,["scripts/check-fallback.mjs"]);
  run(process.execPath, ["scripts/check-umbrella.mjs"]);
  await fs.writeFile(
    "reports/verification.json",
    JSON.stringify(
      {
        passed: true,
        date: new Date().toISOString(),
        checks: [
          "strict typecheck",
          "deterministic unit tests",
          "standalone build and asset hashes",
          "anti-slop safety audit",
          "desktop and mobile previews",
          "offline music, weather, interaction balance and sound toggles",
          "input-only browser campaign",
          "umbrella detour, two eras, reversal, resume and second ending",
        ],
      },
      null,
      2,
    ),
  );
} finally {
  server?.kill();
}
