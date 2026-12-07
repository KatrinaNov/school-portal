import type { QuizQuestion } from "./types";

export type Answer =
  | { type: "choice"; index: number }
  | { type: "multiple_choice"; indices: number[] }
  | { type: "input"; value: string }
  | { type: "fill_words"; values: string[] }
  | { type: "match"; selected: number[] };

type Raw = Record<string, unknown>;

export function normalizeAnswer(v: unknown): string {
  return String(v ?? "")
    .trim()
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/\s+/g, " ");
}

export function optionText(opt: unknown): string {
  if (opt == null) return "";
  if (typeof opt === "object" && (opt as Raw).text != null) return String((opt as Raw).text);
  return String(opt);
}

function options(q: QuizQuestion): unknown[] {
  const a = (q as Raw).a;
  return Array.isArray(a) ? a : [];
}

function pairs(q: QuizQuestion): Array<[string, string]> {
  const p = (q as Raw).pairs;
  return Array.isArray(p) ? (p as Array<[string, string]>) : [];
}

function inputAnswers(q: QuizQuestion): unknown[] {
  const r = q as Raw;
  if (Array.isArray(r.answers)) return r.answers;
  return r.answer != null ? [r.answer] : [];
}

function fillAnswers(q: QuizQuestion): unknown[] {
  const a = (q as Raw).answers;
  return Array.isArray(a) ? a : [];
}

export function isSupported(q: QuizQuestion): boolean {
  switch (q.type) {
    case "choice":
    case "multiple_choice":
      return options(q).length > 0;
    case "match":
      return pairs(q).length > 0;
    case "input":
      return inputAnswers(q).length > 0;
    case "fill_words":
      return fillAnswers(q).length > 0;
    default:
      return false;
  }
}

/**
 * Order in which the right-hand column of a match question is shown.
 * Seeded by the question text so the prerendered HTML and the client agree.
 */
export function matchOrder(q: QuizQuestion): number[] {
  const n = pairs(q).length;
  const idx = Array.from({ length: n }, (_, i) => i);
  let seed = 0;
  for (const ch of String((q as Raw).q ?? "")) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  for (let i = n - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const j = seed % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  if (n > 1 && idx.every((v, i) => v === i)) idx.push(idx.shift()!);
  return idx;
}

export function isComplete(q: QuizQuestion, a: Answer | undefined): boolean {
  if (!a) return false;
  if (a.type === "choice") return a.index >= 0;
  if (a.type === "multiple_choice") return a.indices.length > 0;
  if (a.type === "input") return a.value.trim() !== "";
  if (a.type === "fill_words") return a.values.length === fillAnswers(q).length && a.values.every((v) => v.trim() !== "");
  if (a.type === "match") return a.selected.length === pairs(q).length && a.selected.every((v) => v >= 0);
  return false;
}

export function validateAnswer(q: QuizQuestion, a: Answer | undefined): boolean {
  if (!a || a.type !== q.type) return false;

  if (a.type === "choice") {
    const c = Number((q as Raw).c);
    return Number.isFinite(c) && a.index === c;
  }

  if (a.type === "multiple_choice") {
    const c = (q as Raw).c;
    const correct = Array.isArray(c) ? [...(c as number[])].sort((x, y) => x - y).join(",") : "";
    return correct !== "" && [...a.indices].sort((x, y) => x - y).join(",") === correct;
  }

  if (a.type === "input") {
    const given = normalizeAnswer(a.value);
    return given !== "" && inputAnswers(q).some((v) => normalizeAnswer(v) === given);
  }

  if (a.type === "fill_words") {
    const expected = fillAnswers(q);
    return (
      expected.length > 0 &&
      a.values.length === expected.length &&
      expected.every((v, i) => normalizeAnswer(a.values[i]) === normalizeAnswer(v))
    );
  }

  if (a.type === "match") {
    // selected[left] is a position in matchOrder(); the pair matches when it points back to `left`.
    const order = matchOrder(q);
    return order.length > 0 && a.selected.length === order.length && a.selected.every((pos, left) => order[pos] === left);
  }

  return false;
}

export function correctAnswerText(q: QuizQuestion): string {
  switch (q.type) {
    case "choice":
      return optionText(options(q)[Number((q as Raw).c)]);
    case "multiple_choice": {
      const c = (q as Raw).c;
      return (Array.isArray(c) ? (c as number[]) : []).map((i) => optionText(options(q)[i])).join(", ");
    }
    case "input":
      return String(inputAnswers(q)[0] ?? "");
    case "fill_words":
      return fillAnswers(q).map(String).join(", ");
    case "match":
      return pairs(q)
        .map(([l, r]) => `${l}: ${r}`)
        .join("; ");
    default:
      return "";
  }
}

export function givenAnswerText(q: QuizQuestion, a: Answer | undefined): string {
  if (!a || !isComplete(q, a)) return "нет ответа";
  if (a.type === "choice") return optionText(options(q)[a.index]);
  if (a.type === "multiple_choice")
    return [...a.indices]
      .sort((x, y) => x - y)
      .map((i) => optionText(options(q)[i]))
      .join(", ");
  if (a.type === "input") return a.value.trim();
  if (a.type === "fill_words") return a.values.map((v) => v.trim()).join(", ");
  if (a.type === "match") {
    const order = matchOrder(q);
    const p = pairs(q);
    return p.map(([l], i) => `${l}: ${p[order[a.selected[i]]]?.[1] ?? "?"}`).join("; ");
  }
  return "";
}
