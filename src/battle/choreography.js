// =========================================================================
// TEMPLE OF RA — SIGNATURE COMBAT CHOREOGRAPHY & HIGH-CRAFT ADDITIVE VFX
// Multi-pass additive glow trails, spinning cast sigils, sprite-ghost melee
// dashes, element-matched impact shapes, enemy choreography & status auras.
// =========================================================================

/**
 * Returns choreography blueprint for any deity card (with ★1–★3 rank escalation)
 */
export function getSkillChoreography(card) {
  const s = card.isUlt ? 3 : (card.star || 1);
  const id = card.cardId;

  const map = {
    // Medjay Guard (Sun • Vanguard)
    medjay_1: {
      mode: 'dash', visual: 'dash_spear', sfxLaunch: 'whoosh',
      hits: s >= 2 ? 2 : 1, travelMs: 180, hitIntervalMs: 125,
    },
    medjay_2: {
      mode: 'support', visual: 'phalanx_wall', sfxLaunch: 'shieldGong',
      hits: 1, travelMs: 260, hitIntervalMs: 0,
    },
    medjay_ult: {
      mode: 'aoe_slam', visual: 'giza_wall_slam', sfxLaunch: 'shieldGong',
      hits: 2, travelMs: 290, hitIntervalMs: 145,
    },

    // Lotus Priestess (Nile • Priest)
    lotus_1: {
      mode: 'projectile', visual: 'water_tendril', sfxLaunch: 'tide',
      hits: s >= 2 ? 2 : 1, travelMs: 290, hitIntervalMs: 125,
    },
    lotus_2: {
      mode: 'support', visual: 'lotus_bloom', sfxLaunch: 'tide',
      hits: 1, travelMs: 270, hitIntervalMs: 0,
    },
    lotus_ult: {
      mode: 'support', visual: 'nile_tide', sfxLaunch: 'tide',
      hits: 1, travelMs: 350, hitIntervalMs: 0,
    },

    // Bastet (Flame • Striker)
    bastet_1: {
      mode: 'dash', visual: 'dash_claw', sfxLaunch: 'slash',
      hits: s >= 3 ? 3 : 2, travelMs: 170, hitIntervalMs: 110,
    },
    bastet_2: {
      mode: 'aoe_proj', visual: 'flame_crescent', sfxLaunch: 'slash',
      hits: s >= 2 ? 2 : 1, travelMs: 270, hitIntervalMs: 125,
    },
    bastet_ult: {
      mode: 'dash', visual: 'claw_flurry', sfxLaunch: 'slash',
      hits: 4, travelMs: 155, hitIntervalMs: 95,
    },

    // Anubis (Duat • Mystic)
    anubis_1: {
      mode: 'projectile', visual: 'duat_bolt', sfxLaunch: 'bolt',
      hits: s >= 2 ? 2 : 1, travelMs: 245, hitIntervalMs: 120,
    },
    anubis_2: {
      mode: 'aoe_sky', visual: 'scales_beam', sfxLaunch: 'bolt',
      hits: s >= 2 ? 2 : 1, travelMs: 270, hitIntervalMs: 135,
    },
    anubis_ult: {
      mode: 'aoe_sky', visual: 'maat_judgment', sfxLaunch: 'bolt',
      hits: 3, travelMs: 330, hitIntervalMs: 150,
    },

    // Horus (Sun • Striker)
    horus_1: {
      mode: 'projectile', visual: 'falcon_javelin', sfxLaunch: 'whoosh',
      hits: s >= 2 ? 2 : 1, travelMs: 240, hitIntervalMs: 120,
    },
    horus_2: {
      mode: 'aoe_sky', visual: 'sky_eye', sfxLaunch: 'whoosh',
      hits: 2, travelMs: 290, hitIntervalMs: 140,
    },
    horus_ult: {
      mode: 'aoe_rain', visual: 'spear_rain', sfxLaunch: 'whoosh',
      hits: 3, travelMs: 290, hitIntervalMs: 135,
    },

    // Ra (Sun • Mystic)
    ra_1: {
      mode: 'aoe_proj', visual: 'solar_lance', sfxLaunch: 'whoosh',
      hits: 2, travelMs: 275, hitIntervalMs: 125,
    },
    ra_2: {
      mode: 'beam', visual: 'solar_beam', sfxLaunch: 'bolt',
      hits: s >= 3 ? 3 : 2, travelMs: 230, hitIntervalMs: 120,
    },
    ra_ult: {
      mode: 'aoe_sky', visual: 'eclipse_disc', sfxLaunch: 'ult',
      hits: 3, travelMs: 370, hitIntervalMs: 170,
    },
  };

  return map[id] || {
    mode: card.target === 'all' ? 'aoe_proj' : 'projectile',
    visual: card.element === 'duat' ? 'duat_bolt' : card.element === 'nile' ? 'water_tendril' : card.element === 'flame' ? 'flame_crescent' : 'solar_lance',
    sfxLaunch: card.element === 'nile' ? 'tide' : card.element === 'duat' ? 'bolt' : 'whoosh',
    hits: s >= 2 ? 2 : 1,
    travelMs: 260,
    hitIntervalMs: 125,
  };
}

