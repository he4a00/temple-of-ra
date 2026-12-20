// Custom per-Netjer Invocation reveal data + procedural 60fps Canvas spectacle engine.

export const NETJER_REVEAL_FX = {
  ra: {
    hieroglyphs: '𓇳 𓆣 𓁹 𓊹 𓋹 𓂀',
    sealTitle: 'ECLIPSE OF THE ETERNAL SUN',
    lore: 'First among the Ennead and sovereign of the Solar Barque. Each dawn, Ra sails across the Duat to scatter the coils of Apophis and kindle light over Kemet.',
    primary: '#ff7b47',
    secondary: '#f6d57a',
    glow: 'rgba(255, 118, 72, 0.8)',
    sigil: 'eclipse',
  },
  horus: {
    hieroglyphs: '𓅃 𓂀 𓇳 𓋹 𓊹',
    sealTitle: 'SOVEREIGN OF THE SKY',
    lore: 'The falcon-crowned avenger whose right eye is the sun and left eye is the moon. From the zenith of heaven, Horus strikes with unerring solar judgment.',
    primary: '#f6d57a',
    secondary: '#fff4c8',
    glow: 'rgba(246, 213, 122, 0.82)',
    sigil: 'wings',
  },
  anubis: {
    hieroglyphs: '𓁢 𓊹 𓋹 𓏏 𓅓 𓂀',
    sealTitle: 'SCALES OF THE DUAT',
    lore: "Guardian of the necropolis and weigher of hearts against the feather of Ma'at. Neither pharaoh nor shadow escapes the silent verdict of Anubis.",
    primary: '#c084fc',
    secondary: '#f6d57a',
    glow: 'rgba(192, 132, 252, 0.78)',
    sigil: 'scales',
  },
  bastet: {
    hieroglyphs: '𓃠 𓏏 𓊹 𓇳 𓋹',
    sealTitle: 'FLAME OF BUBASTIS',
    lore: 'Swift sentinel of the hearth and daughter of the Sun. When darkness nears the temple gates, her playful grace turns to scorching desert fire.',
    primary: '#fb7185',
    secondary: '#fbbf24',
    glow: 'rgba(251, 113, 133, 0.72)',
    sigil: 'claws',
  },
  lotus: {
    hieroglyphs: '𓆸 𓈗 𓋹 𓊹',
    sealTitle: 'BLOOM OF THE NILE',
    lore: 'A high oracle of the sacred inundation who channels the blue lotus of renewal to mend shattered vanguard lines and calm raging storms.',
    primary: '#5eead4',
    secondary: '#f6d57a',
    glow: 'rgba(94, 234, 212, 0.68)',
    sigil: 'lotus',
  },
  medjay: {
    hieroglyphs: '𓉐 𓌂 𓇳 𓋹',
    sealTitle: 'WARDEN OF THE GATES',
    lore: 'Sworn protector of the royal tombs of Giza. Trained since youth to hold the sandstone colonnades against every incursion from the underworld.',
    primary: '#d9a459',
    secondary: '#f5e1b8',
    glow: 'rgba(217, 164, 89, 0.68)',
    sigil: 'shield',
  },
};

export function getNetjerRevealFx(id, rarity = 'legendary') {
  if (id && NETJER_REVEAL_FX[id]) return NETJER_REVEAL_FX[id];
  const isMythic = rarity === 'mythic';
  return {
    hieroglyphs: isMythic ? '𓇳 𓆣 𓁹 𓋹' : '𓊹 𓋹 𓂀',
    sealTitle: isMythic ? 'MYTHIC RELIC AWAKENED' : 'SACRED RELIC UNSEALED',
    lore: 'An ancient relic forged in the golden age of Kemet.',
    primary: isMythic ? '#ff7b47' : '#f6d57a',
    secondary: '#fff4c8',
    glow: isMythic ? 'rgba(255, 118, 72, 0.78)' : 'rgba(246, 213, 122, 0.72)',
    sigil: 'eclipse',
  };
}

