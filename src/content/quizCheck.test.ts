import { describe, expect, test } from "vitest";
import { isComplete, matchOrder, normalizeAnswer, validateAnswer, type Answer } from "./quizCheck";
import type { QuizQuestion } from "./types";

const choice: QuizQuestion = { type: "choice", q: "2+2", a: ["3", "4"], c: 1 };
const multi: QuizQuestion = { type: "multiple_choice", q: "Чётные", a: ["1", "2", "3", "4"], c: [1, 3] };
const input: QuizQuestion = { type: "input", q: "Руда", answer: "Алмазная" };
const fill: QuizQuestion = { type: "fill_words", q: "з____ и с____", answers: ["зомби", "скелеты"] };
const match: QuizQuestion = {
  type: "match",
  q: "Моб и дроп",
  pairs: [
    ["Корова", "Кожа"],
    ["Курица", "Перо"],
    ["Овца", "Шерсть"],
  ],
};

describe("validateAnswer", () => {
  test("choice compares the selected index", () => {
    expect(validateAnswer(choice, { type: "choice", index: 1 })).toBe(true);
    expect(validateAnswer(choice, { type: "choice", index: 0 })).toBe(false);
  });

  test("multiple choice ignores the order of ticks", () => {
    expect(validateAnswer(multi, { type: "multiple_choice", indices: [3, 1] })).toBe(true);
    expect(validateAnswer(multi, { type: "multiple_choice", indices: [1] })).toBe(false);
  });

  test("input ignores case, yo and extra spaces", () => {
    expect(normalizeAnswer("  Ёлка  ")).toBe("елка");
    expect(validateAnswer(input, { type: "input", value: " алмазная " })).toBe(true);
    expect(validateAnswer(input, { type: "input", value: "" })).toBe(false);
  });

  test("fill words checks every blank", () => {
    const ok: Answer = { type: "fill_words", values: ["Зомби", "скелеты"] };
    expect(validateAnswer(fill, ok)).toBe(true);
    expect(isComplete(fill, { type: "fill_words", values: ["зомби", ""] })).toBe(false);
  });

  test("match accepts the shuffled column when each pair points home", () => {
    const order = matchOrder(match);
    // The UI stores selected[left] = display position whose pair index is `left`.
    const selected = order.map((_, left) => order.indexOf(left));
    expect(validateAnswer(match, { type: "match", selected })).toBe(true);
    expect(validateAnswer(match, { type: "match", selected: [0, 0, 0] })).toBe(false);
  });
});
