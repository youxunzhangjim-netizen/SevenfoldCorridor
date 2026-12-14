import type { InnWeather } from "../data/innAtmosphere";
import type { DetailId } from "../data/innDetails";
import stepSample from '../assets/audio/footstep_wood_000.ogg';
import bellSample from '../assets/audio/impactBell_heavy_000.ogg';
import {StudioAssetLoader} from '../shared/AssetLoader';
import sea from "../assets/audio/sea.mp3";
import rain from "../assets/audio/rain.mp3";
import clock from "../assets/audio/clock.mp3";
import piano from "../assets/audio/childhood.mp3";
import paper from "../assets/audio/paper.mp3";
/** All media is embedded. No network calls, microphone, autoplay or voice synthesis. */
type StepSurface = "wood" | "tatami" | "veranda";

export class RyokanAudio {
  private ctx: AudioContext | null = null;
  private loader=new StudioAssetLoader();
  private samples=new Map<string,AudioBuffer>();
  private sampleVoices=new Set<AudioBufferSourceNode>();
  private ambience = [sea, rain, clock, piano].map((url) => {
    const a = new Audio(url);
    a.loop = true;
    a.volume = 0;
    a.preload = "none";
    return a;
  });
  private oneShots: HTMLAudioElement[] = [];
  private targets = [0.2, 0, 0, 0.1];
  private ticker = 0;
  private stepRate = 1;
  private stepCutoff = 3600;
  private stepSide = 1;
  private active = false;
  private paused = true;
  private unavailable = false;
  enabled = true;
  music = true;
  constructor(private problem: (message: string) => void) {}
  async unlock() {
    if (this.unavailable) return;
    try {
      this.ctx ??= new AudioContext();
      if(!this.samples.size)for(const [id,url] of [['step',stepSample],['bell',bellSample]]){const buffer=await this.loader.loadAudioBufferOrNull(this.ctx,id,url);if(buffer)this.samples.set(id,buffer);}
      if (!this.samples.has("water")) this.samples.set("water", this.waterBuffer(this.ctx));
      await this.ctx.resume();
      this.active = true;
      this.paused = false;
      await this.sync();
      if (!this.ticker) this.ticker = window.setInterval(() => this.fade(), 80);
    } catch (e) {
      this.unavailable = true;
      this.problem(e instanceof Error ? e.message : "Audio unavailable");
    }
  }
  private async sync() {
    if (!this.active || this.paused || !this.enabled) {
      this.ambience.forEach((a) => a.pause());
      return;
    }
    await Promise.all(
      this.ambience.map((a, i) =>
        i === 3 && !this.music
          ? Promise.resolve(a.pause())
          : a.play().catch((e) => {
              this.problem(
                e instanceof Error ? e.message : "Audio playback unavailable",
              );
            }),
      ),
    );
  }
  private fade() {
    this.ambience.forEach((a, i) => {
      const target =
        this.enabled && !this.paused && (i !== 3 || this.music)
          ? this.targets[i]
          : 0;
      a.volume = Math.max(0, Math.min(1, a.volume + (target - a.volume) * 0.1));
    });
  }
  scene(weather: InnWeather, year: number, hasClock: boolean, outside = false) {
    const earlier = Math.max(0, Math.min(1, (1999 - year) / 50));
    this.stepRate = 1 - earlier * .13;
    this.stepCutoff = weather === "rain" ? 2200 : weather === "overcast" ? 3000 : 4300;
    const surf = weather === "rain" ? .12 : weather === "overcast" ? .165 : .21;
    this.targets = [
      outside ? surf + .075 : surf * .68,
      weather === "rain" ? (outside ? .24 : .095) : 0,
      hasClock ? (outside ? .012 : .04 + earlier * .018) : 0,
      outside ? .037 : .07 + earlier * .034,
    ];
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
    this.sampleVoices.forEach(v=>v.stop());this.sampleVoices.clear();
    this.oneShots.forEach((a) => a.pause());
    this.oneShots = [];
    this.ambience.forEach((a) => a.pause());
    if (this.ctx?.state === "running")
      void this.ctx.suspend().catch((e) => this.problem(String(e)));
  }
  async resume() {
    if (this.active && this.enabled) await this.unlock();
  }
  cue(kind: "step" | "turn" | "pickup" | "locked" | "win", surface: StepSurface = "wood") {
    if (
      !this.ctx ||
      !this.enabled ||
      this.paused ||
      this.ctx.state !== "running"
    )
      return;
    if (kind === "step") {
      this.stepSide *= -1;
      const gain = surface === "tatami" ? .063 : surface === "veranda" ? .10 : .09;
      const cutoff = surface === "tatami" ? 1280 : surface === "veranda" ? 4700 : this.stepCutoff;
      const rate = this.stepRate + this.stepSide * .026 - (surface === "veranda" ? .06 : 0);
      if (this.sample("step", gain, rate, cutoff)) return;
    }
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
    if (kind === "turn") this.paperCue(.18);
  }
  private paperCue(volume: number) {
    if (!this.enabled || this.paused) return;
    const sound = new Audio(paper);
    this.oneShots.push(sound);
    sound.onended = () => {
      this.oneShots = this.oneShots.filter(a => a !== sound);
    };
    sound.volume = volume;
    void sound.play().catch(e => this.problem(String(e)));
  }
  private waterBuffer(context: AudioContext) {
    const buffer = context.createBuffer(1, Math.floor(context.sampleRate * .96), context.sampleRate);
    const channel = buffer.getChannelData(0);
    let seed = 713, smooth = 0;
    for (let i = 0; i < channel.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const t = i / channel.length;
      smooth += (seed / 4294967296 * 2 - 1 - smooth) * .28;
      const envelope = Math.sin(Math.PI * t) * (.56 + .44 * Math.sin(t * 58) ** 2);
      channel[i] = smooth * envelope;
    }
    return buffer;
  }
  private sample(id:string, gain:number, rate=1, cutoff?:number){
    const c=this.ctx,b=this.samples.get(id);
    if(!c||!b||!this.enabled||this.paused||this.sampleVoices.size>=8)return false;
    const src=c.createBufferSource(), volume=c.createGain();
    src.buffer=b;src.playbackRate.value=rate;volume.gain.value=gain;
    const filter = cutoff ? c.createBiquadFilter() : undefined;
    if (filter && cutoff) {
      filter.type="lowpass";filter.frequency.value=cutoff;filter.Q.value=.35;
      src.connect(filter);filter.connect(volume);
    } else src.connect(volume);
    volume.connect(c.destination);this.sampleVoices.add(src);
    src.onended=()=>{this.sampleVoices.delete(src);src.disconnect();filter?.disconnect();volume.disconnect();};
    src.start();return true;
  }
  object(id: "radio" | "boots" | "chime" | "curtain" | DetailId) {
    if (id === "rail") return;
    if (id === "well" || id === "barrel" || id === "tea") {
      this.sample("water", id === "tea" ? .06 : .09, id === "tea" ? 1.16 : .86, 1700);
      if (id === "tea") this.sample("bell", .024, 2.3);
      return;
    }
    if (id === "ledger") { this.paperCue(.1); return; }
    if(id==='boots'){this.cue('step');return;}if(id==='chime'&&this.sample('bell',.075,1.9))return;
    if(id==='curtain'){this.cue('turn');return;}
    const c=this.ctx;if(!c||!this.enabled||this.paused)return;const o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.setValueAtTime(440,c.currentTime);o.frequency.exponentialRampToValueAtTime(350,c.currentTime+.3);g.gain.setValueAtTime(0,c.currentTime);g.gain.linearRampToValueAtTime(.018,c.currentTime+.06);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.7);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.72);
  }
  destroy() {
    this.pause();
    clearInterval(this.ticker);
    if (this.ctx) void this.ctx.close().catch((e) => this.problem(String(e)));
  }
}
