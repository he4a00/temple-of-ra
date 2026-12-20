import { sfx } from '../audio/sound.js';

const VIDEO_MAP = {
  common: './animations/rare.mp4',
  rare: './animations/rare.mp4',
  epic: './animations/epic.mp4',
  legendary: './animations/legendary.mp4',
  mythic: './animations/mythic.mp4',
};

const RARITY_FX = {
  common:    { core: '#6fa8a6', glow: '#3b7d7c', label: 'ASTRAL ECHO' },
  rare:      { core: '#5ea8be', glow: '#2c6f82', label: 'AZURE CONVENING' },
  epic:      { core: '#c098e6', glow: '#7b48a8', label: 'DUAT VIOLET CONVERGENCE' },
  legendary: { core: '#f0cc75', glow: '#b88224', label: 'RADIANT SOLAR ASCENSION' },
  mythic:    { core: '#e66c5c', glow: '#c48f2e', label: 'MYTHIC SOLAR ECLIPSE' },
};

export class SummonWarpCutscene {
  constructor(overlayEl, canvasEl, skipBtn, hintEl, videoEl) {
    this.overlay = overlayEl;
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.skipBtn = skipBtn;
    this.hintEl = hintEl;
    this.video = videoEl;

    this.active = false;
    this.mode = 'video'; // 'video' | 'canvas'
    this.rarity = 'rare';
    this.onComplete = null;
    this.t = 0;
    this.stars = [];
    this.sparks = [];
    this.rings = [];
    this.burstDone = false;
    this.fakeoutDone = false;
    this.shake = 0;
    this.raf = null;
    this.last = 0;
    this.safetyTimer = null;

    this.skipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.finish();
    });
    this.canvas.addEventListener('pointerdown', () => {
      if (this.active && this.mode === 'canvas' && this.t < 1.1) this.t = 1.1;
    });
    if (this.video) {
      this.video.addEventListener('ended', () => {
        if (this.active && this.mode === 'video') this.finish();
      });
      this.video.addEventListener('error', () => {
        if (this.active && this.mode === 'video') this.startCanvasFallback();
      });
    }
  }

  play(highestRarity, onComplete) {
    this.rarity = highestRarity;
    this.onComplete = onComplete;
    this.active = true;
    this.overlay.classList.add('show');
    clearTimeout(this.safetyTimer);

    const src = VIDEO_MAP[highestRarity] || VIDEO_MAP.rare;
    const fx = RARITY_FX[highestRarity] || RARITY_FX.rare;
    this.hintEl.textContent = fx.label;

    if (this.video && src) {
      this.mode = 'video';
      this.canvas.style.display = 'none';
      this.video.style.display = 'block';
      this.video.muted = !sfx.on;
      this.video.volume = 0.75;

      // Always set src before touching currentTime (setting currentTime before load throws InvalidStateError)
      if (this.video.dataset.currentSrc !== src) {
        this.video.src = src;
        this.video.dataset.currentSrc = src;
        this.video.load();
      } else {
        try { this.video.currentTime = 0; } catch {}
      }

      const startPlayback = () => {
        if (!this.active || this.mode !== 'video') return;
        const p = this.video.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            if (!this.active || this.mode !== 'video') return;
            this.video.muted = true;
            this.video.play().catch(() => this.startCanvasFallback());
          });
        }
      };

      if (this.video.readyState >= 2) {
        startPlayback();
      } else {
        this.video.addEventListener('canplay', startPlayback, { once: true });
        startPlayback();
      }

      // Safety timer in case codec/load stalls completely
      this.safetyTimer = setTimeout(() => {
        if (this.active && this.mode === 'video' && (this.video.readyState < 2 || this.video.paused)) {
          this.startCanvasFallback();
        }
      }, 3500);
      return;
    }

    this.startCanvasFallback();
  }

  startCanvasFallback() {
    this.mode = 'canvas';
    clearTimeout(this.safetyTimer);
    if (this.video) {
      this.video.pause();
      this.video.style.display = 'none';
    }
    this.canvas.style.display = 'block';
    this.t = 0;
    this.burstDone = false;
    this.fakeoutDone = false;
    this.shake = 0;
    this.sparks = [];
    this.rings = [];
    this.resize();

    this.stars = Array.from({ length: 150 }, () => ({
      x: (Math.random() - 0.5) * this.W * 1.8,
      y: (Math.random() - 0.5) * this.H * 1.8,
      z: 0.2 + Math.random() * 1.8,
      size: 1 + Math.random() * 2,
    }));

    this.hintEl.textContent = 'UNSEALING THE SOLAR GATE';
    sfx.warpStart();
    this.last = performance.now();
    this.loop(this.last);
  }

  resize() {
    const r = this.overlay.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = Math.max(400, r.width);
    this.H = Math.max(300, r.height);
    this.canvas.width = Math.round(this.W * dpr);
    this.canvas.height = Math.round(this.H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  finish() {
    if (!this.active) return;
    this.active = false;
    clearTimeout(this.safetyTimer);
    cancelAnimationFrame(this.raf);
    if (this.video) {
      try {
        this.video.pause();
        if (this.video.readyState >= 1) this.video.currentTime = 0;
      } catch {}
    }
    this.overlay.classList.remove('show');
    if (this.onComplete) this.onComplete();
  }

  spawnExplosion(col1, col2, count = 90) {
    const cx = this.W / 2, cy = this.H / 2;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 520;
      this.sparks.push({
        x: cx, y: cy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        life: 0.55 + Math.random() * 0.65, maxLife: 1.2,
        color: i % 3 === 0 ? '#fbf3e0' : (i % 2 === 0 ? col1 : col2),
      });
    }
    this.rings.push({ r: 20, maxR: Math.max(this.W, this.H) * 0.7, color: col1, life: 0.75, maxLife: 0.75, w: 6 });
    this.rings.push({ r: 10, maxR: Math.max(this.W, this.H) * 0.48, color: col2, life: 0.6, maxLife: 0.6, w: 3 });
  }

  loop(now) {
    if (!this.active || this.mode !== 'canvas') return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.update(dt);
    this.render();
    this.raf = requestAnimationFrame(t => this.loop(t));
  }

  update(dt) {
    this.t += dt;
    this.shake = Math.max(0, this.shake - dt * 28);

    const speed = this.t < 1.35 ? 1.8 + this.t * 3.2 : 0.7;
    this.stars.forEach(s => {
      s.z -= dt * speed;
      if (s.z <= 0.05) {
        s.x = (Math.random() - 0.5) * this.W * 1.8;
        s.y = (Math.random() - 0.5) * this.H * 1.8;
        s.z = 1.9;
      }
    });

    const isMythic = this.rarity === 'mythic';
    const fx = RARITY_FX[this.rarity] || RARITY_FX.rare;

    if (this.t >= 1.35 && !this.burstDone) {
      this.burstDone = true;
      if (isMythic) {
        this.shake = 16;
        this.hintEl.textContent = 'RADIANT SOLAR ASCENSION';
        sfx.warpBurst('legendary');
        this.spawnExplosion('#f0cc75', '#b88224', 85);
      } else {
        this.shake = this.rarity === 'legendary' ? 18 : (this.rarity === 'epic' ? 10 : 5);
        this.hintEl.textContent = fx.label;
        sfx.warpBurst(this.rarity);
        this.spawnExplosion(fx.core, fx.glow, this.rarity === 'legendary' ? 110 : 70);
      }
    }

    if (isMythic && this.t >= 1.95 && !this.fakeoutDone) {
      this.fakeoutDone = true;
      this.shake = 24;
      this.hintEl.textContent = 'MYTHIC SOLAR ECLIPSE AWAKENED';
      sfx.warpBurst('mythic');
      this.spawnExplosion('#e66c5c', '#f0cc75', 130);
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.95; p.vy *= 0.95; p.life -= dt;
      if (p.life <= 0) this.sparks.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const rg = this.rings[i];
      rg.life -= dt;
      rg.r = rg.maxR * (1 - Math.pow(Math.max(0, rg.life / rg.maxLife), 2));
      if (rg.life <= 0) this.rings.splice(i, 1);
    }

    const totalDur = isMythic ? 2.85 : 2.25;
    if (this.t >= totalDur) this.finish();
  }

  render() {
    const ctx = this.ctx, W = this.W, H = this.H, cx = W / 2, cy = H / 2;
    const isMythic = this.rarity === 'mythic';
    const fx = (isMythic && !this.fakeoutDone) ? RARITY_FX.legendary : (RARITY_FX[this.rarity] || RARITY_FX.rare);

    ctx.save();
    if (this.shake > 0.2) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);

    const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(W, H) * 0.75);
    bg.addColorStop(0, this.burstDone ? '#2b1e12' : '#1b140d');
    bg.addColorStop(1, '#090704');
    ctx.fillStyle = bg;
    ctx.fillRect(-30, -30, W + 60, H + 60);

    const streakCol = this.t > 1.05 ? fx.core : '#d9c59d';
    this.stars.forEach(s => {
      const px = cx + s.x / s.z, py = cy + s.y / s.z;
      const px2 = cx + s.x / (s.z + 0.14), py2 = cy + s.y / (s.z + 0.14);
      ctx.strokeStyle = streakCol;
      ctx.globalAlpha = Math.min(0.85, (2 - s.z) * 0.5);
      ctx.lineWidth = s.size;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px2, py2); ctx.stroke();
    });
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(cx, cy);
    const circleScale = this.t < 1.35 ? 0.35 + (this.t / 1.35) * 0.95 : 1.3 + (this.t - 1.35) * 0.6;
    ctx.scale(circleScale, circleScale);
    ctx.rotate(this.t * 1.1);
    ctx.strokeStyle = this.t > 1.0 ? fx.core : '#d9ad52';
    ctx.globalAlpha = this.burstDone ? Math.max(0, 0.7 - (this.t - 1.35) * 0.7) : 0.65;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([12, 10]);
    ctx.beginPath(); ctx.arc(0, 0, 96, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-72, -72, 144, 144);
    }
    ctx.restore();

    if (this.t < 1.38) {
      const p = Math.min(1, this.t / 1.35);
      const ease = p * p;
      const cometX = W * 0.08 + (cx - W * 0.08) * ease;
      const cometY = H * 0.15 + (cy - H * 0.15) * ease - Math.sin(p * Math.PI) * 90;
      const tailX = W * 0.08 + (cx - W * 0.08) * Math.max(0, ease - 0.18);
      const tailY = H * 0.15 + (cy - H * 0.15) * Math.max(0, ease - 0.18) - Math.sin(Math.max(0, p - 0.14) * Math.PI) * 90;
      const cCol = p > 0.72 ? fx.core : '#fbf3e0';
      const tg = ctx.createLinearGradient(tailX, tailY, cometX, cometY);
      tg.addColorStop(0, 'rgba(251,243,224,0)');
      tg.addColorStop(1, cCol);
      ctx.strokeStyle = tg; ctx.lineWidth = 9 + p * 11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(cometX, cometY); ctx.stroke();
      ctx.shadowColor = fx.glow; ctx.shadowBlur = 32;
      ctx.fillStyle = '#fff9ec';
      ctx.beginPath(); ctx.arc(cometX, cometY, 9 + p * 13, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }

    this.rings.forEach(rg => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, rg.life / rg.maxLife);
      ctx.strokeStyle = rg.color; ctx.lineWidth = rg.w;
      ctx.shadowColor = rg.color; ctx.shadowBlur = 20;
      ctx.beginPath(); ctx.arc(cx, cy, rg.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    });

    this.sparks.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.strokeStyle = p.color; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); ctx.stroke();
      ctx.restore();
    });

    const totalDur = isMythic ? 2.85 : 2.25;
    if (this.t > totalDur - 0.35) {
      const f = Math.min(1, (this.t - (totalDur - 0.35)) / 0.32);
      ctx.fillStyle = `rgba(251,243,224,${f})`;
      ctx.fillRect(-30, -30, W + 60, H + 60);
    }

    ctx.restore();
  }
}
