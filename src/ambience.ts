import type { SeasonId } from './seasons';
const tuning = {
  spring: [164.81, 246.94, 680],
  summer: [146.83, 220, 490],
  autumn: [130.81, 196, 1060],
  winter: [110, 164.81, 820],
} as const;
export class Ambience {
  private context?: AudioContext;
  private volume?: GainNode;
  private voices: OscillatorNode[] = [];
  private air?: BiquadFilterNode;
  private active = false;
  private sleepTimer = 0;
  private season: SeasonId = 'autumn';
  private init() {
    const c = new AudioContext();
    this.context = c;
    const volume = c.createGain();
    volume.gain.value = 0;
    volume.connect(c.destination);
    this.volume = volume;
    const bed = c.createGain();
    bed.gain.value = 0.07;
    bed.connect(volume);
    this.voices = [0, 1].map((i) => {
      const v = c.createOscillator();
      v.type = 'sine';
      v.frequency.value = tuning[this.season][i]!;
      v.connect(bed);
      v.start();
      return v;
    });
    const length = Math.ceil(c.sampleRate * 3),
      buf = c.createBuffer(1, length, c.sampleRate);
    const wave = buf.getChannelData(0);
    for (let i = 0; i < length; i++) wave[i] = Math.random() * 2 - 1;
    const noise = c.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    this.air = c.createBiquadFilter();
    this.air.type = 'lowpass';
    this.air.Q.value = 0.25;
    this.air.frequency.value = tuning[this.season][2];
    const hiss = c.createGain();
    hiss.gain.value = 0.32;
    noise.connect(this.air);
    this.air.connect(hiss);
    hiss.connect(volume);
    noise.start();
  }
  async toggle() {
    if (!this.context) this.init();
    const c = this.context!;
    window.clearTimeout(this.sleepTimer);
    this.active = !this.active;
    try {
      await c.resume();
    } catch {
      this.active = false;
    }
    this.volume!.gain.setTargetAtTime(this.active ? 0.19 : 0, c.currentTime, 0.15);
    if (!this.active) this.sleepTimer = window.setTimeout(() => void c.suspend(), 800);
    return this.active;
  }
  setSeason(season: SeasonId) {
    this.season = season;
    const c = this.context;
    if (!c) return;
    this.voices.forEach((v, i) => v.frequency.setTargetAtTime(tuning[season][i]!, c.currentTime, 0.55));
    this.air?.frequency.setTargetAtTime(tuning[season][2], c.currentTime, 0.6);
  }
  ping(done: boolean) {
    const c = this.context;
    if (!c || !this.active || !this.volume) return;
    const v = c.createOscillator(),
      g = c.createGain(),
      t = c.currentTime;
    v.frequency.setValueAtTime(done ? 660 : 392, t);
    v.frequency.exponentialRampToValueAtTime(done ? 880 : 550, t + 0.15);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    v.connect(g);
    g.connect(this.volume);
    v.start();
    v.stop(t + 0.27);
    v.onended = () => {
      v.disconnect();
      g.disconnect();
    };
  }
  visibility() {
    if (document.hidden) void this.context?.suspend();
    else if (this.active) void this.context?.resume();
  }
}
