// Juice: ember particles, floating score text, and the shake that makes a
// kill feel like a kill. Pooled and capped, so the frame rate never pays.
export function makeEffects() {
  const effects = {
    particles: [], texts: [], cap: 240,
    burst(x, y, color, count, speed) {
      for (let i = 0; i < count; i += 1) {
        if (effects.particles.length >= effects.cap) return;
        const a = Math.random() * Math.PI * 2;
        const v = speed * (0.4 + Math.random() * 0.8);
        effects.particles.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          life: 0.5 + Math.random() * 0.4, max: 0.9, size: 2 + Math.random() * 3,
          color,
        });
      }
    },
    ring(x, y, color) {
      effects.burst(x, y, color, 14, 130);
    },
    floatText(x, y, text, color) {
      effects.texts.push({ x, y, text, color: color || '#ffe9a8', life: 0.8 });
      if (effects.texts.length > 14) effects.texts.shift();
    },
    clear() {
      effects.particles = [];
      effects.texts = [];
    },
    step(dt) {
      for (const p of effects.particles) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= 0.92; p.vy *= 0.92; p.life -= dt;
      }
      effects.particles = effects.particles.filter((p) => p.life > 0);
      for (const t of effects.texts) { t.y -= 34 * dt; t.life -= dt; }
      effects.texts = effects.texts.filter((t) => t.life > 0);
    },
    draw(ctx) {
      for (const p of effects.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
      for (const t of effects.texts) {
        ctx.globalAlpha = Math.max(0, t.life);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.globalAlpha = 1;
    },
  };
  return effects;
}
