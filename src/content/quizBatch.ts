export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const next = items.slice();
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const swap = next[i];
    next[i] = next[j]!;
    next[j] = swap!;
  }
  return next;
}

/** Opening questions stay in the first levels. Everything else is shuffled after them. */
export function openingDeck<T extends { lead?: boolean }>(pool: readonly T[], random: () => number = Math.random): T[] {
  return [...shuffle(pool.filter((item) => item.lead), random), ...shuffle(pool.filter((item) => !item.lead), random)];
}

/** Next screen from the remaining deck. When the deck runs out, the pool is shuffled in again. */
export function drawBatch<T>(deck: readonly T[], all: readonly T[], size: number, random: () => number = Math.random): { batch: T[]; deck: T[] } {
  const need = Math.min(size, all.length);
  if (need === 0) return { batch: [], deck: [] };
  let rest = deck.slice();
  if (rest.length < need) {
    const have = new Set(rest);
    rest = rest.concat(shuffle(all, random).filter((item) => !have.has(item)));
  }
  return { batch: rest.slice(0, need), deck: rest.slice(need) };
}
