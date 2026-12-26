import { innMix } from "./mix";
import type { InnWeather } from "../data/innAtmosphere";
import type { DetailId } from "../data/innDetails";
import stepSample from "../assets/audio/footstep_wood_000.ogg";
import bellSample from "../assets/audio/impactBell_heavy_000.ogg";
import { StudioAssetLoader } from "../shared/AssetLoader";
import sea from "../assets/audio/sea.mp3";
import rain from "../assets/audio/rain.mp3";
import clock from "../assets/audio/clock.mp3";
import piano from "../assets/audio/childhood.mp3";
import pour from "../assets/audio/pour.mp3";
import bucket from "../assets/audio/bucket.mp3";
import paper from "../assets/audio/paper.mp3";
/** All media is embedded. No network calls, microphone, autoplay or voice synthesis. */
type StepSurface = "wood" | "tatami" | "veranda";

type Track = "sea" | "rain" | "clock" | "piano";
const loops: Record<Track, string> = { sea, rain, clock, piano };

export class RyokanAudio {
  private ctx: AudioContext | null = null;
  private loader = new StudioAssetLoader();
  private samples = new Map<string, AudioBuffer>();
  private sampleVoices = new Set<AudioBufferSourceNode>();
  private tones = new Set<OscillatorNode>();
  private mix = innMix("clear", 1999, false, false);
  private tracks = (Object.keys(loops) as Track[]).map((name) => {
    const audio = new Audio(loops[name]);
    audio.loop = true;
    audio.preload = "none";
    return { name, audio };
  });
  private channels: {
    name: Track;
    gain: GainNode;
    filter?: BiquadFilterNode;
  }[] = [];
  private roomBus?: GainNode;
  private musicBus?: GainNode;
  private stepSide = 1;
  private active = false;
  private paused = true;
  private unavailable = false;
  private ready?: Promise<void>;
  enabled = true;
  music = true;
  constructor(private problem: (message: string) => void) {}

  private connectTracks(ctx: AudioContext) {
    // Media stays streamed from the embedded files. Use Web Audio gains even
    // on devices where the media element's volume is controlled by the OS.
    const room = (this.roomBus = ctx.createGain());
    const score = (this.musicBus = ctx.createGain());
    room.connect(ctx.destination);
    score.connect(ctx.destination);
    for (const { name, audio } of this.tracks) {
      const source = ctx.createMediaElementSource(audio);
      const gain = ctx.createGain();
      gain.gain.value = 0;
      const filter =
        name === "sea" || name === "rain"
          ? ctx.createBiquadFilter()
          : undefined;
      if (filter) {
        filter.type = "lowpass";
        filter.Q.value = -3;
        source.connect(filter).connect(gain);
      } else source.connect(gain);
      gain.connect(name === "piano" ? score : room);
      this.channels.push({ name, gain, filter });
    }
  }

  private async loadSamples(ctx: AudioContext) {
    for (const [id, url] of [
      ["step", stepSample],
      ["bell", bellSample],
      ["paper", paper],
      ["pour", pour],
      ["bucket", bucket],
    ]) {
      const buffer = await this.loader.loadAudioBufferOrNull(ctx, id, url);
      if (buffer) this.samples.set(id, buffer);
    }
  }

