export type StopMode = "never" | "on_error" | "always";

export type ProblemKind = "multiply" | "divide";

export type TrainerSettings = {
  showKeyboard: boolean;
  stopMode: StopMode;
  /** Session length in ms */
  durationMs: number;
  /** Per-question limit in ms; null = infinite */
  questionTimeMs: number | null;
  /** Empty = full table 1..10. Otherwise problem must include at least one of these factors. */
  factors: number[];
  /** Mix division examples in with multiplication. */
  division: boolean;
  /** Only division examples (overrides `division`). */
  divisionOnly: boolean;
};

export type MultiplicationProblem = {
  a: number;
  b: number;
  /** multiply: a × b; divide: (a·b) ÷ a. */
  kind: ProblemKind;
};

export type TrainerError = {
  a: number;
  b: number;
  kind: ProblemKind;
  given: string;
  correct: number;
};

export type AnswerOutcome = {
  correct: boolean;
  problem: MultiplicationProblem;
  given: string;
  correctAnswer: number;
  pointsEarned: number;
  multiplier: number;
  revealed: boolean;
  timedOut: boolean;
};

export const DURATION_OPTIONS_MS = [
  { label: "10 секунд", ms: 10_000 },
  { label: "30 секунд", ms: 30_000 },
  { label: "1 минута", ms: 60_000 },
  { label: "3 минуты", ms: 180_000 },
  { label: "5 минут", ms: 300_000 },
  { label: "10 минут", ms: 600_000 },
  { label: "15 минут", ms: 900_000 },
] as const;

export const QUESTION_TIME_OPTIONS_MS = [
  { label: "1 секунда", ms: 1_000 },
  { label: "2 секунды", ms: 2_000 },
  { label: "3 секунды", ms: 3_000 },
  { label: "4 секунды", ms: 4_000 },
  { label: "8 секунд", ms: 8_000 },
  { label: "15 секунд", ms: 15_000 },
  { label: "30 секунд", ms: 30_000 },
  { label: "1 минута", ms: 60_000 },
  { label: "Бесконечно", ms: null },
] as const;