// Procedural 60fps Canvas reveal renderer — returns stop() cleanup function
export function startNetjerRevealCanvas(canvas, deityId, rarity = 'legendary') {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const fx = getNetjerRevealFx(deityId, rarity);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let W = window.innerWidth;
  let H = window.innerHeight;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    W = Math.max(300, r.width || window.innerWidth);
    H = Math.max(200, r.height || window.innerHeight);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const particles = Array.from({ length: 64 }, () => ({
    a: Math.random() * Math.PI * 2,
    r: 30 + Math.random() * 240,
    spd: 28 + Math.random() * 95,
    size: 1.2 + Math.random() * 2.6,
    phase: Math.random() * Math.PI * 2,
  }));

  let raf = null;
  let alive = true;
  const start = performance.now();

  const draw = (now) => {
    if (!alive) return;
    const t = (now - start) / 1000;
    const cx = W / 2;
    const cy = H * 0.44;
    const intro = Math.min(1, t / 0.55);
    const ease = 1 - Math.pow(1 - intro, 3);

    ctx.clearRect(0, 0, W, H);

    // Atmospheric radial backdrop
    const bg = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(W, H) * 0.62);
    bg.addColorStop(0, fx.glow.replace(/0\.\d+\)/, '0.28)'));
    bg.addColorStop(0.45, 'rgba(14, 9, 6, 0.72)');
    bg.addColorStop(1, 'rgba(6, 4, 3, 0.96)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Floating sparks / embers
    particles.forEach((p) => {
      const dist = (p.r + t * p.spd) % (Math.min(W, H) * 0.52);
      const px = cx + Math.cos(p.a + t * 0.25) * dist;
      const py = cy + Math.sin(p.a + t * 0.25) * dist - t * 18;
      const alpha = Math.max(0, 1 - dist / (Math.min(W, H) * 0.52)) * 0.85;
      ctx.fillStyle = p.phase > 3 ? fx.secondary : fx.primary;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(0.65 + ease * 0.35, 0.65 + ease * 0.35);

    if (fx.sigil === 'eclipse') {
      ctx.save();
      ctx.rotate(t * 0.42);
      for (let i = 0; i < 16; i++) {
        ctx.rotate(Math.PI / 8);
        const rayLen = 115 + (i % 2 === 0 ? 48 : 16) + Math.sin(t * 5 + i) * 8;
        const grad = ctx.createLinearGradient(54, 0, rayLen, 0);
        grad.addColorStop(0, fx.secondary);
        grad.addColorStop(0.55, fx.primary);
        grad.addColorStop(1, 'rgba(255,120,60,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = i % 2 === 0 ? 3.2 : 1.5;
        ctx.beginPath();
        ctx.moveTo(56, 0);
        ctx.lineTo(rayLen, 0);
        ctx.stroke();
      }
      ctx.restore();
      ctx.shadowColor = fx.primary;
      ctx.shadowBlur = 32;
      ctx.strokeStyle = fx.secondary;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#090504';
      ctx.beginPath();
      ctx.arc(0, 0, 53, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.save();
      ctx.rotate(-t * 0.3);
      ctx.strokeStyle = 'rgba(246, 213, 122, 0.48)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, 96, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (fx.sigil === 'wings') {
      const spread = 0.35 + ease * 0.65;
      ctx.shadowColor = fx.primary;
      ctx.shadowBlur = 24;
      [-1, 1].forEach((dir) => {
        ctx.save();
        ctx.scale(dir * spread, 1);
        for (let f = 0; f < 5; f++) {
          const yOff = -28 + f * 15;
          const len = 175 - f * 22;
          ctx.strokeStyle = f === 0 ? fx.secondary : fx.primary;
          ctx.lineWidth = 3.2 - f * 0.4;
          ctx.beginPath();
          ctx.moveTo(34, yOff);
          ctx.quadraticCurveTo(len * 0.55, yOff - 28 + f * 4, len, yOff - 10 + f * 8);
          ctx.stroke();
        }
        ctx.restore();
      });
      ctx.strokeStyle = fx.secondary;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-46, 0);
      ctx.quadraticCurveTo(0, -34, 46, 0);
      ctx.quadraticCurveTo(0, 34, -46, 0);
      ctx.stroke();
      ctx.fillStyle = fx.primary;
      ctx.beginPath();
      ctx.arc(0, 0, 12 + Math.sin(t * 6) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (fx.sigil === 'scales') {
      const tilt = Math.sin(t * 2.2) * 0.14 * (1 - Math.min(0.8, t * 0.5));
      ctx.shadowColor = fx.primary;
      ctx.shadowBlur = 24;
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.48)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 108, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = fx.secondary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.lineTo(0, 68);
      ctx.stroke();
      ctx.save();
      ctx.translate(0, -46);
      ctx.rotate(tilt);
      ctx.strokeStyle = fx.secondary;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-88, 0);
      ctx.lineTo(88, 0);
      ctx.stroke();
      [-82, 82].forEach((px) => {
        ctx.strokeStyle = fx.primary;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px - 18, 48);
        ctx.moveTo(px, 0);
        ctx.lineTo(px + 18, 48);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px, 50, 22, 0, Math.PI);
        ctx.stroke();
      });
      ctx.restore();
      ctx.shadowBlur = 0;
    } else if (fx.sigil === 'claws') {
      ctx.shadowColor = fx.primary;
      ctx.shadowBlur = 24;
      [-26, 0, 26].forEach((off, idx) => {
        const prog = Math.min(1, Math.max(0, (t - idx * 0.08) * 2.4));
        ctx.strokeStyle = idx === 1 ? fx.secondary : fx.primary;
        ctx.lineWidth = 4.5 - Math.abs(idx - 1) * 1.2;
        ctx.beginPath();
        ctx.moveTo(-105 + off, -78 + off * 0.4);
        ctx.quadraticCurveTo(off, -10, -105 + off + 210 * prog, -78 + off * 0.4 + 156 * prog);
        ctx.stroke();
      });
      ctx.shadowBlur = 0;
    } else if (fx.sigil === 'lotus') {
      ctx.shadowColor = fx.primary;
      ctx.shadowBlur = 20;
      for (let i = 0; i < 3; i++) {
        const rp = (t * 0.7 + i * 0.33) % 1;
        ctx.strokeStyle = `rgba(94, 234, 212, ${(1 - rp) * 0.75})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 28 + rp * 115, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.save();
      ctx.rotate(t * 0.35);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = i % 2 === 0 ? fx.primary : fx.secondary;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(38, 0, 26, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      ctx.shadowBlur = 0;
    } else {
      ctx.shadowColor = fx.primary;
      ctx.shadowBlur = 20;
      ctx.rotate(t * 0.35);
      ctx.strokeStyle = fx.secondary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = fx.primary;
      ctx.lineWidth = 2;
      ctx.strokeRect(-44, -44, 88, 88);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-44, -44, 88, 88);
      ctx.shadowBlur = 0;
    }

    ctx.restore();
    raf = requestAnimationFrame(draw);
  };

  raf = requestAnimationFrame(draw);
  return () => {
    alive = false;
    if (raf) cancelAnimationFrame(raf);
  };
}
