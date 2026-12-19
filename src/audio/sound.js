class SoundEngine {
  constructor() {
    this.ctx = null;
    this.on = true;
    this.bgmTimer = null;
    this.step = 0;
  }
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (!this.bgmTimer) this.startBgm();
  }
  startBgm() {
    const arp = [293.66, 311.13, 369.99, 392.00, 440.00, 392.00, 369.99, 311.13,
                 293.66, 369.99, 440.00, 466.16, 587.33, 466.16, 440.00, 369.99];
    this.bgmTimer = setInterval(() => {
      if (!this.on || !this.ctx || this.ctx.state !== 'running') return;
      this.tone(arp[this.step % arp.length], 0.2, 'triangle', 0.012);
      if (this.step % 4 === 0) this.tone(73.42, 0.34, 'sine', 0.022);
      this.step++;
    }, 230);
  }
  tone(f, d, t = 'triangle', v = 0.045, s = null, dl = 0) {
    if (!this.on || !this.ctx) return;
    const now = this.ctx.currentTime + dl;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = t; o.frequency.setValueAtTime(f, now);
    if (s) o.frequency.exponentialRampToValueAtTime(Math.max(30, s), now + d);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(v, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + d);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(now); o.stop(now + d + 0.03);
  }
  uiHover() { this.tone(1180, 0.035, 'sine', 0.014, 1420); }
  uiClick() {
    this.tone(620, 0.055, 'triangle', 0.032, 880);
    this.tone(1240, 0.045, 'sine', 0.018, 980, 0.015);
  }
  cardSelect() { this.tone(560, 0.07, 'triangle', 0.04, 780); }
  cardMerge() {
    this.tone(440, 0.14, 'triangle', 0.06, 587);
    this.tone(659, 0.2, 'sine', 0.055, 880, 0.06);
    this.tone(1174, 0.24, 'sine', 0.04, 1318, 0.11);
  }
  hit(weak = false) {
    this.tone(weak ? 260 : 175, 0.09, 'sawtooth', 0.035, 75);
    if (weak) this.tone(880, 0.14, 'sine', 0.04, 1320, 0.02);
  }
  heal() { [440, 587, 740, 880].forEach((f, i) => this.tone(f, 0.2, 'sine', 0.042, null, i * 0.055)); }
  ult() {
    this.tone(85, 0.45, 'sawtooth', 0.07, 42);
    [293.66, 440, 587.33, 880, 1174.66].forEach((f, i) => this.tone(f, 0.36, 'triangle', 0.06, f * 1.03, i * 0.05));
  }
  warpStart() {
    this.tone(90, 1.35, 'sine', 0.08, 320);
    this.tone(180, 1.25, 'triangle', 0.045, 640, 0.08);
    [587, 740, 880, 1174].forEach((f, i) => this.tone(f, 0.28, 'sine', 0.025, f * 1.15, 0.18 + i * 0.16));
  }
  warpBurst(rarity) {
    const isTop = rarity === 'mythic' || rarity === 'legendary';
    this.tone(isTop ? 65 : 95, isTop ? 0.85 : 0.45, 'sawtooth', isTop ? 0.11 : 0.06, 32);
    const chords = rarity === 'mythic'
      ? [293.66, 440, 587.33, 739.99, 880, 1174.66, 1479.98]
      : rarity === 'legendary'
        ? [293.66, 440, 587.33, 739.99, 880, 1174.66]
        : rarity === 'epic'
          ? [329.63, 440, 659.25, 880]
          : [392, 523.25, 659.25];
    chords.forEach((f, i) => this.tone(f, 0.55, 'triangle', 0.065, f * 1.015, i * 0.055));
  }
  reveal(r) {
    const notes = r === 'mythic' ? [440, 587, 740, 880, 1175, 1480]
      : r === 'legendary' ? [440, 587, 740, 880, 1175]
      : r === 'epic' ? [440, 587, 740] : [392, 523];
    notes.forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.058, null, i * 0.06));
  }
  victory() { [440, 587.33, 739.99, 880, 1174.66].forEach((f, i) => this.tone(f, 0.36, 'triangle', 0.06, null, i * 0.08)); }
}

export const sfx = new SoundEngine();
