export const XP_STORAGE_KEY = "trainer:multiplication:xp";

/**
 * Cumulative XP to unlock each planet.
 * A strong 1-minute run can yield ~1000–1500 XP, so thresholds stay multi-session.
 */
export const PROGRESS_RANKS = [
  { id: "moon", name: "Луна", title: "Луна", minXp: 0, planet: "moon" },
  { id: "mars", name: "Марс", title: "Марс", minXp: 6_000, planet: "mars" },
  { id: "jupiter", name: "Юпитер", title: "Юпитер", minXp: 20_000, planet: "jupiter" },
  { id: "saturn", name: "Сатурн", title: "Сатурн", minXp: 55_000, planet: "saturn" },
  { id: "neptune", name: "Нептун", title: "Нептун", minXp: 130_000, planet: "neptune" },
  { id: "galaxy", name: "Другая галактика", title: "Другая галактика", minXp: 300_000, planet: "galaxy" },
] as const;

export type ProgressRank = (typeof PROGRESS_RANKS)[number];
export type ProgressRankId = ProgressRank["id"];
export type PlanetId = ProgressRank["planet"];

export type ProgressSnapshot = {
  totalXp: number;
  /** 1-based rank index (1 = Луна … 6 = Другая галактика) */
  level: number;
  xpIntoLevel: number;
  xpForNext: number;
  xpToNext: number;
  progress: number;
  rank: ProgressRank;
  nextRank: ProgressRank | null;
  isMaxRank: boolean;
};

export function loadTotalXp(): number {
  try {
    const raw = localStorage.getItem(XP_STORAGE_KEY);
    const n = raw == null ? 0 : Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function saveTotalXp(totalXp: number): number {
  const next = Math.max(0, Math.floor(totalXp));
  try {
    localStorage.setItem(XP_STORAGE_KEY, String(next));
  } catch {
    /* ignore quota */
  }
  return next;
}

export function addXp(amount: number): ProgressSnapshot {
  const gained = Math.max(0, Math.floor(amount));
  const totalXp = saveTotalXp(loadTotalXp() + gained);
  return getProgressSnapshot(totalXp);
}

export function rankForXp(totalXp: number): ProgressRank {
  const xp = Math.max(0, Math.floor(totalXp));
  let current: ProgressRank = PROGRESS_RANKS[0];
  for (const rank of PROGRESS_RANKS) {
    if (xp >= rank.minXp) current = rank;
  }
  return current;
}

export function nextRankAfter(rank: ProgressRank): ProgressRank | null {
  const idx = PROGRESS_RANKS.findIndex((r) => r.id === rank.id);
  if (idx < 0 || idx >= PROGRESS_RANKS.length - 1) return null;
  return PROGRESS_RANKS[idx + 1];
}

export function getProgressSnapshot(totalXp = loadTotalXp()): ProgressSnapshot {
  const safeXp = Math.max(0, Math.floor(totalXp));
  const rank = rankForXp(safeXp);
  const nextRank = nextRankAfter(rank);
  const level = PROGRESS_RANKS.findIndex((r) => r.id === rank.id) + 1;

  if (!nextRank) {
    const prev = PROGRESS_RANKS[PROGRESS_RANKS.length - 2];
    const span = Math.max(1, rank.minXp - prev.minXp);
    return {
      totalXp: safeXp,
      level,
      xpIntoLevel: span,
      xpForNext: span,
      xpToNext: 0,
      progress: 1,
      rank,
      nextRank: null,
      isMaxRank: true,
    };
  }

  const xpForNext = nextRank.minXp - rank.minXp;
  const xpIntoLevel = Math.min(xpForNext, safeXp - rank.minXp);
  const xpToNext = Math.max(0, nextRank.minXp - safeXp);

  return {
    totalXp: safeXp,
    level,
    xpIntoLevel,
    xpForNext,
    xpToNext,
    progress: xpForNext > 0 ? xpIntoLevel / xpForNext : 1,
    rank,
    nextRank,
    isMaxRank: false,
  };
}
