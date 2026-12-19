import { sfx } from '../audio/sound.js';

const RARITY_FX = {
  common:    { core: '#38bdf8', glow: '#0ea5e9', label: 'ASTRAL RESONANCE' },
  rare:      { core: '#38bdf8', glow: '#0284c7', label: 'AZURE RESONANCE' },
  epic:      { core: '#c084fc', glow: '#9333ea', label: 'DUAT VIOLET CONVERGENCE' },
  legendary: { core: '#fde047', glow: '#f59e0b', label: 'RADIANT SOLAR ASCENSION' },
  mythic:    { core: '#ff4d79', glow: '#f59e0b', label: 'MYTHIC SOLAR ECLIPSE' },
};

export class SummonWarpCutscene {
  constructor(overlayEl, canvasEl, skipBtn, hintEl) {
    this.overlay = overlayEl;
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.skipBtn = skipBtn;
    this.hintEl = hintEl;

    this.active = false;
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

    this.skipBtn.addEventListener('click', () => this.finish());
    this.canvas.addEventListener('pointerdown', () => {
      // Allow clicking to speed up the warp tunnel slightly
      if (this.active && this.t < 1.1) this.t = 1.1;
    });
  }

  play(highestRarity, onComplete) {
    this.rarity = highestRarity;
    this.onComplete = onComplete;
    this.active = true;
    this.t = 0;
    this.burstDone = false;
    this.fakeoutDone = false;
    this.shake = 0;
    this.sparks = [];
    this.rings = [];

    this.overlay.classList.add('show');
    this.resize();

    this.stars = Array.from({ length: 170 }, () => ({
      x: (Math.random() - 0.5) * this.W * 1.8,
      y: (Math.random() - 0.5) * this.H * 1.8,
      z: 0.2 + Math.random() * 1.8,
      size: 1 + Math.random() * 2.2,
    }));

    this.hintEl.textContent = 'SUMMONING THROUGH THE SOLAR GATE...';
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
    cancelAnimationFrame(this.raf);
    this.overlay.classList.remove('show');
    if (this.onComplete) this.onComplete();
  }