  async unlock() {
    if (this.unavailable) return;
    this.active = true;
    if (!this.enabled) return;
    this.paused = false;
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.connectTracks(this.ctx);
      }
      // Resume and request playback in the original pointer/keyboard gesture.
      const running = this.ctx.resume();
      this.ready ??= this.loadSamples(this.ctx);
      await Promise.all([running, this.sync(), this.ready]);
    } catch (e) {
      this.unavailable = true;
      this.pause();
      this.problem(e instanceof Error ? e.message : "Audio unavailable");
    }
  }

  private async sync() {
    this.applyMix();
    await Promise.all(
      this.tracks.map(async ({ name, audio }) => {
        if (
          !this.active ||
          this.paused ||
          !this.enabled ||
          (name === "piano" && !this.music)
        ) {
          audio.pause();
        } else if (audio.paused) {
          try {
            await audio.play();
          } catch (e) {
            if (
              audio.paused &&
              e instanceof DOMException &&
              e.name === "AbortError"
            )
              return;
            this.problem(
              e instanceof Error ? e.message : "Audio playback unavailable",
            );
          }
        }
      }),
    );
  }

  private applyMix() {
    if (!this.ctx || this.paused) return;
    const t = this.ctx.currentTime;
    for (const { name, gain, filter } of this.channels) {
      const level = name === "piano" && !this.music ? 0 : this.mix.levels[name];
      gain.gain.setTargetAtTime(level, t, name === "piano" ? 0.38 : 0.28);
      if (filter) {
        filter.frequency.setTargetAtTime(
          name === "rain" ? this.mix.rainCutoff : this.mix.seaCutoff,
          t,
          0.21,
        );
      }
    }
  }

  // Leave the opening of a page turn or the clink of a cup unobstructed.
  // Walking never triggers this envelope, even when steps repeat rapidly.
  private foreground() {
    if (
      !this.ctx ||
      !this.roomBus ||
      !this.musicBus ||
      this.paused ||
      !this.enabled
    )
      return;
    const now = this.ctx.currentTime;
    const dip = (gain: AudioParam, level: number, hold: number) => {
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(level, now, 0.025);
      gain.setTargetAtTime(1, now + hold, 0.38);
    };
    dip(this.roomBus.gain, 0.48, 0.74);
    dip(this.musicBus.gain, 0.82, 0.48);
  }

  scene(weather: InnWeather, year: number, hasClock: boolean, outside = false, exposure = 0) {
    this.mix = innMix(weather, year, hasClock, outside, exposure);
    this.applyMix();
  }
  async configure(sound: boolean, music: boolean, play = false) {
    this.enabled = sound;
    this.music = music;
    if (!sound) {
      this.pause();
      return;
    }
    if (play) await this.unlock();
    else await this.sync();
  }
  pause() {
    this.paused = true;
    this.sampleVoices.forEach((v) => v.stop());
    this.sampleVoices.clear();
    this.tones.forEach((v) => v.stop());
    this.tones.clear();
    this.tracks.forEach(({ audio }) => audio.pause());
    const ctx = this.ctx;
    if (!ctx) return;
    for (const bus of [this.roomBus, this.musicBus]) {
      bus?.gain.cancelScheduledValues(ctx.currentTime);
      bus?.gain.setValueAtTime(1, ctx.currentTime);
    }
    if (ctx.state === "running")
      void ctx.suspend().catch((e) => this.problem(String(e)));
  }
  async resume() {
    if (this.active && this.enabled && this.paused) await this.unlock();
  }
  private trackTone(tone: OscillatorNode, gain: GainNode) {
    this.tones.add(tone);
    tone.onended = () => {
      this.tones.delete(tone);
      tone.disconnect();
      gain.disconnect();
    };
  }
  cue(
    kind: "step" | "turn" | "pickup" | "locked" | "win",
    surface: StepSurface = "wood",
  ) {
    if (
      !this.ctx ||
      !this.enabled ||
      this.paused ||
      this.ctx.state !== "running"
    )
      return;
    if (kind === "step") {
      this.stepSide *= -1;
      const gain =
        surface === "tatami" ? 0.078 : surface === "veranda" ? 0.115 : 0.1;
      const cutoff =
        surface === "tatami"
          ? 1280
          : surface === "veranda"
            ? 4700
            : this.mix.stepCutoff;
      const rate =
        this.mix.stepRate +
        this.stepSide * 0.026 -
        (surface === "veranda" ? 0.06 : 0);
      if (this.sample("step", gain, rate, cutoff)) return;
    }
    if (kind !== "step") this.foreground();
    if (kind === "pickup") this.paperCue(0.28);
    const c = this.ctx,
      t = c.currentTime;
    const notes =
      kind === "win"
        ? [196, 246.94, 293.66, 392]
        : kind === "pickup"
          ? [392, 587.33]
          : kind === "turn"
            ? [196, 220, 293.66]
            : kind === "locked"
              ? [94]
              : [130];
    notes.forEach((freq, i) => {
      const o = c.createOscillator(),
        g = c.createGain();
      this.trackTone(o, g);
      o.type = "sine";
      o.frequency.setValueAtTime(freq, t + i * 0.1);
      if (kind === "step")
        o.frequency.exponentialRampToValueAtTime(65, t + 0.065);
      const duration = kind === "step" ? 0.1 : kind === "locked" ? 0.15 : 1.5;
      o.connect(g);
      g.connect(c.destination);
      g.gain.setValueAtTime(0, t + i * 0.1);
      g.gain.linearRampToValueAtTime(
        kind === "step" ? 0.045 : 0.032,
        t + i * 0.1 + 0.012,
      );
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.1 + duration);
      o.start(t + i * 0.1);
      o.stop(t + i * 0.1 + duration + 0.02);
    });
    if (kind === "turn") this.paperCue(0.32);
  }
  private paperCue(volume: number) {
    this.sample("paper", volume);
  }
  private sample(
    id: string,
    gain: number,
    rate = 1,
    cutoff?: number,
    delay = 0,
  ) {
    const c = this.ctx,
      b = this.samples.get(id);
    if (!c || !b || !this.enabled || this.paused || this.sampleVoices.size >= 8)
      return false;
    const src = c.createBufferSource(),
      volume = c.createGain();
    src.buffer = b;
    src.playbackRate.value = rate;
    volume.gain.value = gain;
    const filter = cutoff ? c.createBiquadFilter() : undefined;
    if (filter && cutoff) {
      filter.type = "lowpass";
      filter.frequency.value = cutoff;
      filter.Q.value = 0.35;
      src.connect(filter);
      filter.connect(volume);
    } else src.connect(volume);
    volume.connect(c.destination);
    this.sampleVoices.add(src);
    src.onended = () => {
      this.sampleVoices.delete(src);
      src.disconnect();
      filter?.disconnect();
      volume.disconnect();
    };
    src.start(c.currentTime + delay);
    return true;
  }
  private nextHorn = 0;
  // The low reed, a slightly detuned companion and their reflections off
  // the seawall share one breath. The existing pause path stops all voices.
  ferry() {
    const c = this.ctx;
    if (!c || !this.enabled || this.paused || c.state !== "running" || c.currentTime < this.nextHorn) return;
    this.nextHorn = c.currentTime + 4;
    const start = c.currentTime + .38;
    for (const [frequency, level, delay] of [
      [123, .022, 0], [184.25, .016, .04], [246.8, .006, .08],
      [369.6, .003, .09], [123.9, .005, .43], [185, .003, .48],
    ]) {
      const o = c.createOscillator(), g = c.createGain(), t = start + delay;
      this.trackTone(o, g);
      o.frequency.setValueAtTime(frequency * .975,t);
      o.frequency.exponentialRampToValueAtTime(frequency,t+.24);
      o.frequency.linearRampToValueAtTime(frequency*.99,t+1.78);
      g.gain.setValueAtTime(0,t);
      g.gain.linearRampToValueAtTime(level,t+.3);
      g.gain.linearRampToValueAtTime(level*.87,t+.97);
      g.gain.exponentialRampToValueAtTime(.0001,t+2.18);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t+2.2);
    }
  }

  object(id: "fabric" | "tickets" | "radio" | "boots" | "chime" | "curtain" | DetailId) {
    const c = this.ctx;
    if (!c || !this.enabled || this.paused || c.state !== "running") return;
    if (id === "curtain") {
      this.cue("turn");
      return;
    }
    this.foreground();
    if (id === "fabric" || id === "stand") {
      this.sample("paper", .15, .72, 2600);
      this.sample("step", .095, 1.42, 3600, .27);
      return;
    }
    if (id === "tickets") {
      this.sample("paper", .24, .97, 5000);
      this.sample("paper", .13, 1.23, 5800, .4);
      return;
    }
    if (id === "tea") {
      this.sample("pour", 0.42);
      this.sample("bell", 0.086, 2.5, 6400, 1.48);
      return;
    }
    if (id === "well" || id === "barrel") {
      const well = id === "well";
      this.sample("step", 0.085, well ? 0.65 : 0.89, 1250);
      this.sample("bucket", well ? 0.31 : 0.27, well ? 0.94 : 1.12, 6000, 0.08);
      return;
    }
    if (id === "rail") {
      this.sample("step", 0.075, 0.76, 960);
      return;
    }
    if (id === "ledger") {
      this.paperCue(0.33);
      return;
    }
    if (id === "boots") {
      this.sample("step", 0.16, 0.95, 3200);
      this.sample("step", 0.13, 0.86, 2900, 0.19);
      return;
    }
    if (id === "chime") {
      if (!this.sample("bell", 0.19, 1.83)) this.cue("pickup");
      return;
    }
    // A short tuning sweep from the old radio.
    const o = c.createOscillator(),
      g = c.createGain();
    this.trackTone(o, g);
    o.type = "triangle";
    o.frequency.setValueAtTime(440, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(350, c.currentTime + 0.3);
    g.gain.setValueAtTime(0, c.currentTime);
    g.gain.linearRampToValueAtTime(0.034, c.currentTime + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.7);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + 0.72);
  }
  destroy() {
    this.pause();
    this.active = false;
    if (this.ctx) void this.ctx.close().catch((e) => this.problem(String(e)));
  }
}
