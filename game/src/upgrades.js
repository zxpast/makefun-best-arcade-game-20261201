// The seven blessings offered when a wave is cleared. Each one is a real
// build choice: wider light, harder light, faster feet, deeper reserve,
// stronger pull, a spare lantern, or quicker hands. Pick one, keep it.
export const SEVEN_UPGRADES = [
  {
    id: 'wide', name: 'Wider Flame', text: 'Pulse radius +25%. Your light reaches further into the dark.',
    apply: (p) => { p.pulseRadius *= 1.25; },
  },
  {
    id: 'heavy', name: 'Heavy Light', text: 'Pulse damage +1. Shades fall in two pulses, wisps in one.',
    apply: (p) => { p.pulseDamage += 1; },
  },
  {
    id: 'swift', name: 'Swift Boots', text: 'Move speed +15%. Outrun the swarm, kite the shades.',
    apply: (p) => { p.speed *= 1.15; },
  },
  {
    id: 'deep', name: 'Deep Reserve', text: 'Max light +30 and refill the lantern to full right now.',
    apply: (p) => { p.maxLight += 30; p.light = p.maxLight; },
  },
  {
    id: 'magnet', name: 'Magnet Charm', text: 'Ember pull radius +80. The flame drinks from further away.',
    apply: (p) => { p.magnetRadius += 80; },
  },
  {
    id: 'spare', name: 'Spare Lantern', text: '+1 lantern, up to 5. A second chance, carried on your belt.',
    apply: (p, world) => { if (world.lives < 5) world.lives += 1; },
  },
  {
    id: 'quick', name: 'Quick Hands', text: 'Pulse cooldown -25%. Pulse again before the dark closes in.',
    apply: (p) => { p.pulseCooldown *= 0.75; },
  },
];

/** Draw three distinct blessings for the wave-clear screen. */
export function drawThreeUpgrades(rng) {
  const pool = SEVEN_UPGRADES.slice();
  const picked = [];
  while (picked.length < 3 && pool.length > 0) {
    const at = Math.floor(rng() * pool.length);
    picked.push(pool.splice(at, 1)[0]);
  }
  return picked;
}