  spawnExplosion(col1, col2, count = 90) {
    const cx = this.W / 2, cy = this.H / 2;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 540;
      this.sparks.push({
        x: cx, y: cy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        len: 8 + Math.random() * 26, life: 0.55 + Math.random() * 0.65, maxLife: 1.2,
        color: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? col1 : col2),
      });
    }
    this.rings.push({ r: 20, maxR: Math.max(this.W, this.H) * 0.72, color: col1, life: 0.75, maxLife: 0.75, w: 8 });
    this.rings.push({ r: 10, maxR: Math.max(this.W, this.H) * 0.5, color: col2, life: 0.6, maxLife: 0.6, w: 4 });
  }

  loop(now) {
    if (!this.active) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.update(dt);
    this.render();
    this.raf = requestAnimationFrame(t => this.loop(t));
  }

  update(dt) {
    this.t += dt;
    this.shake = Math.max(0, this.shake - dt * 28);

    const speed = this.t < 1.35 ? 1.8 + this.t * 3.4 : 0.7;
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

    // 1.35s: Comet impacts center & bursts into rarity color!
    if (this.t >= 1.35 && !this.burstDone) {
      this.burstDone = true;
      if (isMythic) {
        // Fake-out starts as Solar Gold, then shatters into Crimson Eclipse at 1.95s!
        this.shake = 16;
        this.hintEl.textContent = 'RADIANT SOLAR ASCENSION...';
        sfx.warpBurst('legendary');
        this.spawnExplosion('#fde047', '#f59e0b', 85);
      } else {
        this.shake = this.rarity === 'legendary' ? 18 : (this.rarity === 'epic' ? 10 : 5);
        this.hintEl.textContent = fx.label;
        sfx.warpBurst(this.rarity);
        this.spawnExplosion(fx.core, fx.glow, this.rarity === 'legendary' ? 110 : 70);
      }
    }

    // 1.95s: Mythic Eclipse Shatter!
    if (isMythic && this.t >= 1.95 && !this.fakeoutDone) {
      this.fakeoutDone = true;
      this.shake = 26;
      this.hintEl.textContent = '✦ MYTHIC SOLAR ECLIPSE AWAKENED ✦';
      sfx.warpBurst('mythic');
      this.spawnExplosion('#ff4d79', '#fde047', 140);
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

    // Deep Cosmic Egyptian Night Sky
    const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(W, H) * 0.75);
    bg.addColorStop(0, this.burstDone ? '#1e162e' : '#0f162d');
    bg.addColorStop(1, '#04060d');
    ctx.fillStyle = bg;
    ctx.fillRect(-30, -30, W + 60, H + 60);

    // 3D Starlight Warp Tunnel Streaks
    const streakCol = this.t > 1.05 ? fx.core : '#cbd5e1';
    this.stars.forEach(s => {
      const px = cx + s.x / s.z, py = cy + s.y / s.z;
      const px2 = cx + s.x / (s.z + 0.14), py2 = cy + s.y / (s.z + 0.14);
      ctx.strokeStyle = streakCol;
      ctx.globalAlpha = Math.min(0.9, (2 - s.z) * 0.55);
      ctx.lineWidth = s.size;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px2, py2); ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // Rotating Golden Hieroglyph Magic Circle (Center)
    ctx.save();
    ctx.translate(cx, cy);
    const circleScale = this.t < 1.35 ? 0.35 + (this.t / 1.35) * 0.95 : 1.3 + (this.t - 1.35) * 0.6;
    ctx.scale(circleScale, circleScale);
    ctx.rotate(this.t * 1.2);
    ctx.strokeStyle = this.t > 1.0 ? fx.core : '#f5c25b';
    ctx.globalAlpha = this.burstDone ? Math.max(0, 0.7 - (this.t - 1.35) * 0.7) : 0.65;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.arc(0, 0, 96, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // 8-point star geometry
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-72, -72, 144, 144);
    }
    ctx.restore();

    // Phase 1-2: Blazing Comet Arcing Into Center
    if (this.t < 1.38) {
      const p = Math.min(1, this.t / 1.35);
      const ease = p * p;
      const cometX = W * 0.08 + (cx - W * 0.08) * ease;
      const cometY = H * 0.15 + (cy - H * 0.15) * ease - Math.sin(p * Math.PI) * 90;
      const tailX = W * 0.08 + (cx - W * 0.08) * Math.max(0, ease - 0.18);
      const tailY = H * 0.15 + (cy - H * 0.15) * Math.max(0, ease - 0.18) - Math.sin(Math.max(0, p - 0.14) * Math.PI) * 90;
      const cCol = p > 0.72 ? fx.core : '#ffffff';

      const tg = ctx.createLinearGradient(tailX, tailY, cometX, cometY);
      tg.addColorStop(0, 'rgba(255,255,255,0)');
      tg.addColorStop(1, cCol);
      ctx.strokeStyle = tg; ctx.lineWidth = 10 + p * 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(cometX, cometY); ctx.stroke();

      ctx.shadowColor = fx.glow; ctx.shadowBlur = 35;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cometX, cometY, 10 + p * 14, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Volumetric God-Rays on Burst
    if (this.burstDone) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.t * 0.45);
      for (let i = 0; i < 16; i++) {
        ctx.rotate(Math.PI / 8);
        const rg = ctx.createLinearGradient(0, 0, 0, -Math.max(W, H) * 0.75);
        rg.addColorStop(0, fx.core);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.globalAlpha = 0.24;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-22, -Math.max(W, H) * 0.75); ctx.lineTo(22, -Math.max(W, H) * 0.75); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    // Expanding Shockwave Rings
    this.rings.forEach(rg => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, rg.life / rg.maxLife);
      ctx.strokeStyle = rg.color; ctx.lineWidth = rg.w;
      ctx.shadowColor = rg.color; ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.arc(cx, cy, rg.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    });

    // High-velocity Light Sparks
    this.sparks.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.strokeStyle = p.color; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); ctx.stroke();
      ctx.restore();
    });

    // Final White-Gold Supernova Flash Transition
    const totalDur = isMythic ? 2.85 : 2.25;
    if (this.t > totalDur - 0.35) {
      const f = Math.min(1, (this.t - (totalDur - 0.35)) / 0.32);
      ctx.fillStyle = `rgba(255,250,235,${f})`;
      ctx.fillRect(-30, -30, W + 60, H + 60);
    }

    ctx.restore();
  }
}
