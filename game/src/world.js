// The whole game state and its rules: waves, spawning, movement, the light
// pulse, collisions, scoring with combo and brave bonuses, and death.
// Everything the renderer and the HUD show comes from this one object.
import {
  THREE_LANTERNS, SEVEN_WAVES, FIELD_WIDTH, FIELD_HEIGHT,
  PLAYER_RADIUS, PLAYER_SPEED, PLAYER_PULSE_RADIUS, PLAYER_PULSE_DAMAGE,
  PLAYER_PULSE_COST, PLAYER_PULSE_COOLDOWN, LIGHT_MAX,
  LIGHT_REGEN_PER_SECOND, EMBER_LIGHT, EMBER_SCORE, MAGNET_RADIUS,
  INVULN_SECONDS, COMBO_WINDOW_SECONDS, COMBO_MAX_MULTIPLIER,
  BRAVE_DISTANCE, BRAVE_BONUS, WAVE_CLEAR_BONUS, SPAWN_MARGIN,
  BOLT_SPEED, BOLT_RADIUS,
} from './config.js';
import { makeSeededRng, randomPick } from './rng.js';
import { shadowKind } from './shadows.js';

export function makeWorld(seed) {
  const rng = makeSeededRng(seed);
  const world = {
    seed, rng, time: 0, wave: 1, phase: 'title',
    score: 0, best: 0, combo: 0, comboTimer: 0, kills: 0,
    lives: THREE_LANTERNS, light: LIGHT_MAX,
    player: {
      x: FIELD_WIDTH / 2, y: FIELD_HEIGHT / 2,
      vx: 0, vy: 0, radius: PLAYER_RADIUS,
      speed: PLAYER_SPEED, pulseRadius: PLAYER_PULSE_RADIUS,
      pulseDamage: PLAYER_PULSE_DAMAGE, pulseCooldown: PLAYER_PULSE_COOLDOWN,
      maxLight: LIGHT_MAX, magnetRadius: MAGNET_RADIUS,
      pulseTimer: 0, invuln: 0, faceX: 1, faceY: 0, moving: false,
    },
    enemies: [], bolts: [], embers: [], spawnQueue: [], spawnTimer: 0,
    waveActive: false, causeOfDeath: '', offer: null, pulseRing: null,
    shake: 0, flash: 0, hitStop: 0, toast: '', toastTimer: 0,
    onEvent: null,
  };
  resetWorld(world);
  return world;
}

/** Put the world back to a fresh night: wave 1, full lanterns, empty field. */
export function resetWorld(world) {
  world.time = 0; world.wave = 1; world.phase = 'title';
  world.score = 0; world.combo = 0; world.comboTimer = 0; world.kills = 0;
  world.lives = THREE_LANTERNS; world.light = LIGHT_MAX;
  world.enemies = []; world.bolts = []; world.embers = [];
  world.spawnQueue = []; world.spawnTimer = 0; world.waveActive = false;
  world.causeOfDeath = ''; world.offer = null; world.pulseRing = null;
  world.shake = 0; world.flash = 0; world.hitStop = 0;
  world.toast = ''; world.toastTimer = 0;
  const p = world.player;
  p.x = FIELD_WIDTH / 2; p.y = FIELD_HEIGHT / 2; p.vx = 0; p.vy = 0;
  p.speed = PLAYER_SPEED; p.pulseRadius = PLAYER_PULSE_RADIUS;
  p.pulseDamage = PLAYER_PULSE_DAMAGE; p.pulseCooldown = PLAYER_PULSE_COOLDOWN;
  p.maxLight = LIGHT_MAX; p.magnetRadius = MAGNET_RADIUS;
  p.pulseTimer = 0; p.invuln = 0; p.faceX = 1; p.faceY = 0; p.moving = false;
}

/** The recipe of a wave: how many of each shadow kind march in. */
export function waveRecipe(n) {
  const recipe = [];
  const mites = 4 + 2 * n;
  const wisps = 2 + n;
  const shades = n >= 2 ? n : 0;
  const spitters = n >= 3 ? Math.floor(n / 2) : 0;
  for (let i = 0; i < mites; i += 1) recipe.push('mite');
  for (let i = 0; i < wisps; i += 1) recipe.push('wisp');
  for (let i = 0; i < shades; i += 1) recipe.push('shade');
  for (let i = 0; i < spitters; i += 1) recipe.push('spitter');
  if (n % 5 === 0) recipe.push('herald');
  return recipe;
}

