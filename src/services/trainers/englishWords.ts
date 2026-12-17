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

export type WordLevel = {
  id: string;
  unitId: string;
  index: number;
  words: WordEntry[];
};

/** Chunk sizes near 12. A tail shorter than 8 is folded back in, unless that would make a chunk longer than 13. */
export function levelSizes(count: number): number[] {
  if (count <= 0) return [];
  const full = Math.floor(count / 12);
  const remainder = count % 12;
  if (full === 0) return [count];
  if (remainder === 0) return Array.from({ length: full }, () => 12);
  if (remainder >= 8) return [...Array.from({ length: full }, () => 12), remainder];
  const packed = distribute(count, full);
  if (Math.max(...packed) <= 13) return packed;
  return distribute(count, full + 1);
}

function distribute(count: number, parts: number): number[] {
  const base = Math.floor(count / parts);
  const extra = count % parts;
  return Array.from({ length: parts }, (_, index) => base + (index < extra ? 1 : 0));
}

export function levelsForUnit(unit: WordUnit): WordLevel[] {
  const sizes = levelSizes(unit.words.length);
  let cursor = 0;
  return sizes.map((size, index) => {
    const words = unit.words.slice(cursor, cursor + size);
    cursor += size;
    return { id: `${unit.id}:${index}`, unitId: unit.id, index, words };
  });
}

export type WordRecord = {
  mistakes: number;
  streak: number;
  repair: TaskKind[];
};

export type ControlScore = {
  last: number;
  best: number;
};

export type GradeStats = {
  mistakes: number;
  words: Record<string, WordRecord>;
  levels: Record<string, number>;
  controls: Record<string, ControlScore>;
};

export const SITTING_WORDS = 10;
export const SITTING_TASKS = 15;
export const CONTROL_SIZE = 10;

export type ControlMood = "thinking" | "encouraging" | "hello" | "celebrating";

export const CONTROL_LINES: { mood: ControlMood; text: string }[] = [
  { mood: "thinking", text: "Пока ни одного. Ничего страшного: слова подождут, а я подожду с тобой." },
  { mood: "thinking", text: "Одно слово вспомнилось. С него и начнём следующий раз." },
  { mood: "encouraging", text: "Два слова уже твои. Я рядом." },
  { mood: "encouraging", text: "Три из десяти. Зацепка есть, и она крепкая." },
  { mood: "encouraging", text: "Четыре. Ещё один шаг, и будет половина." },
  { mood: "hello", text: "Пять из десяти. Середина, и ты на ней стоишь уверенно." },
  { mood: "hello", text: "Шесть. Хороший заход, слова тебя слушаются." },
  { mood: "hello", text: "Семь. Уверенно. Я машу тебе." },
  { mood: "celebrating", text: "Восемь. Почти всё вспомнилось." },
  { mood: "celebrating", text: "Девять. До десятки один шаг, и я уже горжусь." },
  { mood: "celebrating", text: "Десять из десяти. Я аплодирую." },
];

export function controlLine(score: number): { mood: ControlMood; text: string } {
  const index = Math.max(0, Math.min(CONTROL_LINES.length - 1, Math.floor(score)));
  return CONTROL_LINES[index];
}

export function buildControl(words: readonly WordEntry[], rng: () => number = Math.random): WordEntry[] {
  return shuffle(words, rng).slice(0, CONTROL_SIZE);
}

export function rememberControl(previous: ControlScore | undefined, score: number): ControlScore {
  const last = Math.max(0, Math.min(CONTROL_SIZE, Math.floor(score)));
  return { last, best: Math.max(previous?.best ?? 0, last) };
}

const PLANET_STEPS = [
  { id: "moon", name: "Луна", words: 12 },
  { id: "mars", name: "Марс", words: 48 },
  { id: "jupiter", name: "Юпитер", words: 110 },
  { id: "saturn", name: "Сатурн", words: 190 },
  { id: "neptune", name: "Нептун", words: 280 },
  { id: "galaxy", name: "Другая галактика", words: 367 },
] as const;

export type WordPlanetId = (typeof PLANET_STEPS)[number]["id"];

export type WordPlanet = {
  id: WordPlanetId;
  name: string;
  words: number;
};

export function wordPlanets(totalWords: number): WordPlanet[] {
  return PLANET_STEPS.map((planet, index) =>
    index === PLANET_STEPS.length - 1 ? { ...planet, words: Math.min(planet.words, Math.max(totalWords, 1)) } : { ...planet }
  );
}

export function planetForWords(closed: number, totalWords: number): { current: WordPlanet | null; next: WordPlanet | null } {
  const planets = wordPlanets(totalWords);
  let current: WordPlanet | null = null;
  for (const planet of planets) {
    if (closed >= planet.words) current = planet;
  }
  const next = planets.find((planet) => closed < planet.words) ?? null;
  return { current, next };
}

