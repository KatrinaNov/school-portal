const STAR_AFTER_LEVELS = 4;

type Store = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function quizLevelsKey(groupId: string, subjectId: string, quizId: string): string {
  return `quiz-levels:${groupId}/${subjectId}/${quizId}`;
}

function safeStore(): Store | null {
  try {
    if (typeof localStorage === "undefined") return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function readQuizLevels(key: string, store: Store | null = safeStore()): number {
  try {
    const n = Number(store?.getItem(key));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function addQuizLevel(key: string, store: Store | null = safeStore()): number {
  const next = readQuizLevels(key, store) + 1;
  try {
    store?.setItem(key, String(next));
  } catch {
    /* the count still shows for this visit */
  }
  return next;
}

export function hasQuizStar(levels: number): boolean {
  return levels >= STAR_AFTER_LEVELS;
}

export { STAR_AFTER_LEVELS };