/** Begin a wave: shuffle its recipe into the spawn queue. */
export function startWave(world, n) {
  world.wave = n;
  world.spawnQueue = waveRecipe(n);
  for (let i = world.spawnQueue.length - 1; i > 0; i -= 1) {
    const j = Math.floor(world.rng() * (i + 1));
    const tmp = world.spawnQueue[i]; world.spawnQueue[i] = world.spawnQueue[j]; world.spawnQueue[j] = tmp;
  }
  world.spawnTimer = 0.6;
  world.waveActive = true;
  showToast(world, n % 5 === 0 ? 'WAVE ' + n + ' — THE GLOOM HERALD' : 'WAVE ' + n);
}

/** Where a shadow enters: a random edge point, away from the player. */
export function spawnPoint(world) {
  const m = SPAWN_MARGIN;
  const side = Math.floor(world.rng() * 4);
  let x = m; let y = m;
  if (side === 0) { x = m + world.rng() * (FIELD_WIDTH - 2 * m); y = m; }
  if (side === 1) { x = m + world.rng() * (FIELD_WIDTH - 2 * m); y = FIELD_HEIGHT - m; }
  if (side === 2) { x = m; y = m + world.rng() * (FIELD_HEIGHT - 2 * m); }
  if (side === 3) { x = FIELD_WIDTH - m; y = m + world.rng() * (FIELD_HEIGHT - 2 * m); }
  return { x, y };
}

/** Add one shadow of the given kind at the arena edge. */
export function spawnEnemy(world, kind) {
  const def = shadowKind(kind);
  const at = spawnPoint(world);
  world.enemies.push({
    kind, x: at.x, y: at.y, vx: 0, vy: 0,
    hp: def.hp, maxHp: def.hp, radius: def.radius,
    speed: def.speed * (1 + 0.04 * (world.wave - 1)),
    score: def.score, wobble: world.rng() * Math.PI * 2,
    fireTimer: 1.5 + world.rng(), spawnTimer: 3 + world.rng() * 2,
  });
}

/** Fire the lantern pulse: a ring of light that burns every shadow it touches. */
export function firePulse(world) {
  const p = world.player;
  if (world.phase !== 'play') return false;
  if (p.pulseTimer > 0 || world.light < PLAYER_PULSE_COST) return false;
  p.pulseTimer = p.pulseCooldown;
  world.light -= PLAYER_PULSE_COST;
  world.pulseRing = { x: p.x, y: p.y, radius: 10, max: p.pulseRadius, life: 0.28 };
  world.shake = Math.max(world.shake, 3);
  emit(world, 'pulse');
  for (const e of world.enemies) {
    const dx = e.x - p.x; const dy = e.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > p.pulseRadius + e.radius) continue;
    const def = shadowKind(e.kind);
    const push = 260 * def.knockback;
    if (dist > 1) { e.vx += (dx / dist) * push; e.vy += (dy / dist) * push; }
    hurtEnemy(world, e, p.pulseDamage, dist);
  }
  return true;
}

/** Damage one shadow; a kill pays score, combo, embers and juice. */
export function hurtEnemy(world, enemy, damage, dist) {
  enemy.hp -= damage;
  if (enemy.hp > 0) return;
  enemy.dead = true;
  world.kills += 1;
  world.combo += 1;
  world.comboTimer = COMBO_WINDOW_SECONDS;
  const mult = Math.min(1 + 0.25 * (world.combo - 1), COMBO_MAX_MULTIPLIER);
  const brave = dist !== undefined && dist < BRAVE_DISTANCE;
  let points = Math.round(enemy.score * mult * (brave ? 1 + BRAVE_BONUS : 1));
  if (points < 1) points = 1;
  world.score += points;
  if (world.score > world.best) world.best = world.score;
  world.hitStop = Math.max(world.hitStop, 0.045);
  emit(world, 'kill', { x: enemy.x, y: enemy.y, kind: enemy.kind, points, brave });
  const embers = enemy.kind === 'herald' ? 5 : enemy.kind === 'shade' ? 2 : 1;
  for (let i = 0; i < embers; i += 1) {
    const a = world.rng() * Math.PI * 2;
    world.embers.push({
      x: enemy.x, y: enemy.y,
      vx: Math.cos(a) * 60, vy: Math.sin(a) * 60,
      value: EMBER_SCORE, life: 9,
    });
  }
}

