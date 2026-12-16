/** Deterministic PRNG (mulberry32) — same seed always produces the same sequence. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashStringToSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 31);
}

/** Pick one item from `pool`, preferring ids not in `excludeIds` when the pool is large enough to allow it. */
export function pickOne<T extends { id: string }>(
  rng: () => number,
  pool: readonly T[],
  excludeIds: readonly string[] = []
): T {
  const candidates = pool.filter((p) => !excludeIds.includes(p.id));
  const source = candidates.length > 0 ? candidates : pool;
  const idx = Math.floor(rng() * source.length);
  return source[Math.min(idx, source.length - 1)];
}

export function shuffle<T>(rng: () => number, items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Reorders `items` deterministically from `sessionId` (+ an optional `salt`
 * to get a different order per list from the same session) — every player
 * sees the same items in a different order, so test mode can't be solved by
 * copying a neighbour's screen, while the underlying content stays identical.
 */
export function shuffleForPlayer<T>(items: readonly T[], sessionId: string, salt = ""): T[] {
  return shuffle(mulberry32(hashStringToSeed(sessionId + "::" + salt)), items);
}

/** Pick `count` distinct items from `pool`, preferring ids not in `excludeIds`. */
export function pickDistinct<T extends { id: string }>(
  rng: () => number,
  pool: readonly T[],
  count: number,
  excludeIds: readonly string[] = []
): T[] {
  const preferred = shuffle(rng, pool.filter((p) => !excludeIds.includes(p.id)));
  const rest = shuffle(rng, pool.filter((p) => excludeIds.includes(p.id)));
  return [...preferred, ...rest].slice(0, count);
}