/**
 * Returns choreography blueprint for enemy attacks (4 enemy types)
 */
export function getEnemyChoreography(enemy) {
  if (enemy.type === 'scarab') {
    return { mode: 'projectile', visual: 'scarab_orb', sfxLaunch: 'bolt', travelMs: 280, skillName: 'Venom Scythe' };
  }
  if (enemy.type === 'jackal') {
    return { mode: 'dash', visual: 'jackal_pounce', sfxLaunch: 'slash', travelMs: 190, skillName: 'Dusk Pounce' };
  }
  if (enemy.type === 'colossus') {
    if (enemy.intent?.type === 'aoe') {
      return { mode: 'aoe_slam', visual: 'colossus_quake', sfxLaunch: 'shieldGong', travelMs: 320, skillName: enemy.intent.isUlt ? 'Monolith Cataclysm' : 'Seismic Slam' };
    }
    return { mode: 'projectile', visual: 'colossus_boulder', sfxLaunch: 'whoosh', travelMs: 290, skillName: 'Sandstone Hurl' };
  }
  if (enemy.intent?.type === 'aoe') {
    return { mode: 'aoe_proj', visual: 'apophis_wave', sfxLaunch: 'bolt', travelMs: 320, skillName: enemy.intent.isUlt ? 'Devour the Sun' : 'Coils of Chaos' };
  }
  return { mode: 'projectile', visual: 'apophis_flame', sfxLaunch: 'slash', travelMs: 265, skillName: 'Chaos Fang' };
}

/**
 * Shared live position & tangent helper for projectiles and motion trails
 */
export function getProjectilePos(p) {
  const t = Math.max(0, Math.min(1, p.elapsed / Math.max(0.05, p.dur)));
  const cx = p.x0 + (p.x1 - p.x0) * t;
  const cy = p.y0 + (p.y1 - p.y0) * t + (p.arc ? -Math.sin(t * Math.PI) * p.arc : 0);
  const dy = (p.y1 - p.y0) + (p.arc ? -Math.cos(t * Math.PI) * p.arc * Math.PI : 0);
  const ang = Math.atan2(dy, p.x1 - p.x0);
  return { t, cx, cy, ang };
}

/**
 * Draws a single active cast sigil, sprite ghost, projectile, beam, spear rain,
 * scales, eclipse disc, lotus bloom, wall, or massive elemental reaction burst.
 */