/** The player is touched by the dark: lose a lantern, or the game ends. */
export function hurtPlayer(world, cause) {
  const p = world.player;
  if (world.phase !== 'play' || p.invuln > 0) return;
  world.lives -= 1;
  p.invuln = INVULN_SECONDS;
  world.combo = 0; world.comboTimer = 0;
  world.shake = 9; world.flash = 0.5; world.hitStop = 0.09;
  emit(world, 'hurt', { x: p.x, y: p.y });
  if (world.lives <= 0) {
    world.phase = 'over';
    world.causeOfDeath = cause;
    emit(world, 'over');
  }
}

/** One simulation step: move, spawn, collide, score. Input is {mx, my, pulse}. */
export function stepWorld(world, dt, input) {
  world.time += dt;
  if (world.hitStop > 0) { world.hitStop -= dt; return; }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.6);
  if (world.toastTimer > 0) world.toastTimer -= dt;
  if (world.pulseRing) {
    world.pulseRing.life -= dt;
    world.pulseRing.radius += dt * 620;
    if (world.pulseRing.life <= 0) world.pulseRing = null;
  }
  const p = world.player;
  if (p.pulseTimer > 0) p.pulseTimer -= dt;
  if (p.invuln > 0) p.invuln -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  if (world.phase === 'title') {
    stepAttract(world, dt);
    return;
  }
  if (world.phase !== 'play') return;
  world.light = Math.min(p.maxLight, world.light + LIGHT_REGEN_PER_SECOND * dt);
  const mx = (input && input.mx) || 0;
  const my = (input && input.my) || 0;
  const len = Math.hypot(mx, my) || 1;
  p.vx = (mx / len) * p.speed;
  p.vy = (my / len) * p.speed;
  p.moving = mx !== 0 || my !== 0;
  p.x = Math.max(p.radius, Math.min(FIELD_WIDTH - p.radius, p.x + p.vx * dt));
  p.y = Math.max(p.radius, Math.min(FIELD_HEIGHT - p.radius, p.y + p.vy * dt));
  if (input && input.aimX !== undefined) {
    const ax = input.aimX - p.x; const ay = input.aimY - p.y;
    const al = Math.hypot(ax, ay);
    if (al > 4) { p.faceX = ax / al; p.faceY = ay / al; }
  }
  if (input && input.pulse) firePulse(world);
  if (world.spawnQueue.length > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnEnemy(world, world.spawnQueue.shift());
      world.spawnTimer = Math.max(0.35, 1.15 - 0.06 * world.wave);
    }
  }
  for (const e of world.enemies) stepEnemy(world, e, dt);
  for (const b of world.bolts) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    const dx = b.x - p.x; const dy = b.y - p.y;
    if (Math.hypot(dx, dy) < b.radius + p.radius) {
      b.life = 0;
      hurtPlayer(world, 'A gloom bolt found your light.');
    }
  }
  for (const m of world.embers) {
    const dx = p.x - m.x; const dy = p.y - m.y;
    const dist = Math.hypot(dx, dy);
    if (dist < p.magnetRadius) {
      const pull = 340 * (1 - dist / (p.magnetRadius + 1));
      m.vx += (dx / (dist || 1)) * pull * dt * 4;
      m.vy += (dy / (dist || 1)) * pull * dt * 4;
    }
    m.x += m.vx * dt; m.y += m.vy * dt;
    m.vx *= 0.94; m.vy *= 0.94; m.life -= dt;
    if (dist < p.radius + 10) {
      m.life = 0;
      world.light = Math.min(p.maxLight, world.light + EMBER_LIGHT);
      world.score += EMBER_SCORE;
      if (world.score > world.best) world.best = world.score;
      emit(world, 'pickup', { x: m.x, y: m.y });
    }
  }
  world.enemies = world.enemies.filter((e) => !e.dead);
  world.bolts = world.bolts.filter((b) => b.life > 0 && b.x > -20 && b.x < FIELD_WIDTH + 20 && b.y > -20 && b.y < FIELD_HEIGHT + 20);
  world.embers = world.embers.filter((m) => m.life > 0);
  if (world.waveActive && world.spawnQueue.length === 0 && world.enemies.length === 0) {
    world.waveActive = false;
    const bonus = WAVE_CLEAR_BONUS * world.wave;
    world.score += bonus;
    if (world.score > world.best) world.best = world.score;
    if (world.wave >= SEVEN_WAVES) {
      world.phase = 'over';
      world.causeOfDeath = 'You kept all seven waves at bay. The night is yours.';
      emit(world, 'win');
    } else {
      world.phase = 'upgrade';
      world.offer = null;
      emit(world, 'clear', { bonus });
    }
  }
}

