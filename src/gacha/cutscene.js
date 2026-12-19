import { RARITY } from '../data/gameData.js';
import { sfx } from '../audio/sound.js';

export class SummonSealCutscene {
  constructor(overlayEl, canvasEl, skipBtn, hintEl) {
    this.overlay = overlayEl;
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.skipBtn = skipBtn;
    this.hintEl = hintEl;

    this.active = false;
    this.rarity = 'rare';
    this.onComplete = null;
    this.progress = 0; // 0 -> 1
    this.dragging = false;
    this.autoTurning = false;
    this.burstPhase = 0; // 0 = turning, 1 = fakeout crack (mythic), 2 = erupting
    this.burstTimer = 0;
    this.particles = [];
    this.shake = 0;
    this.raf = null;
    this.lastT = 0;

    this.bindEvents();
  }

  bindEvents() {
    this.skipBtn.addEventListener('click', () => this.finish());

    this.canvas.addEventListener('pointerdown', () => {
      if (!this.active || this.burstPhase > 0) return;
      sfx.unlock();
      this.dragging = true;
      this.autoTurning = true;
      this.hintEl.textContent = 'BREAKING THE ROYAL SEAL...';
      sfx.gateCharge(this.rarity);
    });
    window.addEventListener('pointerup', () => { this.dragging = false; });
  }

