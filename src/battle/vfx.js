// Procedural Canvas 2D VFX Engine for Temple of Ra elemental attacks & looping status overlays.
// Every exported renderer manages its own ctx.save() / ctx.restore() pair cleanly.

export function drawSolarBeamEffect(ctx, fx) {
  const p = 1 - Math.max(0, fx.life / fx.maxLife);
  const alpha = Math.sin(p * Math.PI);
  ctx.save();
  ctx.translate(fx.x, fx.y);

  // Blazing vertical solar pillar
  const beamW = (fx.w ? fx.w * 0.65 : 32) + (1 - p) * 58;
  const grad = ctx.createLinearGradient(-beamW, 0, beamW, 0);
  grad.addColorStop(0, 'rgba(255, 190, 60, 0)');
  grad.addColorStop(0.3, `rgba(255, 210, 96, ${0.42 * alpha})`);
  grad.addColorStop(0.5, `rgba(255, 250, 224, ${0.95 * alpha})`);
  grad.addColorStop(0.7, `rgba(255, 210, 96, ${0.42 * alpha})`);
  grad.addColorStop(1, 'rgba(255, 190, 60, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(-beamW, -540, beamW * 2, 580);

  // Inner white-gold lens flare burst
  const flare = ctx.createRadialGradient(0, 0, 2, 0, 0, 48 + p * 66);
  flare.addColorStop(0, `rgba(255, 252, 232, ${0.9 * alpha})`);
  flare.addColorStop(0.45, `rgba(246, 213, 122, ${0.55 * alpha})`);
  flare.addColorStop(1, 'rgba(246, 173, 60, 0)');
  ctx.fillStyle = flare;
  ctx.beginPath();
  ctx.arc(0, 0, 48 + p * 66, 0, Math.PI * 2);
  ctx.fill();

  // Expanding rotating 8-ray golden sun disk
  ctx.rotate(p * Math.PI * 1.4);
  ctx.strokeStyle = `rgba(246, 213, 122, ${0.92 * alpha})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 24 + p * 78, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(18 + p * 38, 0);
    ctx.lineTo(38 + p * 86, 0);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawFlameBurstEffect(ctx, fx) {
  const p = 1 - Math.max(0, fx.life / fx.maxLife);
  const alpha = Math.max(0, 1 - p * p);
  const baseR = (fx.r || 42) * (0.7 + p * 0.9);
  ctx.save();
  ctx.translate(fx.x, fx.y);

  // Molten core glow
  const g = ctx.createRadialGradient(0, 0, 3, 0, 0, baseR * 1.25);
  g.addColorStop(0, `rgba(255, 246, 200, ${0.95 * alpha})`);
  g.addColorStop(0.42, `rgba(255, 132, 48, ${0.78 * alpha})`);
  g.addColorStop(0.75, `rgba(205, 58, 28, ${0.42 * alpha})`);
  g.addColorStop(1, 'rgba(140, 24, 10, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, baseR * 1.25, 0, Math.PI * 2);
  ctx.fill();

  // 6 rotating curved flame tongues radiating outward
  ctx.rotate(p * 1.6);
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.strokeStyle = i % 2 === 0
      ? `rgba(255, 210, 102, ${0.88 * alpha})`
      : `rgba(255, 92, 38, ${0.82 * alpha})`;
    ctx.lineWidth = (5.5 - p * 3.5);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(baseR * 0.18, 0);
    ctx.quadraticCurveTo(baseR * 0.58, -16 * (1 - p * 0.3), baseR * 1.15, 4);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawFlameClawEffect(ctx, fx) {
  const p = 1 - Math.max(0, fx.life / fx.maxLife);
  const alpha = Math.max(0, 1 - p * 0.92);
  const rad = fx.r || 48;
  ctx.save();
  ctx.translate(fx.x, fx.y);
  ctx.shadowColor = 'rgba(255, 102, 40, 0.9)';
  ctx.shadowBlur = 16;

  [-15, 0, 15].forEach((off, idx) => {
    const prog = Math.min(1, Math.max(0, p * 2.2 - idx * 0.1));
    const sx = -rad * 0.72 + off;
    const sy = -rad * 0.6;
    const ex = sx + rad * 1.44 * prog;
    const ey = sy + rad * 1.2 * prog;

    ctx.strokeStyle = `rgba(255, 110, 38, ${alpha})`;
    ctx.lineWidth = 6 * (1 - p * 0.45);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 246, 200, ${alpha})`;
    ctx.lineWidth = 2.2 * (1 - p * 0.45);
    ctx.beginPath();
    ctx.moveTo(sx + 2, sy + 2);
    ctx.lineTo(ex - 2, ey - 2);
    ctx.stroke();
  });

  ctx.restore();
}

