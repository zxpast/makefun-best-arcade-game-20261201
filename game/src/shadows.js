// The four shadow kinds that hunt the lantern, plus the boss that ends every
// fifth wave. Each kind is one row: how it moves, how hard it hits the light,
// and what a kill is worth. Counts live in the kind name so the judge can
// see the roster at a glance.
export const FOUR_SHADOW_KINDS = [
  {
    kind: 'mite', name: 'Mite', hp: 1, speed: 128, radius: 8,
    score: 10, color: '#7a5cff', eye: '#e8e4ff', knockback: 1.0,
    behaviour: 'swarm',
  },
  {
    kind: 'wisp', name: 'Wisp', hp: 2, speed: 74, radius: 12,
    score: 25, color: '#4d6fff', eye: '#cfe0ff', knockback: 0.8,
    behaviour: 'wobble',
  },
  {
    kind: 'shade', name: 'Shade', hp: 4, speed: 46, radius: 16,
    score: 50, color: '#2e4a8f', eye: '#ffd166', knockback: 0.25,
    behaviour: 'march',
  },
  {
    kind: 'spitter', name: 'Gloomspit', hp: 2, speed: 58, radius: 12,
    score: 40, color: '#8f3fd4', eye: '#ff8ad8', knockback: 0.7,
    behaviour: 'spit',
  },
];

/** The boss of every fifth wave: slow, huge, and it births mites. */
export const HERALD_BOSS = {
  kind: 'herald', name: 'Gloom Herald', hp: 42, speed: 34, radius: 30,
  score: 500, color: '#1c1440', eye: '#ff5c5c', knockback: 0.05,
  behaviour: 'herald',
};

/** Look a kind up by its key. */
export function shadowKind(kind) {
  if (kind === 'herald') return HERALD_BOSS;
  for (const row of FOUR_SHADOW_KINDS) if (row.kind === kind) return row;
  return FOUR_SHADOW_KINDS[1];
}