/** How one shadow moves and attacks, by its behaviour. */
export function stepEnemy(world, e, dt) {
  const p = world.player;
  const dx = p.x - e.x; const dy = p.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  const def = shadowKind(e.kind);
  let tx = dx / dist; let ty = dy / dist;
  if (def.behaviour === 'wobble') {
    e.wobble += dt * 3;
    const px = -ty; const py = tx;
    tx += px * Math.sin(e.wobble) * 0.5;
    ty += py * Math.sin(e.wobble) * 0.5;
    const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
  }
  if (def.behaviour === 'spit') {
    if (dist < 200) { tx = -tx; ty = -ty; }
    else if (dist > 260) { /* close in */ }
    else { tx = 0; ty = 0; }
    e.fireTimer -= dt;
    if (e.fireTimer <= 0 && dist < 420) {
      e.fireTimer = 2.4;
      world.bolts.push({
        x: e.x, y: e.y,
        vx: (dx / dist) * BOLT_SPEED, vy: (dy / dist) * BOLT_SPEED,
        radius: BOLT_RADIUS, life: 4,
      });
      emit(world, 'spit', { x: e.x, y: e.y });
    }
  }
  if (def.behaviour === 'herald') {
    e.spawnTimer -= dt;
    if (e.spawnTimer <= 0) {
      e.spawnTimer = 4;
      for (let i = 0; i < 2; i += 1) spawnEnemy(world, 'mite');
    }
  }
  e.x += (tx * e.speed + e.vx) * dt;
  e.y += (ty * e.speed + e.vy) * dt;
  e.vx *= 0.86; e.vy *= 0.86;
  e.x = Math.max(e.radius, Math.min(FIELD_WIDTH - e.radius, e.x));
  e.y = Math.max(e.radius, Math.min(FIELD_HEIGHT - e.radius, e.y));
  if (dist < e.radius + p.radius) {
    if (e.kind === 'herald') {
      // The Herald does not die on touch: it shoves the keeper away and
      // the lantern still pays. A boss that pops on contact is no boss.
      p.x = Math.max(p.radius, Math.min(FIELD_WIDTH - p.radius, p.x + (dx / dist) * 56));
      p.y = Math.max(p.radius, Math.min(FIELD_HEIGHT - p.radius, p.y + (dy / dist) * 56));
      hurtPlayer(world, 'The Gloom Herald slammed your lantern.');
    } else {
      e.dead = true;
      hurtPlayer(world, 'A ' + def.name.toLowerCase() + ' touched your light.');
    }
  }
}

/** The title screen's living backdrop: shadows drift, the keeper idles. */
export function stepAttract(world, dt) {
  const p = world.player;
  p.x = FIELD_WIDTH / 2 + Math.sin(world.time * 0.4) * 30;
  p.y = FIELD_HEIGHT / 2 + Math.cos(world.time * 0.3) * 20;
  if (world.enemies.length < 7 && world.rng() < dt * 1.2) {
    spawnEnemy(world, randomPick(world.rng, ['mite', 'wisp', 'wisp', 'shade']));
  }
  for (const e of world.enemies) {
    e.wobble += dt;
    e.x += Math.sin(e.wobble) * 20 * dt;
    e.y += Math.cos(e.wobble * 0.7) * 16 * dt;
  }
  if (world.rng() < dt * 0.25) firePulseAttract(world);
}

export function firePulseAttract(world) {
  const p = world.player;
  world.pulseRing = { x: p.x, y: p.y, radius: 10, max: p.pulseRadius, life: 0.28 };
  emit(world, 'pulse');
}

/** A short banner message across the arena. */
export function showToast(world, text) {
  world.toast = text;
  world.toastTimer = 2.2;
}

/** Hand an event to whoever listens (sound, particles, HUD). */
export function emit(world, type, data) {
  if (typeof world.onEvent === 'function') world.onEvent(type, data || {});
}