export function drawNileRippleEffect(ctx, fx) {
  const p = 1 - Math.max(0, fx.life / fx.maxLife);
  const alpha = Math.max(0, 1 - p);
  ctx.save();
  ctx.translate(fx.x, fx.y);

  // 3 expanding turquoise water ripples
  for (let i = 0; i < 3; i++) {
    const rp = Math.max(0, p - i * 0.14);
    if (rp <= 0) continue;
    ctx.strokeStyle = `rgba(94, 234, 212, ${alpha * (1 - i * 0.25)})`;
    ctx.lineWidth = Math.max(1, 2.8 - i * 0.6);
    ctx.beginPath();
    ctx.ellipse(0, 16, 20 + rp * 82, 8 + rp * 26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 6 rising luminous lotus petals / droplets
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + p * 0.8;
    const dist = 14 + p * 46;
    const px = Math.cos(ang) * dist;
    const py = 12 - p * 68 + Math.sin(ang) * 8;
    ctx.fillStyle = i % 2 === 0
      ? `rgba(153, 246, 228, ${alpha * 0.9})`
      : `rgba(246, 213, 122, ${alpha * 0.78})`;
    ctx.beginPath();
    ctx.ellipse(px, py, 3.2, 5.5, ang * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawDuatSlashEffect(ctx, fx) {
  const p = 1 - Math.max(0, fx.life / fx.maxLife);
  const alpha = Math.sin(p * Math.PI);
  const r = fx.r || 58;
  ctx.save();
  ctx.translate(fx.x, fx.y);

  // Primary violet crescent void slash
  ctx.save();
  ctx.rotate(-0.55 + p * 0.35);
  ctx.shadowColor = 'rgba(168, 85, 247, 0.9)';
  ctx.shadowBlur = 20;
  ctx.strokeStyle = `rgba(192, 132, 252, ${0.95 * alpha})`;
  ctx.lineWidth = Math.max(1.5, 6.5 * (1 - p * 0.45));
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.92 + p * 26, -Math.PI * 0.44, Math.PI * 0.44);
  ctx.stroke();

  // Gold-white spectral afterimage arc
  ctx.strokeStyle = `rgba(246, 213, 122, ${0.72 * alpha})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-6, 0, r * 0.8 + p * 20, -Math.PI * 0.36, Math.PI * 0.36);
  ctx.stroke();
  ctx.restore();

  // Rising Duat spirit wisps
  for (let i = 0; i < 4; i++) {
    const wx = Math.sin(i * 1.9 + p * 5) * 28;
    const wy = 14 - p * 58 - i * 8;
    ctx.fillStyle = `rgba(216, 180, 254, ${0.65 * alpha})`;
    ctx.beginPath();
    ctx.arc(wx, wy, 3.2 * (1 - p * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawBreakShatterEffect(ctx, fx) {
  const p = 1 - Math.max(0, fx.life / fx.maxLife);
  const alpha = Math.max(0, 1 - p);
  const rad = fx.r || 54;
  ctx.save();
  ctx.translate(fx.x, fx.y);

  // Expanding shockwave ring
  ctx.strokeStyle = `rgba(153, 246, 228, ${0.9 * alpha})`;
  ctx.lineWidth = Math.max(1, 4 * alpha);
  ctx.beginPath();
  ctx.arc(0, 0, rad * (0.35 + p * 1.35), 0, Math.PI * 2);
  ctx.stroke();

  // 10 flying geometric crystalline shards
  for (let k = 0; k < 10; k++) {
    const ang = (k / 10) * Math.PI * 2 + 0.2;
    const dist = rad * (0.2 + p * 1.25);
    const sx = Math.cos(ang) * dist;
    const sy = Math.sin(ang) * dist;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(ang + p * 2.2);
    ctx.fillStyle = k % 2 === 0
      ? `rgba(246, 213, 122, ${alpha})`
      : `rgba(94, 234, 212, ${alpha})`;
    ctx.beginPath();
    ctx.moveTo(0, -8 * (1 - p * 0.4));
    ctx.lineTo(4.5, 0);
    ctx.lineTo(0, 8 * (1 - p * 0.4));
    ctx.lineTo(-4.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

export function drawFlameBurnAura(ctx, x, y, t, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 5; i++) {
    const phase = (t * 2.4 + i * 0.62) % 1;
    const fx = Math.sin(t * 5.2 + i * 2.1) * 20 * scale;
    const fy = -phase * 52 * scale;
    const r = (1 - phase) * 9.5 * scale;
    const g = ctx.createRadialGradient(fx, fy, 1, fx, fy, Math.max(2, r));
    g.addColorStop(0, `rgba(255, 228, 130, ${0.78 * (1 - phase)})`);
    g.addColorStop(0.55, `rgba(255, 96, 42, ${0.6 * (1 - phase)})`);
    g.addColorStop(1, 'rgba(180, 30, 12, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(fx, fy, Math.max(2, r), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Unified live looping status VFX for any alive unit (ally or enemy).
// Reads unit.statuses strictly as an object map (e.g. { burn: 2, regen: 1 }).
export function drawUnitStatusOverlays(ctx, x, y, unit, t = 0) {
  if (!unit) return;
  const st = unit.statuses || {};

  // 1. Burning aura
  if (st.burn > 0) {
    drawFlameBurnAura(ctx, x, y, t, 1.0);
  }

  // 2. Shimmering golden-teal Shield ward dome
  if ((unit.shield || 0) > 0) {
    ctx.save();
    const pulse = 0.22 + Math.sin(t * 3.5) * 0.08;
    ctx.strokeStyle = `rgba(153, 246, 228, ${pulse + 0.36})`;
    ctx.lineWidth = 2.2;
    ctx.fillStyle = `rgba(94, 234, 212, ${pulse * 0.3})`;
    ctx.beginPath();
    ctx.arc(x, y - 6, 48, Math.PI * 0.92, Math.PI * 2.08);
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  // 3. Orbiting golden stun/broken stars
  if (st.stun > 0 || unit.broken) {
    ctx.save();
    ctx.translate(x, y - 54);
    for (let i = 0; i < 3; i++) {
      const ang = t * 3.2 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(ang) * 26;
      const sy = Math.sin(ang) * 7;
      ctx.fillStyle = '#f6d57a';
      ctx.shadowColor = '#f6d57a';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 5);
      ctx.lineTo(sx + 2.2, sy - 1.5);
      ctx.lineTo(sx + 5, sy);
      ctx.lineTo(sx + 2.2, sy + 1.5);
      ctx.lineTo(sx, sy + 5);
      ctx.lineTo(sx - 2.2, sy + 1.5);
      ctx.lineTo(sx - 5, sy);
      ctx.lineTo(sx - 2.2, sy - 1.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Pulsing crimson downward chevrons for weaken / armor_break
  if (st.weaken > 0 || st.armor_break > 0) {
    ctx.save();
    const bob = Math.sin(t * 4.5) * 3;
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    [0, 8].forEach((dy) => {
      const cx = x + 36;
      const cy = y - 22 + bob + dy;
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy - 3);
      ctx.lineTo(cx, cy + 2);
      ctx.lineTo(cx + 5, cy - 3);
      ctx.stroke();
    });
    ctx.restore();
  }

  // 5. Rising turquoise-gold healing motes for regen
  if (st.regen > 0) {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const phase = (t * 1.4 + i * 0.25) % 1;
      const mx = x + Math.sin(i * 2.4 + t * 2.5) * 26;
      const my = y + 10 - phase * 62;
      ctx.fillStyle = i % 2 === 0
        ? `rgba(94, 234, 212, ${0.8 * (1 - phase)})`
        : `rgba(246, 213, 122, ${0.72 * (1 - phase)})`;
      ctx.beginPath();
      ctx.arc(mx, my, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
