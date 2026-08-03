export const XP_STORAGE_KEY = "trainer:multiplication:xp";
export const XP_PER_LEVEL = 100;

/** Minecraft-style sword forging ranks. */
export const PROGRESS_RANKS = [
  {
    id: "wood",
    name: "Деревянный",
    title: "Деревянный меч",
    minLevel: 1,
    sword: "wood",
  },
  {
    id: "stone",
    name: "Каменный",
    title: "Каменный меч",
    minLevel: 5,
    sword: "stone",
  },
  {
    id: "iron",
    name: "Железный",
    title: "Железный меч",
    minLevel: 10,
    sword: "iron",
  },
  {
    id: "gold",
    name: "Золотой",
    title: "Золотой меч",
    minLevel: 15,
    sword: "gold",
  },
  {
    id: "diamond",
    name: "Алмазный",
    title: "Алмазный меч",
    minLevel: 20,
    sword: "diamond",
  },
  {
    id: "netherite",
    name: "Незеритовый",
    title: "Незеритовый меч",
    minLevel: 30,
    sword: "netherite",
  },
] as const;

export type ProgressRankId = (typeof PROGRESS_RANKS)[number]["id"];
export type SwordTier = (typeof PROGRESS_RANKS)[number]["sword"];

export type ProgressSnapshot = {
  totalXp: number;
  level: number;
  xpIntoLevel: number;
  xpForNext: number;
  xpToNext: number;
  progress: number;
  rank: (typeof PROGRESS_RANKS)[number];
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

export function rankForLevel(level: number): (typeof PROGRESS_RANKS)[number] {
  let current = PROGRESS_RANKS[0];
  for (const rank of PROGRESS_RANKS) {
    if (level >= rank.minLevel) current = rank;
  }
  return current;
}

export function getProgressSnapshot(totalXp = loadTotalXp()): ProgressSnapshot {
  const safeXp = Math.max(0, Math.floor(totalXp));
  const level = Math.floor(safeXp / XP_PER_LEVEL) + 1;
  const xpIntoLevel = safeXp % XP_PER_LEVEL;
  const xpForNext = XP_PER_LEVEL;
  const xpToNext = xpForNext - xpIntoLevel;
  return {
    totalXp: safeXp,
    level,
    xpIntoLevel,
    xpForNext,
    xpToNext,
    progress: xpIntoLevel / xpForNext,
    rank: rankForLevel(level),
  };
}
