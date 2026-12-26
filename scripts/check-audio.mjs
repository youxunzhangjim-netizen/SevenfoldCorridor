import assert from "node:assert/strict";
import { build } from "esbuild";
import { chromium } from "playwright";

// Exercise the real embedded clips and Web Audio graph without exposing game
// internals on the published site. Use the audio clock, not a mocked game clock.
const bundle = await build({
  entryPoints: ["src/audio/ryokan.ts"], bundle: true, write: false,
  globalName: "Inn", format: "iife", loader: { ".ogg": "dataurl", ".mp3": "dataurl" },
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ offline: true });
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  await page.setContent("<button>Start</button>");
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await page.evaluate(() => {
    window.problems = [];
    const room = new Inn.RyokanAudio(error => window.problems.push(error));
    room.scene("rain", 1999, true, true);
    window.room = room;
    document.querySelector("button").onclick = () => { window.started = room.unlock(); };
  });
  await page.click("button");
  const result = await page.evaluate(async () => {
    const room = window.room;
    await window.started;
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const analyser = room.ctx.createAnalyser();
    analyser.fftSize = 4096;
    room.musicBus.connect(analyser);
    const levels = Object.fromEntries(room.channels.map(c => [c.name, c.gain.gain]));
    await wait(1650);
    const waveform = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(waveform);
    const playing = waveform.some(x => Math.abs(x) > .0001);
    const rainy = [levels.piano.value, levels.rain.value, levels.sea.value];
    room.cue("step");
    await wait(85);
    const steps = room.roomBus.gain.value;
    room.object("tea");
    await wait(135);
    const cue = [room.roomBus.gain.value, room.musicBus.gain.value];
    const pour = [...room.sampleVoices].some(v => v.buffer === room.samples.get("pour"));
    room.scene("clear", 1999, false, false);
    await wait(1800);
    const recovered = [room.roomBus.gain.value, room.musicBus.gain.value, levels.rain.value];
    await room.configure(true, false);
    const effectsOnly = room.tracks.every(({name, audio}) => audio.paused === (name === "piano"));
    room.object("well");
    const bucket = [...room.sampleVoices].some(v => v.buffer === room.samples.get("bucket"));
    room.object("fabric");
    room.ferry();
    room.ferry();
    const horn = room.tones.size === 6;
    room.pause();
    const quietHorn = !room.tones.size;
    const silent = room.tracks.every(({audio}) => audio.paused) && !room.sampleVoices.size;
    await room.configure(true, true, true);
    const restored = room.tracks.every(({audio}) => !audio.paused);
    room.destroy();
    return {horn, quietHorn, playing, rainy, steps, cue, pour, recovered, effectsOnly, bucket, silent, restored, problems:window.problems};
  });
  assert.deepEqual(errors.concat(result.problems), []);
  assert(result.playing && result.pour && result.bucket, "Missing music or interaction recording");
  const [piano, rain, sea] = result.rainy;
  assert(piano > .14 && rain > 0 && rain < .06 && sea < .05);
  assert.equal(result.steps, 1);
  assert(result.cue[0] < .6 && result.cue[1] > .75 && result.cue[1] < .94);
  assert(result.recovered[0] > .95 && result.recovered[1] > .95 && result.recovered[2] < .001);
  assert(result.horn && result.quietHorn, "The ferry should sound once and stop on pause");
  assert(result.effectsOnly && result.silent && result.restored);
  console.log("Offline audio: piano output, weather, interactions, fades, mute and resume verified.");
} finally {
  await browser.close();
}
