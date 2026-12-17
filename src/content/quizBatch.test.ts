import { describe, expect, it } from "vitest";
import content from "../../data/3/literature/content.json";
import { drawBatch, openingDeck } from "./quizBatch";

describe("literature quiz", () => {
  const quiz = content.quizzes[0];

  it("has 60 choice questions with four options", () => {
    expect(quiz?.questions).toHaveLength(60);
    const texts = new Set<string>();
    for (const question of quiz?.questions ?? []) {
      expect(question.type).toBe("choice");
      if (question.type !== "choice") continue;
      expect(question.a).toHaveLength(4);
      expect(question.c).toBeGreaterThanOrEqual(0);
      expect(question.c).toBeLessThan(4);
      texts.add(question.q);
    }
    expect(texts.size).toBe(60);
    expect(quiz?.batchSize).toBe(15);
    expect(quiz?.questions.filter((question) => question.type === "choice" && question.lead)).toHaveLength(15);
  });

  it("keeps the opening questions in the first level", () => {
    const questions = (quiz?.questions ?? []).filter((question) => question.type === "choice");
    const deck = openingDeck(questions, () => 0.4);
    expect(deck.slice(0, 15).every((question) => question.lead)).toBe(true);
    expect(deck.slice(15).some((question) => question.lead)).toBe(false);
    expect(new Set(deck.slice(0, 15).map((question) => question.q)).size).toBe(15);
  });
});

describe("drawBatch", () => {
  const all = Array.from({ length: 12 }, (_, index) => index);

  it("gives a full screen and continues from the same deck", () => {
    const first = drawBatch(all, all, 10, () => 0);
    expect(first.batch).toHaveLength(10);
    expect(new Set(first.batch).size).toBe(10);
    const second = drawBatch(first.deck, all, 10, () => 0);
    expect(second.batch).toHaveLength(10);
    expect(new Set(second.batch).size).toBe(10);
  });

  it("fills a short deck without repeating a question inside the screen", () => {
    const next = drawBatch([1, 2], all, 10, () => 0);
    expect(next.batch).toHaveLength(10);
    expect(new Set(next.batch).size).toBe(10);
    expect(next.batch.slice(0, 2)).toEqual([1, 2]);
  });
});
