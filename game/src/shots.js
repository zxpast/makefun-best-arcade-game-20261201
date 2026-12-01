// The staged scenes behind ?shot=title|play|intense|over. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot, so the frame is what a short game really looks like
// and the same seed always gives the same frame.
import { resetWorld, startWave, stepWorld, firePulse, hurtPlayer, spawnEnemy } from './world.js';

const STEP = 1 / 60;
const TITLE_SECONDS = 5;
const PLAY_SECONDS = 24;
const INTENSE_SECONDS = 14;

/** Steer the keeper: chase embers, keep clear of shadows, pulse in range. */
export function autopilot(world, bold) {
  const p = world.player;
  let mx = 0; let my = 0; let pulse = false;
  let near = null; let nearDist = Infinity;
  for (const e of world.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < nearDist) { nearDist = d; near = e; }
    if (d < p.pulseRadius + e.radius && world.light > 30 && p.pulseTimer <= 0) pulse = true;
  }
  if (near && nearDist < 70 && !bold) {
    mx = (p.x - near.x) / nearDist;
    my = (p.y - near.y) / nearDist;
  } else if (world.embers.length > 0) {
    let best = null; let bestDist = Infinity;
    for (const m of world.embers) {
      const d = Math.hypot(m.x - p.x, m.y - p.y);
      if (d < bestDist) { bestDist = d; best = m; }
    }
    if (best) { mx = (best.x - p.x) / bestDist; my = (best.y - p.y) / bestDist; }
  } else if (near) {
    mx = (near.x - p.x) / nearDist;
    my = (near.y - p.y) / nearDist;
  }
  const len = Math.hypot(mx, my) || 1;
  return { mx: mx / len, my: my / len, pulse, aimX: near ? near.x : p.x + 40, aimY: near ? near.y : p.y };
}

/**
 * Set the world to the named scene and return the screen to draw over it:
 * title (attract mode), play (mid-wave 3), intense (wave 6, the Herald
 * and a crowd), or over (a game over with a real final score).
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name !== 'play' && name !== 'intense' && name !== 'over') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) stepWorld(world, STEP, { mx: 0, my: 0 });
    return 'title';
  }
  world.phase = 'play';
  if (name === 'intense') {
    startWave(world, 6);
    world.spawnQueue = world.spawnQueue.filter((k) => k !== 'herald');
    spawnEnemy(world, 'herald');
    world.lives = 5;
    for (let i = 0; i < INTENSE_SECONDS / STEP; i += 1) {
      stepWorld(world, STEP, autopilot(world, true));
      if (world.phase !== 'play') break;
      if (world.lives < 5) { world.lives = 5; world.player.invuln = 1; }
    }
    if (world.phase !== 'play') { world.phase = 'play'; world.lives = 5; }
    while (world.enemies.length < 8 && world.spawnQueue.length > 0) spawnEnemy(world, world.spawnQueue.shift());
    world.combo = 6; world.comboTimer = 2.0;
    return 'play';
  }
  startWave(world, 2);
  let steps = 0;
  const limit = PLAY_SECONDS / STEP;
  while (steps < limit && world.phase === 'play') {
    stepWorld(world, STEP, autopilot(world, false));
    steps += 1;
    if (world.phase === 'upgrade') {
      world.phase = 'play';
      startWave(world, world.wave + 1);
    }
  }
  if (name === 'over') {
    world.lives = 1;
    world.player.invuln = 0;
    hurtPlayer(world, 'A wisp touched your light.');
    if (world.phase !== 'over') {
      world.phase = 'over';
      world.causeOfDeath = 'A wisp touched your light.';
    }
    return 'over';
  }
  while (world.enemies.length < 6 && world.spawnQueue.length > 0) spawnEnemy(world, world.spawnQueue.shift());
  return world.phase === 'over' ? 'over' : 'play';
}
