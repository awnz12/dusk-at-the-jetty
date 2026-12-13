// Tiny WebAudio synth for Dusk at the Jetty: waves, splashes, reel clicks,
// bite blips and catch chimes. No audio files, everything is generated.
export class JettyAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.waves = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.startWaves();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  noiseBuffer(seconds = 1) {
    const rate = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, rate * seconds, rate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  startWaves() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(2);
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.035;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    lfo.start();
    this.waves = src;
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, freq, vol, type = 'bandpass', delay = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(Math.max(0.2, dur));
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  cast() { this.noise(0.35, 1400, 0.12); }
  splash(big = false) { this.noise(big ? 0.5 : 0.28, 700, big ? 0.3 : 0.16, 'lowpass'); }
  plip() { this.tone(620, 0.12, 'sine', 0.12, 240); }
  bite() { this.tone(880, 0.1, 'triangle', 0.22); this.tone(1174, 0.14, 'triangle', 0.22, null, 0.09); }
  hook() { this.noise(0.15, 2000, 0.14); this.tone(440, 0.12, 'triangle', 0.16, 660); }
  reelClick() { this.noise(0.03, 2600, 0.05, 'highpass'); }
  strain() { this.tone(180, 0.16, 'sawtooth', 0.05, 150); }
  snap() { this.noise(0.12, 3000, 0.22, 'highpass'); this.tone(300, 0.3, 'triangle', 0.14, 110, 0.03); }
  escape() { this.splash(true); this.tone(392, 0.25, 'triangle', 0.12, 262, 0.05); }
  caught(rare = false) {
    const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784, 1046];
    notes.forEach((n, i) => this.tone(n, 0.22, 'triangle', 0.18, null, i * 0.09));
    this.splash(true);
  }
  coin() { this.tone(1568, 0.1, 'square', 0.06); this.tone(2093, 0.16, 'square', 0.06, null, 0.07); }
  buy() { this.coin(); this.tone(784, 0.18, 'triangle', 0.16, null, 0.12); }
  deny() { this.tone(196, 0.2, 'triangle', 0.14, 147); }
  dayEnd() { [392, 523, 659, 784].forEach((n, i) => this.tone(n, 0.4, 'triangle', 0.14, null, i * 0.16)); }
}