  play(highestRarity, onComplete) {
    this.rarity = highestRarity;
    this.onComplete = onComplete;
    this.active = true;
    this.progress = 0;
    this.dragging = false;
    this.autoTurning = false;
    this.burstPhase = 0;
    this.burstTimer = 0;
    this.particles = [];
    this.shake = 0;
    this.hintEl.textContent = 'CLICK OR HOLD THE GOLDEN SCARAB SEAL TO UNSEAL';
    this.overlay.classList.add('show');
    this.resize();
    this.lastT = performance.now();
    this.loop(this.lastT);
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

  spawnParticles(color, count, spd) {
    const cx = this.W / 2, cy = this.H / 2;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.3 + Math.random() * 0.9) * spd;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 40,
        y: cy + (Math.random() - 0.5) * 40,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        size: 3 + Math.random() * 5, life: 0.6 + Math.random() * 0.6, maxLife: 1.2, color
      });
    }
  }

  loop(now) {
    if (!this.active) return;
    const dt = Math.min(0.05, (now - this.lastT) / 1000);
    this.lastT = now;
    this.update(dt);
    this.render();
    this.raf = requestAnimationFrame(t => this.loop(t));
  }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 26);

    const isMythic = this.rarity === 'mythic';
    const isLeg = this.rarity === 'legendary';
    const col = (isMythic && this.burstPhase === 0) ? '#c48417' : RARITY[this.rarity].color;

    if (this.burstPhase === 0 && this.autoTurning) {
      this.progress = Math.min(1, this.progress + dt * (this.dragging ? 1.15 : 0.85));
      this.shake = this.progress * (isLeg || isMythic ? 8 : 3.5);
      if (Math.random() < 0.65) this.spawnParticles(col, 2, 140 + this.progress * 220);

      if (this.progress >= 1) {
        if (isMythic) {
          // Dramatic Fake-Out Eclipse Crack!
          this.burstPhase = 1;
          this.burstTimer = 0.65;
          this.shake = 18;
          this.hintEl.textContent = 'SOLAR ECLIPSE — MYTHIC AWAKENING!';
          sfx.ult();
          this.spawnParticles('#b53426', 45, 360);
          this.spawnParticles('#f0c965', 35, 300);
        } else {
          this.burstPhase = 2;
          this.burstTimer = 0.72;
          this.shake = isLeg ? 14 : 6;
          this.hintEl.textContent = isLeg ? 'RADIANT GOLD RESONANCE!' : 'SEAL BROKEN!';
          sfx.reveal(this.rarity);
          this.spawnParticles(col, isLeg ? 40 : 22, 290);
        }
      }
    } else if (this.burstPhase === 1) {
      this.burstTimer -= dt;
      if (this.burstTimer <= 0) {
        this.burstPhase = 2;
        this.burstTimer = 0.78;
        this.shake = 14;
      }
    } else if (this.burstPhase === 2) {
      this.burstTimer -= dt;
      if (this.burstTimer <= 0) this.finish();
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  render() {
    const ctx = this.ctx, W = this.W, H = this.H, cx = W / 2, cy = H / 2;
    const isMythic = this.rarity === 'mythic';
    const activeCol = (isMythic && this.burstPhase === 0) ? '#c48417' : RARITY[this.rarity].color;

    ctx.save();
    if (this.shake > 0.2) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);

    // Carved Sandstone Temple Door Backdrop
    const doorOpen = this.burstPhase === 2 ? (1 - this.burstTimer / 0.78) * (W * 0.42) : this.progress * 14;
    ctx.fillStyle = '#1b120c';
    ctx.fillRect(0, 0, W, H);

    // Radiant light pouring through the opening temple door fissure
    const beamW = Math.max(12, doorOpen * 2.2 + this.progress * 70);
    const grad = ctx.createLinearGradient(cx - beamW, 0, cx + beamW, 0);
    grad.addColorStop(0, 'rgba(255,244,210,0)');
    grad.addColorStop(0.5, activeCol);
    grad.addColorStop(1, 'rgba(255,244,210,0)');
    ctx.fillStyle = grad;
    ctx.globalAlpha = 0.35 + this.progress * 0.65;
    ctx.fillRect(cx - beamW, 0, beamW * 2, H);
    ctx.globalAlpha = 1;

    // Left & Right Carved Sandstone Door Slabs
    const drawSlab = (x, w) => {
      const sg = ctx.createLinearGradient(x, 0, x + w, H);
      sg.addColorStop(0, '#463223'); sg.addColorStop(0.5, '#332318'); sg.addColorStop(1, '#221710');
      ctx.fillStyle = sg; ctx.fillRect(x, 0, w, H);
      ctx.strokeStyle = '#c99228'; ctx.lineWidth = 3;
      ctx.strokeRect(x + 14, 18, w - 28, H - 36);
    };
    drawSlab(-doorOpen, cx - 2);
    drawSlab(cx + 2 + doorOpen, cx);

    // Mythic Solar Eclipse Spread Golden Wings Burst!
    if (isMythic && this.burstPhase >= 1) {
      ctx.save();
      ctx.translate(cx, cy);
      const wingScale = this.burstPhase === 1 ? 1 : 1 + (1 - this.burstTimer / 0.78) * 0.5;
      ctx.scale(wingScale, wingScale);
      ctx.fillStyle = '#e8b84b'; ctx.strokeStyle = '#241811'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(-120, -120, -260, -40);
      ctx.quadraticCurveTo(-150, 40, 0, 20);
      ctx.quadraticCurveTo(150, 40, 260, -40);
      ctx.quadraticCurveTo(120, -120, 0, -10);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Concentric Carved Hieroglyph Rings + Rotating Scarab Seal
    if (this.burstPhase < 2) {
      ctx.save();
      ctx.translate(cx, cy);

      // Outer Ring
      ctx.save();
      ctx.rotate(this.progress * Math.PI * 1.4);
      ctx.strokeStyle = '#c99228'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 128, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([12, 10]);
      ctx.beginPath(); ctx.arc(0, 0, 112, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      // Inner Ring
      ctx.save();
      ctx.rotate(-this.progress * Math.PI * 2.1);
      ctx.strokeStyle = activeCol; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 92, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      // Central Golden Scarab Seal Medallion
      const sealScale = 1 + this.progress * 0.12;
      ctx.scale(sealScale, sealScale);
      ctx.rotate(this.progress * Math.PI);
      const mg = ctx.createRadialGradient(0, 0, 10, 0, 0, 74);
      mg.addColorStop(0, isMythic && this.burstPhase === 1 ? '#241010' : '#fff4d1');
      mg.addColorStop(0.65, activeCol);
      mg.addColorStop(1, '#5e3c14');
      ctx.fillStyle = mg;
      ctx.strokeStyle = '#f0c965'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 72, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Engraved Ankh / Sun Crest
      ctx.fillStyle = isMythic && this.burstPhase === 1 ? '#f0c965' : '#241811';
      ctx.font = 'bold 48px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(isMythic && this.burstPhase === 1 ? '☀' : '☥', 0, 4);
      ctx.restore();
    }

    // Gold-leaf & Sand Particles
    this.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 6);
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      ctx.restore();
    });

    // Final warm sunlight flash into Cartouche Reveal
    if (this.burstPhase === 2) {
      const f = Math.max(0, 1 - this.burstTimer / 0.55);
      ctx.fillStyle = `rgba(255,246,220,${f * 0.9})`;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
  }
}
