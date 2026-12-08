import grade7 from "../../../data/trainers/english-words/7.json";

export type WordEntry = {
  id: string;
  en: string;
  ru: string;
  pos: string;
  accept?: string[];
};

export type WordUnit = {
  id: string;
  number: string;
  title: string;
  words: WordEntry[];
};

export type GradeWords = {
  grade: string;
  units: WordUnit[];
};

export const ENGLISH_GRADES: Record<string, GradeWords> = {
  "7": grade7 as GradeWords,
};

export function wordsForGrade(gradeId: string): GradeWords | null {
  return ENGLISH_GRADES[gradeId] ?? null;
}

export type TaskKind = "choice" | "type";

export type WordTask = {
  wordId: string;
  kind: TaskKind;
};

export type WordSession = {
  queue: WordTask[];
  done: number;
  total: number;
  phase: "practice" | "finished";
};

/** Russian prompt, English answer. Choice rounds finish before any typing starts. A miss returns to the end of its own round. */
export function startSession(wordIds: string[]): WordSession {
  return {
    queue: wordIds.map((wordId) => ({ wordId, kind: "choice" })),
    done: 0,
    total: wordIds.length * 2,
    phase: wordIds.length === 0 ? "finished" : "practice",
  };
}

export function applyAnswer(session: WordSession, correct: boolean): WordSession {
  const [current, ...rest] = session.queue;
  if (!current) return session;

  const choices = rest.filter((task) => task.kind === "choice");
  const types = rest.filter((task) => task.kind === "type");

  if (!correct) {
    const queue = current.kind === "choice" ? [...choices, current, ...types] : [...rest, current];
    return { ...session, queue };
  }

  if (current.kind === "choice") {
    return {
      ...session,
      done: session.done + 1,
      queue: [...choices, ...types, { wordId: current.wordId, kind: "type" }],
    };
  }

  const queue = rest;
  return {
    ...session,
    done: session.done + 1,
    queue,
    phase: queue.length === 0 ? "finished" : "practice",
  };
}

export function foldAnswer(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[’']/g, "")
    .replace(/[-‐‑‒–—/]+/g, " ")
    .replace(/[.,!?;:()[\]"]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(?:a|an|the|to)\s+/, "")
    .replace(/\b(smb|somebody|someone)\b/g, "someone")
    .replace(/\b(smth|something)\b/g, "something")
    .replace(/\bjewellery\b/g, "jewelry")
    .replace(/\bcentre\b/g, "center")
    .replace(/\btravelling\b/g, "traveling")
    .replace(/\btravelled\b/g, "traveled")
    .replace(/\bliveable\b/g, "livable")
    .replace(/\bstoreyed\b/g, "storied")
    .replace(/\barchaeologist\b/g, "archeologist");
}

export function answerMatches(word: WordEntry, given: string): boolean {
  const got = foldAnswer(given);
  if (!got) return false;
  const targets = [word.en, ...(word.accept ?? [])].map(foldAnswer);
  return targets.includes(got);
}

export function buildChoices(word: WordEntry, pool: WordEntry[], rng: () => number = Math.random): string[] {
  const seen = new Set<string>([foldAnswer(word.en)]);
  const distractors: string[] = [];
  for (const item of shuffle(pool, rng)) {
    const key = foldAnswer(item.en);
    if (seen.has(key)) continue;
    seen.add(key);
    distractors.push(item.en);
    if (distractors.length === 3) break;
  }
  return shuffle([word.en, ...distractors], rng);
}

export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const swap = copy[i];
    copy[i] = copy[j];
    copy[j] = swap;
  }
  return copy;
}

export function clearedKey(gradeId: string, unitId: string): string {
  return `trainer:english-words:cleared:${gradeId}/${unitId}`;
}

export type GradeStats = {
  mistakes: number;
  learned: string[];
};

export function statsKey(gradeId: string): string {
  return `trainer:english-words:stats:${gradeId}`;
}

export function emptyStats(): GradeStats {
  return { mistakes: 0, learned: [] };
}

export function readStats(raw: string | null): GradeStats {
  if (!raw) return emptyStats();
  try {
    const parsed = JSON.parse(raw) as Partial<GradeStats>;
    const mistakes = typeof parsed.mistakes === "number" && Number.isFinite(parsed.mistakes) && parsed.mistakes > 0 ? Math.floor(parsed.mistakes) : 0;
    const learned = Array.isArray(parsed.learned) ? [...new Set(parsed.learned.filter((id): id is string => typeof id === "string" && id !== ""))] : [];
    return { mistakes, learned };
  } catch {
    return emptyStats();
  }
}