export function isClosed(record: WordRecord | undefined): boolean {
  if (!record) return false;
  if (record.repair.length > 0) return false;
  if (record.mistakes > 0) return true;
  return record.streak >= 2;
}

export function markWord(record: WordRecord | undefined, kind: TaskKind, ok: boolean): WordRecord {
  const current = record ?? { mistakes: 0, streak: 0, repair: [] };
  if (!ok) return { mistakes: current.mistakes + 1, streak: 0, repair: ["choice", "type"] };
  if (current.repair.length > 0) {
    return { ...current, streak: current.streak + 1, repair: current.repair.filter((item) => item !== kind) };
  }
  return { ...current, streak: current.streak + 1 };
}

export function starsForMistakes(mistakes: number): 1 | 2 | 3 {
  if (mistakes <= 0) return 3;
  if (mistakes <= 3) return 2;
  return 1;
}

export function buildSitting(words: readonly WordEntry[], stats: GradeStats, rng: () => number = Math.random): WordTask[] {
  const open = words.filter((word) => !isClosed(stats.words[word.id]));
  const picked = shuffle(open, rng).slice(0, SITTING_WORDS);
  const primary: WordTask[] = [];
  const extra: WordTask[] = [];
  for (const word of picked) {
    const repair = stats.words[word.id]?.repair ?? [];
    if (repair.length === 1) {
      primary.push({ wordId: word.id, kind: repair[0] });
      continue;
    }
    const kind: TaskKind = rng() < 0.5 ? "choice" : "type";
    primary.push({ wordId: word.id, kind });
    if (repair.length === 2) extra.push({ wordId: word.id, kind: kind === "choice" ? "type" : "choice" });
  }
  const tasks = shuffle(primary, rng);
  for (const task of shuffle(extra, rng)) {
    if (tasks.length >= SITTING_TASKS) break;
    const slot = tasks.findIndex((_, index) => tasks[index - 1]?.wordId !== task.wordId && tasks[index]?.wordId !== task.wordId);
    if (slot >= 0) tasks.splice(slot, 0, task);
    else if (tasks[tasks.length - 1]?.wordId !== task.wordId) tasks.push(task);
  }
  return tasks.slice(0, SITTING_TASKS);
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

export function statsKey(gradeId: string): string {
  return `trainer:english-words:stats:${gradeId}`;
}

export function emptyStats(): GradeStats {
  return { mistakes: 0, words: {}, levels: {}, controls: {} };
}

function cleanControl(value: unknown): ControlScore | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Partial<ControlScore>;
  const last = controlPoint(record.last);
  const best = controlPoint(record.best);
  if (last == null || best == null) return null;
  return { last, best: Math.max(best, last) };
}

function controlPoint(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > CONTROL_SIZE) return null;
  return value;
}

function cleanRecord(value: unknown): WordRecord | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Partial<WordRecord>;
  const mistakes = typeof record.mistakes === "number" && record.mistakes > 0 ? Math.floor(record.mistakes) : 0;
  const streak = typeof record.streak === "number" && record.streak > 0 ? Math.floor(record.streak) : 0;
  const repair = Array.isArray(record.repair)
    ? record.repair.filter((kind): kind is TaskKind => kind === "choice" || kind === "type")
    : [];
  return { mistakes, streak, repair: [...new Set(repair)] };
}

export function readStats(raw: string | null): GradeStats {
  if (!raw) return emptyStats();
  try {
    const parsed = JSON.parse(raw) as Partial<GradeStats> & { learned?: unknown };
    const mistakes =
      typeof parsed.mistakes === "number" && Number.isFinite(parsed.mistakes) && parsed.mistakes > 0 ? Math.floor(parsed.mistakes) : 0;
    const words: Record<string, WordRecord> = {};
    if (Array.isArray(parsed.learned)) {
      for (const id of parsed.learned) {
        if (typeof id === "string" && id) words[id] = { mistakes: 0, streak: 2, repair: [] };
      }
    }
    if (parsed.words && typeof parsed.words === "object") {
      for (const [id, value] of Object.entries(parsed.words)) {
        const record = cleanRecord(value);
        if (id && record) words[id] = record;
      }
    }
    const levels: Record<string, number> = {};
    if (parsed.levels && typeof parsed.levels === "object") {
      for (const [id, value] of Object.entries(parsed.levels)) {
        if (value === 1 || value === 2 || value === 3) levels[id] = value;
      }
    }
    const controls: Record<string, ControlScore> = {};
    if (parsed.controls && typeof parsed.controls === "object") {
      for (const [id, value] of Object.entries(parsed.controls)) {
        const score = cleanControl(value);
        if (id && score) controls[id] = score;
      }
    }
    return { mistakes, words, levels, controls };
  } catch {
    return emptyStats();
  }
}
