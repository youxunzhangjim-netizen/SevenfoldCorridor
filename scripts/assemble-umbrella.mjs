import { chromium } from "playwright";
import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";

const zh = process.argv.includes("--zh");
const root = path.resolve(
  zh ? "reports/red-umbrella-zh" : "reports/red-umbrella",
);
const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";
const { fps, frames } = JSON.parse(
  await readFile(path.join(root, "record.json"), "utf8"),
);
assert.equal(frames, 420);
assert.equal(fps, 24);
// Recreate the cut's sound cues from the same recordings, envelopes and
// instrument as the playable game. The mix follows the cuts in the trailer.
const compiled = await build({
  entryPoints: ["src/audio/ryokan.ts"],
  bundle: true,
  format: "iife",
  globalName: "Inn",
  write: false,
  loader: { ".mp3": "dataurl", ".ogg": "dataurl" },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ offline: true });
  await page.addScriptTag({ content: compiled.outputFiles[0].text });
  const pcm = await page.evaluate(async () => {
    const rate = 48000,
      mix = new OfflineAudioContext(2, 17.5 * rate, rate);
    const room = new Inn.RyokanAudio((message) => {
      throw Error(message);
    });
    let t = 0;
    // Cue scheduling only. No live game state is changed.
    room.ctx = new Proxy(mix, {
      get(o, k) {
        if (k === "currentTime") return t;
        if (k === "state") return "running";
        const v = o[k];
        return typeof v === "function" ? v.bind(o) : v;
      },
    });
    room.paused = false;
    room.enabled = true;
    await room.loadSamples(mix);
    if (room.samples.size !== 5) throw Error("Missing sound recording");
    room.roomBus = mix.createGain();
    room.musicBus = mix.createGain();
    room.roomBus.connect(mix.destination);
    room.musicBus.connect(mix.destination);
    for (const track of room.tracks) {
      if (track.name === "clock") continue;
      const buffer = await mix.decodeAudioData(
        await (await fetch(track.audio.src)).arrayBuffer(),
      );
      const source = mix.createBufferSource();
      source.loop = true;
      source.buffer = buffer;
      const f = mix.createBiquadFilter();
      f.type = "lowpass";
      const gain = mix.createGain(),
        music = track.name === "piano",
        rain = track.name === "rain";
      source
        .connect(f)
        .connect(gain)
        .connect(music ? room.musicBus : room.roomBus);
      f.frequency.value = music ? 18500 : 1300;
      if (!music) {
        f.frequency.setTargetAtTime(4100, 4, 0.4);
        f.frequency.setTargetAtTime(1480, 9, 0.4);
        f.frequency.setTargetAtTime(4500, 12.45, 0.35);
      }
      const g = gain.gain;
      g.setValueAtTime(0, 0);
      g.linearRampToValueAtTime(music ? 0.22 : rain ? 0.063 : 0.021, 0.43);
      g.linearRampToValueAtTime(music ? 0.22 : rain ? 0.085 : 0.026, 3.7);
      g.linearRampToValueAtTime(music ? 0.19 : rain ? 0.095 : 0.076, 4.3);
      g.linearRampToValueAtTime(music ? 0.19 : rain ? 0.095 : 0.076, 8.6);
      g.linearRampToValueAtTime(music ? 0.23 : rain ? 0.021 : 0.025, 9.35);
      g.linearRampToValueAtTime(music ? 0.23 : rain ? 0 : 0.025, 10.1);
      g.linearRampToValueAtTime(music ? 0.2 : rain ? 0 : 0.094, 13);
      g.linearRampToValueAtTime(music ? 0.19 : rain ? 0 : 0.094, 16.2);
      g.linearRampToValueAtTime(0, 17.47);
      source.start(0);
    }
    for (const time of [
      0, 0.28, 0.55, 4.05, 4.31, 4.57, 4.83, 5.08, 9.07, 9.34, 9.6, 9.85, 10.12,
      10.4, 12.56, 12.82, 13.08, 13.34, 13.6,
    ]) {
      t = time;
      room.cue(
        "step",
        time < 1 ? "tatami" : time < 9 || time >= 13 ? "veranda" : "wood",
      );
    }
    for (const time of [2.5, 6]) {
      t = time;
      room.object("fabric");
    }
    room.ferry();
    t = 9.75;
    room.cue("turn");
    const buffer = await mix.startRendering(),
      samples = new Int16Array(buffer.length * 2);
    let peak = 0;
    for (let ch = 0; ch < 2; ch++) {
      const a = buffer.getChannelData(ch);
      for (const s of a) peak = Math.max(peak, Math.abs(s));
    }
    if (!Number.isFinite(peak) || peak < 0.01) throw Error("Invalid sound mix");
    for (let ch = 0; ch < 2; ch++) {
      const a = buffer.getChannelData(ch);
      for (let i = 0; i < a.length; i++)
        samples[i * 2 + ch] = Math.round((27800 * a[i]) / peak);
    }
    const bytes = new Uint8Array(samples.buffer);
    let raw = "";
    for (let i = 0; i < bytes.length; i += 8192)
      raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(raw);
  });
  await writeFile(path.join(root, "mix.pcm"), Buffer.from(pcm, "base64"));
} finally {
  await browser.close();
}

const filters = ["[0:v]split=4[a][b][c][d]"];
const cuts = [0, 96, 216, 300, 420];
// Keep the camera inside the room, excluding the drafting ruler and clipped door labels.
for (const [i, crop] of [
  "crop=972:972:44:4",
  "crop=690:690:340:175",
  "crop=1080:1080:0:0",
  "crop=690:690:340:175",
].entries()) {
  filters.push(
    "[" +
      "abcd"[i] +
      "]trim=start_frame=" +
      cuts[i] +
      ":end_frame=" +
      cuts[i + 1] +
      ",setpts=PTS-STARTPTS," +
      crop +
      ",scale=1080:1080:flags=lanczos,setsar=1,pad=1080:1920:0:336[v" +
      i +
      "]",
  );
  filters.push(
    "[v" + i + "][" + (i + 1) + ":v]overlay=0:0:repeatlast=1[vout" + i + "]",
  );
}
filters.push(
  "[vout0][vout1][vout2][vout3]concat=n=4:v=1:a=0,format=yuv420p[video]",
);
execFileSync(
  ffmpeg,
  [
    "-v",
    "error",
    "-y",
    "-framerate",
    "24",
    "-i",
    "%04d.jpg",
    ...[0, 1, 2, 3].flatMap((i) => ["-i", "frame" + i + ".png"]),
    "-f",
    "s16le",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-i",
    "mix.pcm",
    "-filter_complex",
    filters.join(";"),
    "-map",
    "[video]",
    "-map",
    "5:a",
    "-c:v",
    "libx264",
    "-threads",
    "4",
    "-crf",
    "16",
    "-preset",
    "fast",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-movflags",
    "+faststart",
    zh ? "SevenfoldCorridor-Short.zh-Hant.mp4" : "SevenfoldCorridor-Short.mp4",
  ],
  { cwd: root, stdio: "inherit" },
);
