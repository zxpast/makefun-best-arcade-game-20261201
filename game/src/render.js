// The canvas painter: the dark arena, the lantern's pool of light, the
// shadows with their eyes, the keeper, the pulse ring and the embers.
// Everything is drawn from code — no images, no fonts from the network.
import { FIELD_WIDTH, FIELD_HEIGHT } from './config.js';
import { shadowKind } from './shadows.js';

export function makeRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const renderer = {
    /** Draw one frame of the world, with shake and the light pool. */
    draw(world, effects) {
      ctx.save();
      if (world.shake > 0) {
        const s = world.shake;
        ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
      }
      ctx.fillStyle = '#0a0d1c';
      ctx.fillRect(-12, -12, FIELD_WIDTH + 24, FIELD_HEIGHT + 24);
      drawStones(ctx, world.time);
      drawLightPool(ctx, world);
      for (const m of world.embers) drawEmber(ctx, m, world.time);
      for (const b of world.bolts) drawBolt(ctx, b);
      for (const e of world.enemies) drawShadow(ctx, e, world.time);
      drawKeeper(ctx, world);
      if (world.pulseRing) drawPulseRing(ctx, world.pulseRing);
      effects.draw(ctx);
      ctx.restore();
      if (world.flash > 0) {
        ctx.fillStyle = 'rgba(255, 40, 40, ' + (world.flash * 0.35).toFixed(3) + ')';
        ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
      }
      drawVignette(ctx, world);
    },
  };
  return renderer;
}

/** Faint floor stones, so motion across the dark reads at a glance. */
export function drawStones(ctx, time) {
  ctx.fillStyle = '#141a30';
  for (let gx = 0; gx < 12; gx += 1) {
    for (let gy = 0; gy < 8; gy += 1) {
      const x = 40 + gx * 80 + (gy % 2) * 40;
      const y = 40 + gy * 70;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  void time;
}

/** The warm pool of light around the keeper, fading into the dark. */
export function drawLightPool(ctx, world) {
  const p = world.player;
  const radius = 150 + p.pulseRadius * 0.55;
  const g = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, radius);
  g.addColorStop(0, 'rgba(255, 190, 80, 0.20)');
  g.addColorStop(0.55, 'rgba(255, 160, 60, 0.08)');
  g.addColorStop(1, 'rgba(255, 160, 60, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
}

/** One ember pickup: a small orange diamond that bobs and glints. */
export function drawEmber(ctx, m, time) {
  const bob = Math.sin(time * 5 + m.x) * 2;
  ctx.save();
  ctx.translate(m.x, m.y + bob);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(-5, -5, 10, 10);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(-2.5, -2.5, 5, 5);
  ctx.restore();
}

/** A gloom bolt: a purple orb with a dark heart. */
export function drawBolt(ctx, b) {
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.radius + 3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(143, 63, 212, 0.35)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
  ctx.fillStyle = '#c86bff';
  ctx.fill();
}

/** One shadow, drawn by kind: blob body, rim, and two glowing eyes. */
export function drawShadow(ctx, e, time) {
  const def = shadowKind(e.kind);
  const wob = Math.sin(time * 4 + e.wobble) * 1.5;
  ctx.save();
  ctx.translate(e.x, e.y + wob);
  ctx.beginPath();
  ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
  ctx.fillStyle = def.color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(180, 140, 255, 0.55)';
  ctx.stroke();
  if (e.kind === 'herald') {
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? e.radius + 12 : e.radius + 2;
      const x = Math.cos(a) * r; const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = '#ff5c5c';
    ctx.stroke();
  }
  if (e.kind === 'shade') {
    ctx.beginPath();
    ctx.arc(0, 0, e.radius - 5, 0, Math.PI * 2);
    ctx.strokeStyle = '#8fa8d8';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  const er = Math.max(2, e.radius * 0.16);
  const ey = -e.radius * 0.2;
  const ex = e.radius * 0.36;
  ctx.fillStyle = def.eye;
  ctx.beginPath(); ctx.arc(-ex, ey, er, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
  if (e.maxHp > 1) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(-e.radius, -e.radius - 10, e.radius * 2, 4);
    ctx.fillStyle = '#ff5c5c';
    ctx.fillRect(-e.radius, -e.radius - 10, e.radius * 2 * (e.hp / e.maxHp), 4);
  }
  ctx.restore();
}

/** The keeper: a hooded figure holding a lantern that swings as they move. */
export function drawKeeper(ctx, world) {
  const p = world.player;
  const blink = p.invuln > 0 && Math.floor(world.time * 12) % 2 === 0;
  if (blink) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.beginPath();
  ctx.arc(0, 0, p.radius + 16, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 190, 80, 0.14)';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -p.radius - 4);
  ctx.lineTo(-p.radius, p.radius);
  ctx.lineTo(p.radius, p.radius);
  ctx.closePath();
  ctx.fillStyle = '#3a5a8f';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -4, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#f5e9c8';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -4, 8, Math.PI, 0);
  ctx.fillStyle = '#2c4a7a';
  ctx.fill();
  const lx = p.faceX * (p.radius + 8);
  const ly = p.faceY * (p.radius + 8);
  ctx.beginPath();
  ctx.arc(lx, ly, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#ffb347';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(lx, ly, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = '#fff3c4';
  ctx.fill();
  ctx.restore();
}

/** The expanding ring of a lantern pulse. */
export function drawPulseRing(ctx, ring) {
  const alpha = Math.max(0, ring.life / 0.28);
  ctx.beginPath();
  ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 220, 120, ' + alpha.toFixed(3) + ')';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ring.x, ring.y, ring.radius * 0.85, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 240, 180, ' + (alpha * 0.6).toFixed(3) + ')';
  ctx.lineWidth = 2;
  ctx.stroke();
}

/** Darkness closing in at the edges, so the eye stays on the keeper. */
export function drawVignette(ctx, world) {
  const p = world.player;
  const g = ctx.createRadialGradient(p.x, p.y, 240, p.x, p.y, 620);
  g.addColorStop(0, 'rgba(5, 6, 13, 0)');
  g.addColorStop(1, 'rgba(5, 6, 13, 0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
}