export const FACTOR_OPTIONS = [2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export const DEFAULT_TRAINER_SETTINGS: TrainerSettings = {
  showKeyboard: true,
  stopMode: "never",
  durationMs: 60_000,
  questionTimeMs: 8_000,
  factors: [],
  division: false,
  divisionOnly: false,
};

export const RECORD_STORAGE_KEY = "trainer:multiplication:record";

const MIN = 1;
const MAX = 10;
const MAX_MULTIPLIER = 10;
const POINTS_PER_CORRECT = 10;
const ERROR_REPLAY_CHANCE = 0.4;

export function problemKey(p: MultiplicationProblem): string {
  return `${p.kind === "divide" ? "d" : "m"}:${p.a}x${p.b}`;
}

export function correctAnswer(p: MultiplicationProblem): number {
  return p.kind === "divide" ? p.b : p.a * p.b;
}

/** Human-readable prompt, e.g. "6 × 7 =" or "42 ÷ 6 =". */
export function problemPrompt(p: MultiplicationProblem): string {
  return p.kind === "divide" ? `${p.a * p.b} ÷ ${p.a} =` : `${p.a} × ${p.b} =`;
}

/** Compact form used in the mistake list, e.g. "6 × 7" or "42 ÷ 6". */
export function problemLabel(p: { a: number; b: number; kind: ProblemKind }): string {
  return p.kind === "divide" ? `${p.a * p.b} ÷ ${p.a}` : `${p.a} × ${p.b}`;
}

export function expectedDigitCount(answer: number): number {
  return String(answer).length;
}

export function problemMatchesFactors(
  problem: { a: number; b: number },
  factors: number[]
): boolean {
  if (!factors.length) return true;
  return factors.includes(problem.a) || factors.includes(problem.b);
}

function buildProblemPool(factors: number[]): Array<{ a: number; b: number }> {
  const pool: Array<{ a: number; b: number }> = [];
  for (let a = MIN; a <= MAX; a++) {
    for (let b = MIN; b <= MAX; b++) {
      const problem = { a, b };
      if (problemMatchesFactors(problem, factors)) {
        pool.push(problem);
      }
    }
  }
  return pool;
}

export function createRandomProblem(
  exclude?: MultiplicationProblem | null,
  factors: number[] = [],
  kind: ProblemKind = "multiply"
): MultiplicationProblem {
  const pool = buildProblemPool(factors);
  if (pool.length === 0) {
    return { a: MIN, b: MIN, kind };
  }

  const candidates =
    exclude == null
      ? pool
      : pool.filter((p) => p.a !== exclude.a || p.b !== exclude.b);
  const source = candidates.length > 0 ? candidates : pool;
  const picked = source[Math.floor(Math.random() * source.length)];
  return { a: picked.a, b: picked.b, kind };
}

/** Which operation to use for the next example, honouring the division settings. */
export function pickKind(settings: Pick<TrainerSettings, "division" | "divisionOnly">): ProblemKind {
  if (settings.divisionOnly) return "divide";
  if (settings.division && Math.random() < 0.5) return "divide";
  return "multiply";
}

export function nextProblem(
  errors: MultiplicationProblem[],
  previous: MultiplicationProblem | null,
  factors: number[] = [],
  settings: Pick<TrainerSettings, "division" | "divisionOnly"> = { division: false, divisionOnly: false }
): MultiplicationProblem {
  const matchingErrors = errors.filter((e) => problemMatchesFactors(e, factors));
  if (matchingErrors.length > 0 && Math.random() < ERROR_REPLAY_CHANCE) {
    const pick = matchingErrors[Math.floor(Math.random() * matchingErrors.length)];
    if (!previous || pick.a !== previous.a || pick.b !== previous.b || pick.kind !== previous.kind) {
      return { a: pick.a, b: pick.b, kind: pick.kind };
    }
  }
  return createRandomProblem(previous, factors, pickKind(settings));
}

export function shouldAutoCheck(input: string, answer: number): boolean {
  if (!input) return false;
  if (Number(input) === answer) return true;
  return input.length >= expectedDigitCount(answer);
}

export function applyCorrect(
  score: number,
  multiplier: number
): { score: number; multiplier: number; pointsEarned: number } {
  const pointsEarned = POINTS_PER_CORRECT * multiplier;
  return {
    score: score + pointsEarned,
    multiplier: Math.min(MAX_MULTIPLIER, multiplier + 1),
    pointsEarned,
  };
}

export function applyWrong(_multiplier: number): { multiplier: number; pointsEarned: number } {
  return { multiplier: 1, pointsEarned: 0 };
}

/** Session review list: keep mistakes visible even after a later correct retry. */
export function upsertError(
  list: TrainerError[],
  problem: MultiplicationProblem,
  given: string
): TrainerError[] {
  const correct = correctAnswer(problem);
  const without = list.filter((e) => !(e.a === problem.a && e.b === problem.b && e.kind === problem.kind));
  return [...without, { a: problem.a, b: problem.b, kind: problem.kind, given, correct }];
}

/** Active replay queue: drop a problem only after it is answered correctly. */
export function upsertRetry(
  list: MultiplicationProblem[],
  problem: MultiplicationProblem
): MultiplicationProblem[] {
  const without = list.filter((e) => !(e.a === problem.a && e.b === problem.b && e.kind === problem.kind));
  return [...without, { a: problem.a, b: problem.b, kind: problem.kind }];
}

export function removeRetry(
  list: MultiplicationProblem[],
  problem: MultiplicationProblem
): MultiplicationProblem[] {
  return list.filter((e) => !(e.a === problem.a && e.b === problem.b && e.kind === problem.kind));
}

export function loadRecord(): number {
  try {
    const raw = localStorage.getItem(RECORD_STORAGE_KEY);
    const n = raw == null ? 0 : Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function saveRecord(score: number): number {
  const prev = loadRecord();
  const next = Math.max(prev, Math.floor(score));
  try {
    localStorage.setItem(RECORD_STORAGE_KEY, String(next));
  } catch {
    /* ignore quota */
  }
  return next;
}

export function shouldPauseAfterAnswer(stopMode: StopMode, correct: boolean): boolean {
  if (stopMode === "always") return true;
  if (stopMode === "on_error") return !correct;
  return false;
}