export function drawProjectile(ctx, p) {
  const { t, cx, cy, ang } = getProjectilePos(p);
  const easeOut = 1 - Math.pow(1 - t, 3);
  const rank = p.rank || 1;
  const sc = rank >= 3 ? 1.26 : rank === 2 ? 1.12 : 1.0;

  ctx.save();
  switch (p.visual) {
    case 'cast_sigil': {
      // Spinning inscribed Egyptian elemental sigil at caster during wind-up beat
      const a = Math.sin(t * Math.PI);
      const r = (28 + easeOut * 22) * sc;
      const col = p.col || '#f5d073';
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, a * 0.92);
      ctx.translate(p.x0, p.y0);
      // Soft radial energy bloom
      const bg = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.45);
      bg.addColorStop(0, '#fff9e6');
      bg.addColorStop(0.38, col);
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2); ctx.fill();
      // Rotating outer ring with cardinal ticks
      ctx.rotate(t * Math.PI * 1.8);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const ra = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ra) * (r - 5), Math.sin(ra) * (r - 5));
        ctx.lineTo(Math.cos(ra) * (r + 5), Math.sin(ra) * (r + 5));
        ctx.stroke();
      }
      // Counter-rotating inscribed diamond
      ctx.rotate(-t * Math.PI * 3.1);
      const dr = r * 0.72;
      ctx.strokeStyle = '#fff6d6';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -dr); ctx.lineTo(dr, 0); ctx.lineTo(0, dr); ctx.lineTo(-dr, 0);
      ctx.closePath(); ctx.stroke();
      // Gathering inward rune motes
      for (let i = 0; i < 4; i++) {
        const ma = (i / 4) * Math.PI * 2 + t * 4;
        const md = r * (1.35 - t * 1.0);
        ctx.fillStyle = '#fffef0';
        ctx.beginPath(); ctx.arc(Math.cos(ma) * md, Math.sin(ma) * md, 2.8, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }

    case 'sprite_ghost': {
      // Translucent tinted afterimage of the actual dashing deity/enemy sprite
      const a = (1 - t) * (p.alpha || 0.42);
      if (p.im && p.im.complete && p.im.naturalWidth && a > 0.02) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a;
        ctx.translate(p.x0, p.y0 + 8);
        ctx.filter = 'brightness(1.45) contrast(1.1)';
        ctx.drawImage(p.im, -p.w / 2, -p.h, p.w, p.h);
      } else if (a > 0.02) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a;
        ctx.strokeStyle = p.col || '#f5d073';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(p.x0, p.y0 - 30); ctx.lineTo(p.x1, p.y1 - 30); ctx.stroke();
      }
      break;
    }

    case 'falcon_javelin':
    case 'solar_lance':
    case 'spear_rain': {
      const isSolar = p.visual === 'solar_lance';
      const len = (p.visual === 'spear_rain' ? 84 : 102) * sc;
      ctx.translate(cx, cy);
      ctx.rotate(ang);

      // Additive energy ribbon trail
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const tg = ctx.createLinearGradient(-len * 1.85, 0, len * 0.45, 0);
      tg.addColorStop(0, 'rgba(245, 208, 115, 0)');
      tg.addColorStop(0.55, isSolar ? 'rgba(255, 145, 42, 0.45)' : 'rgba(245, 208, 115, 0.38)');
      tg.addColorStop(1, 'rgba(255, 250, 224, 0.96)');
      ctx.strokeStyle = tg;
      ctx.lineWidth = (isSolar ? 16 : 11) * sc;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-len * 1.75, 0); ctx.lineTo(len * 0.25, 0); ctx.stroke();

      // Thin white-hot inner core
      ctx.strokeStyle = 'rgba(255, 255, 244, 0.9)';
      ctx.lineWidth = 3 * sc;
      ctx.beginPath(); ctx.moveTo(-len * 1.1, 0); ctx.lineTo(len * 0.45, 0); ctx.stroke();

      // Concentric wind-break shock rings along shaft
      if (p.visual !== 'spear_rain') {
        [-0.55, -0.15].forEach((posF, idx) => {
          ctx.strokeStyle = `rgba(255, 242, 194, ${0.58 - idx * 0.16})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(len * posF, 0, 5.5 * sc, (15 + idx * 4) * sc, 0, 0, Math.PI * 2);
          ctx.stroke();
        });
      }
      ctx.restore();

      // Golden carved shaft
      ctx.strokeStyle = '#d9a438';
      ctx.lineWidth = 3.2 * sc;
      ctx.beginPath(); ctx.moveTo(-len * 0.72, 0); ctx.lineTo(len * 0.32, 0); ctx.stroke();

      // Swept gilded falcon wings / fletching
      if (p.visual !== 'spear_rain') {
        ctx.fillStyle = isSolar ? 'rgba(255, 198, 86, 0.92)' : 'rgba(245, 208, 115, 0.88)';
        ctx.strokeStyle = '#fff3c4';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-len * 0.04, 0);
        ctx.lineTo(-len * 0.48, -20 * sc);
        ctx.lineTo(-len * 0.24, -5 * sc);
        ctx.lineTo(-len * 0.48, 20 * sc);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }

      // Razor illuminated spearhead
      ctx.fillStyle = '#fffbe8';
      ctx.strokeStyle = '#c99a42';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(len * 0.64, 0);
      ctx.lineTo(len * 0.06, -9.5 * sc);
      ctx.lineTo(len * 0.22, 0);
      ctx.lineTo(len * 0.06, 9.5 * sc);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      break;
    }

    case 'duat_bolt': {
      const alpha = t < 0.72 ? 1 : (1 - t) / 0.28;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, alpha);
      const segs = 9;
      const drawBolt = (col, lw, jit, offSeed = 0) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x0, p.y0);
        for (let i = 1; i < segs; i++) {
          const f = i / segs;
          const bx = p.x0 + (p.x1 - p.x0) * f;
          const by = p.y0 + (p.y1 - p.y0) * f + (Math.sin(f * 21 + p.seed + offSeed + p.elapsed * 48) * jit);
          ctx.lineTo(bx, by);
        }
        ctx.lineTo(p.x1, p.y1);
        ctx.stroke();
      };
      // Main lance + secondary branching crackle
      drawBolt('rgba(168, 85, 247, 0.8)', 14 * sc, 20, 0);
      drawBolt('rgba(216, 180, 254, 0.5)', 6 * sc, 26, 2.4);
      drawBolt('#f5d073', 4.4 * sc, 12, 0);
      drawBolt('#ffffff', 2.2, 7, 0);
      // Pulsing orb node traveling down the lance
      const og = ctx.createRadialGradient(cx, cy, 2, cx, cy, 24 * sc);
      og.addColorStop(0, '#ffffff');
      og.addColorStop(0.45, '#c084fc');
      og.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = og;
      ctx.beginPath(); ctx.arc(cx, cy, 24 * sc, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'solar_beam': {
      const a = Math.sin(t * Math.PI);
      const w = (18 + 24 * a) * sc;
      ctx.globalCompositeOperation = 'lighter';
      // Wide outer bloom
      const grad = ctx.createLinearGradient(p.x0, p.y0, p.x1, p.y1);
      grad.addColorStop(0, `rgba(255, 244, 200, ${0.9 * a})`);
      grad.addColorStop(0.5, `rgba(245, 186, 56, ${0.82 * a})`);
      grad.addColorStop(1, `rgba(255, 240, 182, ${0.95 * a})`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = w * 1.45;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x0, p.y0); ctx.lineTo(p.x1, p.y1); ctx.stroke();
      // Crisp white-hot core
      ctx.strokeStyle = `rgba(255,255,248,${a})`;
      ctx.lineWidth = w * 0.36;
      ctx.beginPath(); ctx.moveTo(p.x0, p.y0); ctx.lineTo(p.x1, p.y1); ctx.stroke();
      // Concentric expanding solar rings along beam
      for (let i = 1; i <= 3; i++) {
        const f = i / 4;
        const rx = p.x0 + (p.x1 - p.x0) * f;
        const ry = p.y0 + (p.y1 - p.y0) * f;
        ctx.strokeStyle = `rgba(255, 238, 174, ${0.9 * a})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.ellipse(rx, ry, 8, (18 + 12 * a) * sc, ang, 0, Math.PI * 2); ctx.stroke();
      }
      break;
    }

    case 'water_tendril': {
      const len = 84 * sc;
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.globalCompositeOperation = 'lighter';
      // Dual intertwined turquoise/foam ribbons
      const drawStream = (col, lw, phase, amp) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw * sc;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.bezierCurveTo(
          -len * 0.66, -amp * sc * Math.sin(t * Math.PI * 4 + phase),
          -len * 0.33, amp * sc * Math.sin(t * Math.PI * 4 + phase),
          12, 0
        );
        ctx.stroke();
      };
      drawStream('rgba(45, 212, 191, 0.72)', 13, 0, 18);
      drawStream('rgba(125, 211, 252, 0.68)', 7, Math.PI, 15);
      drawStream('rgba(240, 253, 250, 0.92)', 3.2, 0, 12);
      // Glowing waterhead droplet
      const wg = ctx.createRadialGradient(12, 0, 1, 12, 0, 18 * sc);
      wg.addColorStop(0, '#f0fdfa');
      wg.addColorStop(0.5, '#2dd4bf');
      wg.addColorStop(1, 'rgba(45, 212, 191, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath(); ctx.arc(12, 0, 18 * sc, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'flame_crescent': {
      const a = 1 - Math.pow(Math.max(0, t - 0.6) / 0.4, 2);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, a);
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      const r = 48 * sc;
      // Wide fiery arc bloom
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.58)';
      ctx.lineWidth = 22 * sc;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-r * 0.45, 0, r, -Math.PI * 0.46, Math.PI * 0.46); ctx.stroke();
      // Mid orange blade
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 10 * sc;
      ctx.beginPath(); ctx.arc(-r * 0.4, 0, r * 0.98, -Math.PI * 0.42, Math.PI * 0.42); ctx.stroke();
      // Hot white-gold leading edge
      ctx.strokeStyle = '#fff7d6';
      ctx.lineWidth = 3.8 * sc;
      ctx.beginPath(); ctx.arc(-r * 0.34, 0, r * 0.96, -Math.PI * 0.38, Math.PI * 0.38); ctx.stroke();
      break;
    }

    case 'sky_eye': {
      const a = Math.sin(t * Math.PI);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, a);
      ctx.translate(p.x0, p.y0);
      ctx.scale(0.85 + easeOut * 0.4, 0.85 + easeOut * 0.4);
      const eg = ctx.createRadialGradient(0, 0, 6, 0, 0, 64);
      eg.addColorStop(0, 'rgba(255, 246, 200, 0.62)');
      eg.addColorStop(0.5, 'rgba(245, 208, 115, 0.24)');
      eg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = eg;
      ctx.beginPath(); ctx.arc(0, 0, 64, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff2be';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-38, 0); ctx.quadraticCurveTo(0, -26, 38, 0); ctx.quadraticCurveTo(0, 26, -38, 0);
      ctx.stroke();
      ctx.fillStyle = '#fffef0';
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, a * 0.92);
      ctx.strokeStyle = 'rgba(245, 208, 115, 0.72)';
      ctx.lineWidth = 18 * a;
      ctx.beginPath(); ctx.moveTo(p.x0, p.y0 + 10); ctx.lineTo(p.x1, p.y1); ctx.stroke();
      ctx.strokeStyle = '#fffef6';
      ctx.lineWidth = 5 * a;
      ctx.beginPath(); ctx.moveTo(p.x0, p.y0 + 10); ctx.lineTo(p.x1, p.y1); ctx.stroke();
      break;
    }

    case 'scales_beam':
    case 'maat_judgment': {
      const isUlt = p.visual === 'maat_judgment';
      const a = Math.sin(t * Math.PI);
      ctx.globalAlpha = Math.max(0, a);
      ctx.translate(p.x0, p.y0);
      const w = isUlt ? 170 : 114;
      const tilt = Math.sin(t * Math.PI * 2) * 0.14;
      ctx.rotate(tilt);
      ctx.strokeStyle = '#f5d073';
      ctx.lineWidth = isUlt ? 5.5 : 3.8;
      ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(0, 12); ctx.stroke();
      [-w / 2, w / 2].forEach(sx => {
        ctx.strokeStyle = '#d8b4fe'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx - 18, 28); ctx.moveTo(sx, 0); ctx.lineTo(sx + 18, 28); ctx.stroke();
        ctx.fillStyle = '#f5d073';
        ctx.beginPath(); ctx.ellipse(sx, 30, 19, 5.5, 0, 0, Math.PI * 2); ctx.fill();
      });
      ctx.restore();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, a * 0.88);
      const g = ctx.createLinearGradient(p.x1, p.y0, p.x1, p.y1);
      g.addColorStop(0, 'rgba(192, 132, 252, 0.9)');
      g.addColorStop(0.65, 'rgba(245, 208, 115, 0.45)');
      g.addColorStop(1, 'rgba(245, 208, 115, 0.08)');
      ctx.fillStyle = g;
      const bw = isUlt ? 86 : 50;
      ctx.fillRect(p.x1 - bw / 2, p.y0, bw, Math.max(10, p.y1 - p.y0 + 18));
      break;
    }

    case 'eclipse_disc': {
      const a = Math.sin(Math.min(1, t * 1.15) * Math.PI);
      const discY = p.y0 + (p.y1 - p.y0 - 65) * easeOut;
      const r = 48 + 28 * easeOut;
      ctx.globalCompositeOperation = 'lighter';
      const cg = ctx.createRadialGradient(p.x1, discY, r * 0.62, p.x1, discY, r * 2.35);
      cg.addColorStop(0, `rgba(255, 240, 175, ${0.98 * a})`);
      cg.addColorStop(0.42, `rgba(249, 115, 22, ${0.7 * a})`);
      cg.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(p.x1, discY, r * 2.35, 0, Math.PI * 2); ctx.fill();
      if (t > 0.3) {
        ctx.fillStyle = `rgba(255, 242, 198, ${0.65 * a})`;
        ctx.fillRect(p.x1 - r * 0.52, discY, r * 1.04, Math.max(0, p.y1 - discY + 24));
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#0c0806';
      ctx.strokeStyle = '#fff5cc';
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(p.x1, discY, r * 0.72, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      break;
    }

    case 'giza_wall_slam':
    case 'phalanx_wall':
    case 'colossus_quake': {
      const a = Math.sin(t * Math.PI);
      const isHostile = p.visual === 'colossus_quake';
      const w = p.visual === 'phalanx_wall' ? 200 : 126;
      const h = (p.visual === 'phalanx_wall' ? 110 : 94) * easeOut;
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = isHostile ? 'rgba(180, 110, 56, 0.58)' : 'rgba(229, 190, 109, 0.44)';
      ctx.strokeStyle = isHostile ? '#fbbf24' : '#fff4cf';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(p.x1 - w * 0.55, p.y1 + 12);
      ctx.lineTo(p.x1 - w * 0.35, p.y1 - h);
      ctx.lineTo(p.x1 + w * 0.35, p.y1 - h);
      ctx.lineTo(p.x1 + w * 0.55, p.y1 + 12);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 248, 220, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p.x1 - w * 0.25, p.y1 - h * 0.5);
      ctx.lineTo(p.x1, p.y1 - h * 0.82);
      ctx.lineTo(p.x1 + w * 0.25, p.y1 - h * 0.5);
      ctx.stroke();
      break;
    }

    case 'lotus_bloom':
    case 'nile_tide': {
      const a = Math.sin(t * Math.PI);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.max(0, a);
      if (p.visual === 'nile_tide') {
        const tx = p.x0 + (p.x1 - p.x0) * easeOut;
        const g = ctx.createLinearGradient(tx - 105, 0, tx + 105, 0);
        g.addColorStop(0, 'rgba(45, 212, 191, 0)');
        g.addColorStop(0.5, 'rgba(94, 234, 212, 0.62)');
        g.addColorStop(1, 'rgba(224, 242, 254, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(tx - 105, p.y1 - 170, 210, 190);
      }
      for (let i = 0; i < 8; i++) {
        const pa = (i / 8) * Math.PI * 2 + t * 2.4;
        const r = 18 + easeOut * 38;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(94, 234, 212, 0.82)' : 'rgba(224, 242, 254, 0.85)';
        ctx.beginPath();
        ctx.ellipse(p.x1 + Math.cos(pa) * r, p.y1 - 32 + Math.sin(pa) * r * 0.45, 11, 5.5, pa, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'solar_surge': {
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.globalCompositeOperation = 'lighter';
      const sg = ctx.createLinearGradient(-145, 0, 22, 0);
      sg.addColorStop(0, 'rgba(245, 208, 115, 0)');
      sg.addColorStop(0.65, 'rgba(255, 186, 62, 0.7)');
      sg.addColorStop(1, '#fffef0');
      ctx.strokeStyle = sg;
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-145, 0); ctx.lineTo(0, 0); ctx.stroke();
      ctx.fillStyle = '#f5d073';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(-42, -32); ctx.lineTo(-18, -6);
      ctx.lineTo(-42, 32); ctx.lineTo(0, 0); ctx.fill();
      const cg = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
      cg.addColorStop(0, '#ffffff');
      cg.addColorStop(0.45, '#fde68a');
      cg.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'scarab_orb': {
      ctx.translate(cx, cy);
      ctx.globalCompositeOperation = 'lighter';
      const og = ctx.createRadialGradient(0, 0, 2, 0, 0, 20);
      og.addColorStop(0, '#f5d0fe');
      og.addColorStop(0.48, '#a855f7');
      og.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = og;
      ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'colossus_boulder': {
      ctx.translate(cx, cy);
      ctx.rotate(t * 9);
      ctx.fillStyle = '#b48a54';
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-17, -8); ctx.lineTo(0, -19); ctx.lineTo(18, -6);
      ctx.lineTo(14, 14); ctx.lineTo(-11, 17); ctx.closePath();
      ctx.fill(); ctx.stroke();
      break;
    }

    case 'apophis_flame':
    case 'apophis_wave': {
      const r = p.visual === 'apophis_wave' ? 32 : 18;
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.globalCompositeOperation = 'lighter';
      const ag = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.55);
      ag.addColorStop(0, '#fff1f2');
      ag.addColorStop(0.45, '#f43f5e');
      ag.addColorStop(1, 'rgba(136, 19, 55, 0)');
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.55, 0, Math.PI * 2); ctx.fill();
      break;
    }

    case 'reaction_burst': {
      const a = Math.max(0, 1 - t);
      const col = p.col || '#f5d073';
      const col2 = p.col2 || '#fff4cf';
      const r1 = 30 + easeOut * 116;
      const r2 = 18 + easeOut * 78;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a * 0.95;
      const rg = ctx.createRadialGradient(p.x1, p.y1, 4, p.x1, p.y1, r1);
      rg.addColorStop(0, col2);
      rg.addColorStop(0.45, col);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(p.x1, p.y1, r1, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col2; ctx.lineWidth = 4.2 * a;
      ctx.beginPath(); ctx.arc(p.x1, p.y1, r1 * 0.85, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 2.8 * a;
      ctx.beginPath(); ctx.ellipse(p.x1, p.y1, r2 * 1.38, r2 * 0.48, 0, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const ang2 = (i / 12) * Math.PI * 2 + t * 0.65;
        const d0 = r2 * 0.52;
        const d1 = r1 * 1.12;
        ctx.strokeStyle = i % 2 === 0 ? col2 : col;
        ctx.lineWidth = (i % 2 === 0 ? 3.4 : 2) * a;
        ctx.beginPath();
        ctx.moveTo(p.x1 + Math.cos(ang2) * d0, p.y1 + Math.sin(ang2) * d0);
        ctx.lineTo(p.x1 + Math.cos(ang2) * d1, p.y1 + Math.sin(ang2) * d1);
        ctx.stroke();
      }
      break;
    }
  }
  ctx.restore();
}

/**
 * Draws bespoke element- & weapon-matched impact shapes on contact
 */
export function drawImpactEffect(ctx, ef) {
  const a = Math.max(0, ef.life / ef.maxLife);
  const p = 1 - a;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  switch (ef.kind) {
    case 'pierce_cone': {
      ctx.translate(ef.x, ef.y - 36);
      ctx.globalAlpha = a * 0.94;
      const len = (54 + p * 68) * (ef.heavy ? 1.25 : 1);
      const spread = 24 + p * 28;
      const g = ctx.createLinearGradient(-16, 0, len, 0);
      g.addColorStop(0, '#fffef0');
      g.addColorStop(0.55, ef.col || '#f5d073');
      g.addColorStop(1, 'rgba(245, 208, 115, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(len, -spread);
      ctx.lineTo(len * 0.78, 0);
      ctx.lineTo(len, spread);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fff9df';
      ctx.lineWidth = 2.6 * a;
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(len * 0.92, 0); ctx.stroke();
      break;
    }
    case 'claw_cross': {
      ctx.translate(ef.x, ef.y - 36);
      ctx.globalAlpha = a * 0.96;
      const r = (ef.r || 58) * (0.85 + p * 0.45);
      const c1 = ef.col || '#f97316';
      const drawArc = (rot, offY) => {
        ctx.save();
        ctx.rotate(rot);
        ctx.strokeStyle = c1;
        ctx.lineWidth = 8.5 * a;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-r, offY - r * 0.2);
        ctx.quadraticCurveTo(0, offY - r * 0.55, r, offY + r * 0.2);
        ctx.stroke();
        ctx.strokeStyle = '#fff9dc';
        ctx.lineWidth = 2.6 * a;
        ctx.beginPath();
        ctx.moveTo(-r * 0.85, offY - r * 0.16);
        ctx.quadraticCurveTo(0, offY - r * 0.48, r * 0.85, offY + r * 0.16);
        ctx.stroke();
        ctx.restore();
      };
      drawArc(-0.55, -8);
      drawArc(0.55, 8);
      break;
    }
    case 'nile_splash': {
      ctx.translate(ef.x, ef.y - 28);
      ctx.globalAlpha = a * 0.92;
      const r = 34 + p * 56;
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 5 * a;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.82, Math.PI * 0.78, Math.PI * 2.1); ctx.stroke();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.5 * a;
      ctx.beginPath(); ctx.ellipse(0, 22, r * 1.15, r * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'duat_fracture': {
      ctx.translate(ef.x, ef.y - 38);
      ctx.globalAlpha = a * 0.95;
      const r = 30 + p * 58;
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 3.6 * a;
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r * 0.72, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.72, 0);
      ctx.closePath(); ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.2 * a;
      ctx.beginPath();
      ctx.moveTo(-r * 0.9, -r * 0.35); ctx.lineTo(r * 0.9, r * 0.35);
      ctx.moveTo(-r * 0.4, r * 0.85); ctx.lineTo(r * 0.4, -r * 0.85);
      ctx.stroke();
      break;
    }
    case 'giza_debris': {
      ctx.translate(ef.x, ef.y - 10);
      ctx.globalAlpha = a * 0.92;
      const r = 36 + p * 82;
      ctx.strokeStyle = '#f5d073';
      ctx.lineWidth = 4 * a;
      ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const d = 14 + p * 64;
        ctx.fillStyle = i % 2 === 0 ? '#fde68a' : '#d6a44e';
        ctx.beginPath();
        ctx.rect(Math.cos(ang) * d - 4, -p * 34 + Math.sin(ang) * d * 0.35 - 4, 8 * a + 2, 8 * a + 2);
        ctx.fill();
      }
      break;
    }
  }
  ctx.restore();
}

/**
 * Draws subtle, readable live on-sprite visual auras for active Shields & Statuses
 */
export function drawStatusAuras(ctx, unit, dx, py, h, time, isAlly) {
  ctx.save();
  // Shimmering Golden Shield Dome
  if (unit.shield > 0) {
    const pulse = 0.6 + 0.25 * Math.sin(time * 4.5);
    const rx = unit.isBoss ? 68 : 48;
    const ry = h * 0.52;
    const cy = py - h * 0.44;
    const sg = ctx.createRadialGradient(dx, cy, rx * 0.4, dx, cy, rx * 1.08);
    sg.addColorStop(0, 'rgba(245, 208, 115, 0)');
    sg.addColorStop(0.82, `rgba(245, 208, 115, ${0.14 * pulse})`);
    sg.addColorStop(1, `rgba(255, 240, 189, ${0.52 * pulse})`);
    ctx.fillStyle = sg;
    ctx.strokeStyle = `rgba(245, 208, 115, ${0.72 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(dx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  const st = unit.statuses || {};
  if (st.burn > 0) {
    for (let i = 0; i < 4; i++) {
      const f = (time * 1.15 + i * 0.25) % 1;
      const ex = dx + Math.sin(time * 4 + i * 2.1) * (unit.isBoss ? 36 : 22);
      const ey = py - 12 - f * h * 0.82;
      ctx.globalAlpha = (1 - f) * 0.88;
      ctx.fillStyle = i % 2 === 0 ? '#fb923c' : '#fde047';
      ctx.beginPath(); ctx.arc(ex, ey, 3.2 * (1 - f * 0.5), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  if (st.armor_break > 0) {
    const fy = py - h * 0.46;
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.82)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dx - 16, fy - 14); ctx.lineTo(dx - 4, fy - 2);
    ctx.lineTo(dx + 8, fy - 10); ctx.lineTo(dx + 15, fy + 8);
    ctx.stroke();
  }

  if (st.stun > 0 || unit.broken) {
    const hy = py - h - 4;
    const rx = isAlly ? 24 : (unit.isBoss ? 38 : 26);
    for (let i = 0; i < 3; i++) {
      const a = time * 4.2 + (i * Math.PI * 2) / 3;
      const sx = dx + Math.cos(a) * rx;
      const sy = hy + Math.sin(a) * 6;
      ctx.fillStyle = unit.broken ? '#5eead4' : '#fde047';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 4.5); ctx.lineTo(sx + 3.2, sy);
      ctx.lineTo(sx, sy + 4.5); ctx.lineTo(sx - 3.2, sy);
      ctx.closePath();
      ctx.fill();
    }
  }

  if (st.atk_up > 0) {
    for (let i = 0; i < 2; i++) {
      const f = (time * 0.9 + i * 0.5) % 1;
      const cx = dx + (i === 0 ? -24 : 24);
      const cy = py - 24 - f * 58;
      ctx.globalAlpha = (1 - f) * 0.85;
      ctx.strokeStyle = '#f5d073'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy + 4); ctx.lineTo(cx, cy - 2); ctx.lineTo(cx + 5, cy + 4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  if (st.crit_up > 0) {
    const sx = dx + Math.cos(time * 3.1) * 30;
    const sy = py - h * 0.65 + Math.sin(time * 3.1) * 8;
    ctx.fillStyle = '#fff6d6';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 5); ctx.lineTo(sx + 1.8, sy - 1.8); ctx.lineTo(sx + 5, sy);
    ctx.lineTo(sx + 1.8, sy + 1.8); ctx.lineTo(sx, sy + 5); ctx.lineTo(sx - 1.8, sy + 1.8);
    ctx.lineTo(sx - 5, sy); ctx.lineTo(sx - 1.8, sy - 1.8); ctx.closePath(); ctx.fill();
  }

  if (st.regen > 0) {
    for (let i = 0; i < 3; i++) {
      const f = (time * 0.85 + i * 0.33) % 1;
      ctx.globalAlpha = (1 - f) * 0.82;
      ctx.fillStyle = '#5eead4';
      ctx.beginPath(); ctx.arc(dx + Math.sin(time * 3 + i * 2) * 24, py - 14 - f * 64, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  if (st.curse > 0) {
    for (let i = 0; i < 2; i++) {
      const a = time * -3 + i * Math.PI;
      const ox = dx + Math.cos(a) * (unit.isBoss ? 48 : 30);
      const oy = py - h * 0.45 + Math.sin(a) * 14;
      ctx.fillStyle = '#c084fc';
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(ox, oy, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  if (st.bleed > 0) {
    for (let i = 0; i < 3; i++) {
      const f = (time * 1.2 + i * 0.33) % 1;
      ctx.globalAlpha = (1 - f) * 0.85;
      ctx.fillStyle = '#fb7185';
      ctx.beginPath(); ctx.arc(dx + (i - 1) * 14, py - h * 0.65 + f * 55, 2.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
