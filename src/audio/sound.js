class SoundEngine {
  constructor() {
    this.ctx = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.noiseBuf = null;
    this.on = true;
    this.musicVol = 0.7;
    this.sfxVol = 0.8;
    this.mood = 'hub'; // 'hub' | 'battle' | 'boss'
    this.bgmTimer = null;
    this.step = 0;
    this.extTracks = {}; // mood -> HTMLAudioElement | false
    this.activeExt = null;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain.gain.value = this.on ? this.musicVol : 0;
        this.sfxGain.gain.value = this.on ? this.sfxVol : 0;
        this.musicGain.connect(this.ctx.destination);
        this.sfxGain.connect(this.ctx.destination);
        this.noiseBuf = this.createNoiseBuffer();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (!this.bgmTimer) this.startBgm();
  }

  createNoiseBuffer() {
    if (!this.ctx) return null;
    const len = this.ctx.sampleRate * 0.5;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  applyVolumes() {
    if (this.activeExt) {
      this.activeExt.volume = this.on ? this.musicVol * 0.65 : 0;
    }
    if (!this.ctx || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.sfxGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(this.on ? this.musicVol : 0, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.on ? this.sfxVol : 0, now, 0.04);
  }

  setOn(enabled) {
    this.on = !!enabled;
    this.applyVolumes();
  }

  setMusicVolume(v) {
    this.musicVol = Math.max(0, Math.min(1, Number(v) || 0));
    this.applyVolumes();
  }

  setSfxVolume(v) {
    this.sfxVol = Math.max(0, Math.min(1, Number(v) || 0));
    this.applyVolumes();
  }

  tryExternalTrack() {
    // Procedural Egyptian Hijaz synthesis is active by default (zero unrequested 404/HEAD probes)
    return false;
  }

  playExternal(el) {
    if (this.activeExt && this.activeExt !== el) {
      this.activeExt.pause();
      this.activeExt.currentTime = 0;
    }
    this.activeExt = el;
    el.volume = this.on ? this.musicVol * 0.65 : 0;
    el.play().catch(() => {});
  }

  setMood(mood) {
    const next = ['hub', 'battle', 'boss'].includes(mood) ? mood : 'hub';
    if (this.mood === next) return;
    this.mood = next;
    this.step = 0;
    if (this.activeExt) {
      this.activeExt.pause();
      this.activeExt = null;
    }
    this.tryExternalTrack(next);
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
      this.startBgm();
    }
  }

  startBgm() {
    // D Phrygian Dominant (Hijaz) — warm Egyptian harp, battle pulse & boss ostinato
    const hubSeq = [293.66, 0, 369.99, 0, 440.00, 392.00, 0, 311.13, 293.66, 0, 466.16, 440.00, 0, 369.99, 0, 293.66];
    const batSeq = [293.66, 293.66, 369.99, 440.00, 392.00, 311.13, 293.66, 440.00, 466.16, 440.00, 392.00, 369.99, 311.13, 369.99, 440.00, 293.66];
    const bossSeq = [293.66, 311.13, 293.66, 369.99, 440.00, 466.16, 440.00, 369.99, 293.66, 311.13, 369.99, 466.16, 587.33, 466.16, 440.00, 311.13];
    const interval = this.mood === 'boss' ? 235 : this.mood === 'battle' ? 300 : 520;

    this.bgmTimer = setInterval(() => {
      if (!this.on || !this.ctx || this.ctx.state !== 'running') return;
      if (this.activeExt && !this.activeExt.paused) return; // External MP3 playing

      const seq = this.mood === 'boss' ? bossSeq : this.mood === 'battle' ? batSeq : hubSeq;
      const note = seq[this.step % seq.length];
      if (note > 0) {
        if (this.mood === 'boss') {
          this.tone(note, 0.22, 'sawtooth', 0.011, null, 0, 1100, true);
          this.tone(note * 0.5, 0.24, 'triangle', 0.012, null, 0, 520, true);
          if (this.step % 2 === 0) this.tone(92, 0.14, 'sine', 0.028, 44, 0, 260, true);
          if (this.step % 4 === 2) this.noiseBurst(0.04, 1800, 0.012, true);
        } else if (this.mood === 'battle') {
          this.tone(note, 0.24, 'triangle', 0.014, null, 0, 1250, true);
          if (this.step % 4 === 0 || this.step % 4 === 3) {
            this.tone(112, 0.14, 'sine', 0.022, 58, 0, 320, true);
          } else if (this.step % 2 === 1) {
            this.noiseBurst(0.03, 2200, 0.007, true);
          }
        } else {
          this.tone(note, 1.05, 'sine', 0.013, null, 0, 1050, true);
          this.tone(note * 0.5, 1.2, 'triangle', 0.0055, null, 0.05, 620, true);
        }
      }
      if (this.step % 8 === 0) {
        this.tone(73.42, this.mood === 'hub' ? 2.6 : 1.1, 'sine', 0.019, null, 0, 250, true);
      }
      this.step++;
    }, interval);
  }

  noiseBurst(dur, cutoff = 1800, vol = 0.03, isMusic = false, dl = 0) {
    if (!this.on || !this.ctx || !this.noiseBuf) return;
    const dest = isMusic ? this.musicGain : this.sfxGain;
    if (!dest) return;
    const now = this.ctx.currentTime + dl;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(cutoff, now);
    flt.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(flt); flt.connect(g); g.connect(dest);
    src.start(now); src.stop(now + dur + 0.02);
  }

  tone(f, d, t = 'triangle', v = 0.045, s = null, dl = 0, cutoff = 3200, isMusic = false) {
    if (!this.on || !this.ctx) return;
    const dest = isMusic ? this.musicGain : this.sfxGain;
    if (!dest) return;
    const now = this.ctx.currentTime + dl;
    const o = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(cutoff, now);
    o.type = t;
    o.frequency.setValueAtTime(f, now);
    if (s) o.frequency.exponentialRampToValueAtTime(Math.max(30, s), now + d);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(v, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, now + d);
    o.connect(flt); flt.connect(g); g.connect(dest);
    o.start(now); o.stop(now + d + 0.04);
  }

  uiHover() { this.tone(920, 0.036, 'sine', 0.01, 1080, 0, 2200); }
  uiClick() {
    this.tone(540, 0.055, 'triangle', 0.024, 720, 0, 2000);
    this.tone(1080, 0.045, 'sine', 0.013, 880, 0.012, 2400);
  }
  cardSelect() {
    // Tactile parchment card slide + crisp chime
    this.noiseBurst(0.07, 2400, 0.028);
    this.tone(520, 0.07, 'triangle', 0.026, 700, 0.01, 1900);
  }
  cardSwap() {
    this.noiseBurst(0.09, 1700, 0.032);
    this.tone(360, 0.06, 'sine', 0.022, 520, 0, 1500);
  }
  cardMerge() {
    this.noiseBurst(0.11, 3200, 0.025);
    this.tone(440, 0.16, 'triangle', 0.05, 587, 0, 2400);
    this.tone(659, 0.22, 'sine', 0.048, 880, 0.06, 2600);
    this.tone(1174, 0.28, 'sine', 0.036, 1318, 0.11, 3000);
  }
  bossHorn() {
    this.tone(98, 0.85, 'sawtooth', 0.055, 82, 0, 620);
    this.tone(146.83, 0.8, 'triangle', 0.045, 138, 0.08, 950);
    this.noiseBurst(0.28, 700, 0.03, false, 0.04);
  }
  staggerBreak() {
    // Crisp glass/stone shatter + resonant bell
    this.noiseBurst(0.18, 4200, 0.055);
    this.tone(140, 0.28, 'sawtooth', 0.055, 52, 0, 1200);
    this.tone(880, 0.26, 'triangle', 0.052, 1318, 0.04, 3000);
  }
  hit(weak = false) {
    // Physical impact thud + metallic ring on weak hits
    this.noiseBurst(0.065, weak ? 2600 : 1200, weak ? 0.048 : 0.034);
    this.tone(weak ? 260 : 170, 0.1, 'sawtooth', 0.032, 68, 0, 1400);
    if (weak) this.tone(920, 0.17, 'sine', 0.04, 1380, 0.02, 3000);
  }
  heal() { [440, 587, 740, 880].forEach((f, i) => this.tone(f, 0.24, 'sine', 0.036, null, i * 0.06, 2400)); }
  ult() {
    this.noiseBurst(0.22, 1600, 0.045);
    this.tone(82, 0.52, 'sawtooth', 0.062, 40, 0, 900);
    [293.66, 440, 587.33, 880, 1174.66].forEach((f, i) => this.tone(f, 0.38, 'triangle', 0.05, f * 1.02, i * 0.055, 2800));
  }
  warpStart() {
    this.tone(90, 1.35, 'sine', 0.06, 320, 0, 1200);
    this.tone(180, 1.25, 'triangle', 0.036, 640, 0.08, 1800);
    [587, 740, 880, 1174].forEach((f, i) => this.tone(f, 0.3, 'sine', 0.022, f * 1.15, 0.18 + i * 0.16, 2400));
  }
  warpBurst(rarity) {
    const isTop = rarity === 'mythic' || rarity === 'legendary';
    this.noiseBurst(0.25, 2800, isTop ? 0.06 : 0.035);
    this.tone(isTop ? 65 : 95, isTop ? 0.85 : 0.45, 'sawtooth', isTop ? 0.08 : 0.05, 32, 0, 1200);
    const chords = rarity === 'mythic'
      ? [293.66, 440, 587.33, 739.99, 880, 1174.66, 1479.98]
      : rarity === 'legendary'
        ? [293.66, 440, 587.33, 739.99, 880, 1174.66]
        : rarity === 'epic'
          ? [329.63, 440, 659.25, 880]
          : [392, 523.25, 659.25];
    chords.forEach((f, i) => this.tone(f, 0.58, 'triangle', 0.052, f * 1.01, i * 0.055, 2600));
  }
  reveal(r) {
    const notes = r === 'mythic' ? [440, 587, 740, 880, 1175, 1480]
      : r === 'legendary' ? [440, 587, 740, 880, 1175]
      : r === 'epic' ? [440, 587, 740] : [392, 523];
    notes.forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.048, null, i * 0.06, 2600));
  }
  victory() { [440, 587.33, 739.99, 880, 1174.66].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.055, null, i * 0.08, 2800)); }

  // ---- Polish Era Ceremonial SFX Suite ----
  fakeoutShatter() {
    // High crystalline crack + sharp obsidian shatter + rising golden surge
    this.noiseBurst(0.24, 5200, 0.075);
    this.noiseBurst(0.16, 2600, 0.055, false, 0.05);
    this.tone(1760, 0.14, 'sine', 0.045, 880, 0, 4200);
    this.tone(1320, 0.18, 'triangle', 0.042, 2200, 0.04, 3800);
    this.tone(110, 0.42, 'sawtooth', 0.06, 48, 0.03, 950);
  }
  silhouetteHum(isMythic = false) {
    // Suspenseful low temple resonance during 3-beat silhouette pause
    this.tone(isMythic ? 73.42 : 82.41, 0.68, 'sawtooth', 0.048, isMythic ? 110 : 123.47, 0, 520);
    this.tone(isMythic ? 220 : 246.94, 0.65, 'sine', 0.026, isMythic ? 329.63 : 369.99, 0.04, 1400);
  }
  mythicBurst(isMythic = false) {
    // Blinding solar/eclipse reveal explosion + ascending Hijaz harp chord
    this.noiseBurst(0.32, 3400, 0.07);
    this.tone(isMythic ? 58 : 68, 0.9, 'sawtooth', 0.085, 32, 0, 1100);
    const notes = isMythic
      ? [293.66, 440, 587.33, 739.99, 880, 1174.66, 1479.98, 1760]
      : [293.66, 440, 587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((f, i) => this.tone(f, 0.62, 'triangle', 0.052, f * 1.008, i * 0.048, 3000));
  }
  ultCutIn() {
    // Dramatic diagonal slash whoosh + brass horn sting
    this.noiseBurst(0.26, 2200, 0.06);
    this.tone(110, 0.48, 'sawtooth', 0.062, 165, 0, 950);
    this.tone(587.33, 0.34, 'triangle', 0.048, 880, 0.06, 2600);
  }
  starSlam(idx = 0) {
    const base = [587.33, 739.99, 880][idx % 3];
    this.noiseBurst(0.06, 3600, 0.032);
    this.tone(base, 0.28, 'triangle', 0.055, base * 1.03, 0, 2800);
    this.tone(base * 2, 0.22, 'sine', 0.028, null, 0.02, 3400);
  }
  levelUp() {
    [440, 554.37, 659.25, 880].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.04, null, i * 0.05, 2600));
  }
  insightAscend() {
    this.noiseBurst(0.2, 3000, 0.045);
    [293.66, 440, 587.33, 739.99, 1174.66].forEach((f, i) => this.tone(f, 0.46, 'triangle', 0.052, f * 1.01, i * 0.06, 3000));
  }
  toastChime() {
    this.tone(739.99, 0.14, 'sine', 0.026, 880, 0, 2400);
    this.tone(1174.66, 0.18, 'sine', 0.02, null, 0.05, 2800);
  }
  gateWipe() {
    this.noiseBurst(0.22, 900, 0.036);
    this.tone(120, 0.28, 'sine', 0.032, 65, 0, 420);
  }

  // ---- Archetype Combat Choreography SFX ----
  whoosh() {
    this.noiseBurst(0.16, 2600, 0.042);
    this.tone(520, 0.16, 'triangle', 0.028, 175, 0, 2200);
  }
  slash() {
    this.noiseBurst(0.11, 4600, 0.052);
    this.tone(1240, 0.09, 'sawtooth', 0.026, 360, 0, 3600);
    this.tone(680, 0.11, 'triangle', 0.022, 220, 0.02, 2400);
  }
  bolt() {
    this.noiseBurst(0.13, 3800, 0.048);
    this.tone(980, 0.12, 'sawtooth', 0.03, 210, 0, 3200);
    this.tone(1480, 0.18, 'sine', 0.026, 880, 0.03, 3600);
  }
  tide() {
    this.noiseBurst(0.28, 950, 0.038);
    this.tone(330, 0.28, 'sine', 0.026, 520, 0, 1400);
    this.tone(660, 0.24, 'triangle', 0.02, 880, 0.06, 2200);
  }
  shieldGong() {
    this.tone(146.83, 0.56, 'triangle', 0.058, 142, 0, 1100);
    this.tone(293.66, 0.48, 'sine', 0.038, 286, 0.01, 1800);
    this.tone(587.33, 0.36, 'sine', 0.022, null, 0.02, 2400);
    this.noiseBurst(0.08, 1800, 0.024);
  }
  solarSurge() {
    this.noiseBurst(0.24, 3200, 0.055);
    [440, 587.33, 880, 1174.66].forEach((f, i) => {
      this.tone(f, 0.42, 'triangle', 0.048, f * 1.015, i * 0.045, 3200);
    });
  }
  reactionBurst() {
    this.noiseBurst(0.28, 3600, 0.068);
    this.tone(76, 0.45, 'sawtooth', 0.072, 36, 0, 950);
    [392, 587.33, 783.99, 1174.66].forEach((f, i) => {
      this.tone(f, 0.36, 'triangle', 0.05, f * 1.02, i * 0.032, 3200);
    });
  }
  buffChime() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 0.28, 'sine', 0.034, null, i * 0.045, 2800);
    });
  }
  bossInterrupt() {
    this.noiseBurst(0.32, 3400, 0.072);
    this.tone(110, 0.52, 'sawtooth', 0.075, 48, 0, 720);
    [587.33, 880, 1174.66, 1567.98].forEach((f, i) => {
      this.tone(f, 0.34, 'triangle', 0.046, f * 0.99, 0.04 + i * 0.03, 3800);
    });
  }
  pathResonance() {
    this.noiseBurst(0.38, 2800, 0.055);
    [220, 329.63, 440, 587.33, 880, 1174.66].forEach((f, i) => {
      this.tone(f, 0.62, 'triangle', 0.048, f * 1.015, i * 0.055, 3400);
    });
  }
  cardHover() {
    this.noiseBurst(0.03, 2400, 0.014);
    this.tone(620, 0.045, 'sine', 0.012, 740, 0, 2200);
  }
  cardDeal() {
    this.noiseBurst(0.055, 2900, 0.022);
    this.tone(420, 0.07, 'triangle', 0.016, 260, 0, 1800);
  }
}

export const sfx = new SoundEngine();
