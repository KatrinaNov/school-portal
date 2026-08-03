export const XP_STORAGE_KEY = "trainer:multiplication:xp";

/**
 * Cumulative XP to unlock each sword tier.
 * A strong 1-minute run can yield ~1000–1500 XP, so thresholds stay multi-session.
 */
export const PROGRESS_RANKS = [
  {
    id: "wood",
    name: "Деревянный",
    title: "Деревянный меч",
    minXp: 0,
    sword: "wood",
  },
  {
    id: "stone",
    name: "Каменный",
    title: "Каменный меч",
    minXp: 6_000,
    sword: "stone",
  },
  {
    id: "iron",
    name: "Железный",
    title: "Железный меч",
    minXp: 20_000,
    sword: "iron",
  },
  {
    id: "gold",
    name: "Золотой",
    title: "Золотой меч",
    minXp: 55_000,
    sword: "gold",
  },
  {
    id: "diamond",
    name: "Алмазный",
    title: "Алмазный меч",
    minXp: 130_000,
    sword: "diamond",
  },
  {
    id: "netherite",
    name: "Незеритовый",
    title: "Незеритовый меч",
    minXp: 300_000,
    sword: "netherite",
  },
] as const;

export type ProgressRank = (typeof PROGRESS_RANKS)[number];
export type ProgressRankId = ProgressRank["id"];
export type SwordTier = ProgressRank["sword"];

export type ProgressSnapshot = {
  totalXp: number;
  /** 1-based sword tier index (1 = wood … 6 = netherite) */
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
