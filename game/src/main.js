// Lanternkeep: 7 waves, 4 shadows, 1 light. The entry point wires the world,
// the renderer, the HUD, the input and the sound together, and runs the
// frame loop — or stages one screenshot scene when ?shot= is given.
import { makeWorld, resetWorld, startWave, stepWorld } from './world.js';
import { makeRenderer } from './render.js';
import { makeHud } from './hud.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { makeEffects } from './effects.js';
import { drawThreeUpgrades } from './upgrades.js';
import { stageShot } from './shots.js';
import { shadowKind } from './shadows.js';

const GAME = 'Lanternkeep: 7 waves, 4 shadows, 1 light';
const STEP = 1 / 60;

const canvas = document.getElementById('game');
const world = makeWorld(20261201);
const renderer = makeRenderer(canvas);
const hud = makeHud(document.getElementById('wrap'));
const input = makeInput(canvas);
const audio = makeAudio();
const effects = makeEffects();

world.onEvent = (type, data) => {
  if (type === 'pulse') { audio.pulse(); effects.ring(data.x || world.player.x, data.y || world.player.y, '#ffe066'); }
  if (type === 'kill') {
    audio.kill();
    effects.burst(data.x, data.y, shadowKind(data.kind).color, 16, 150);
    effects.floatText(data.x, data.y - 14, '+' + data.points + (data.brave ? ' BRAVE' : ''), data.brave ? '#ff9d5c' : '#ffe9a8');
  }
  if (type === 'hurt') { audio.hurt(); effects.burst(data.x, data.y, '#ff5c5c', 22, 190); }
  if (type === 'pickup') { audio.pickup(); effects.burst(data.x, data.y, '#ffb347', 6, 90); }
  if (type === 'spit') { audio.spit(); }
  if (type === 'clear') {
    audio.clear();
    effects.floatText(world.player.x, world.player.y - 30, 'WAVE BONUS +' + data.bonus, '#9fd8ff');
  }
  if (type === 'over') { audio.over(); }
  if (type === 'win') { audio.win(); }
};

function startGame() {
  audio.ensure();
  audio.click();
  resetWorld(world);
  world.phase = 'play';
  hud.hideOverlays();
  startWave(world, 1);
}

function pickUpgrade(index) {
  if (world.phase !== 'upgrade' || !world.offer) return;
  const up = world.offer[index];
  if (!up) return;
  audio.click();
  up.apply(world.player, world);
  world.offer = null;
  world.phase = 'play';
  hud.hideOverlays();
  startWave(world, world.wave + 1);
}

input.onKey = (key) => {
  if (key === 'enter') {
    if (world.phase === 'title' || world.phase === 'over') startGame();
  }
  if (key === 'r' && world.phase === 'over') startGame();
  if (world.phase === 'upgrade' && (key === '1' || key === '2' || key === '3')) {
    pickUpgrade(Number(key) - 1);
  }
};
input.onClick = () => {
  if (world.phase === 'title' || world.phase === 'over') startGame();
};

let lastPhase = world.phase;
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  stepWorld(world, dt, input);
  input.pulse = false;
  effects.step(dt);
  renderer.draw(world, effects);
  hud.update(world);
  if (world.phase !== lastPhase) {
    if (world.phase === 'upgrade') {
      world.offer = drawThreeUpgrades(world.rng);
      hud.showUpgrade(world, world.offer, pickUpgrade);
    }
    if (world.phase === 'over') hud.showOver(world);
    if (world.phase === 'title') hud.showTitle();
    lastPhase = world.phase;
  }
  requestAnimationFrame(frame);
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  document.title = GAME + ' — shot ' + shot;
  const screen = stageShot(shot, world);
  if (screen === 'over') effects.clear();
  if (screen === 'title') hud.showTitle();
  else if (screen === 'over') hud.showOver(world);
  else hud.hideOverlays();
  hud.update(world);
  renderer.draw(world, effects);
  window.__shotReady = true;
} else {
  document.title = GAME;
  hud.showTitle();
  requestAnimationFrame(frame);
}
