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
      this.tone(arp[this.step % arp.length], 0.16, 'triangle', 0.013);
      if (this.step % 4 === 0) this.tone(73.42, 0.28, 'sine', 0.02);
      this.step++;
    }, 220);
  }
  tone(f, d, t = 'triangle', v = 0.045, s = null, dl = 0) {
    if (!this.on || !this.ctx) return;
    const now = this.ctx.currentTime + dl;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = t; o.frequency.setValueAtTime(f, now);
    if (s) o.frequency.exponentialRampToValueAtTime(Math.max(40, s), now + d);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(v, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + d);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(now); o.stop(now + d + 0.02);
  }
  cardSelect() { this.tone(520, 0.06, 'triangle', 0.04, 680); }
  cardMerge() {
    this.tone(440, 0.12, 'triangle', 0.06, 587);
    this.tone(659, 0.18, 'triangle', 0.06, 880, 0.07);
  }
  hit(weak = false) {
    this.tone(weak ? 240 : 175, 0.08, 'triangle', 0.045, 90);
    if (weak) this.tone(740, 0.11, 'sine', 0.035, 980, 0.03);
  }
  heal() { [440, 587, 740].forEach((f, i) => this.tone(f, 0.18, 'sine', 0.045, null, i * 0.06)); }
  ult() { [293.66, 440, 587.33, 880].forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.065, f * 1.04, i * 0.055)); }
  gateCharge(r) {
    const base = r === 'mythic' ? 370 : r === 'legendary' ? 330 : r === 'epic' ? 293 : 246;
    this.tone(base, 0.75, 'triangle', 0.06, base * 1.5);
    this.tone(base * 1.5, 0.55, 'sine', 0.045, base * 2, 0.25);
  }
  reveal(r) {
    const notes = r === 'mythic' ? [440, 587, 740, 880, 1175]
      : r === 'legendary' ? [440, 587, 740, 880]
      : r === 'epic' ? [440, 587, 740] : [370, 440];
    notes.forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.06, null, i * 0.065));
  }
  victory() { [440, 587.33, 739.99, 880, 1174.66].forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.06, null, i * 0.08)); }
}

export const sfx = new SoundEngine();
