import { describe, expect, it } from "vitest";
import { addQuizLevel, hasQuizStar, quizLevelsKey, readQuizLevels, STAR_AFTER_LEVELS } from "./quizLevels";

function memory() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

describe("quiz star levels", () => {
  it("counts finished levels until the star", () => {
    const store = memory();
    const key = quizLevelsKey("3", "literature", "chuzhaya-kalitka");
    expect(readQuizLevels(key, store)).toBe(0);
    expect(hasQuizStar(0)).toBe(false);
    for (let i = 1; i < STAR_AFTER_LEVELS; i++) {
      expect(addQuizLevel(key, store)).toBe(i);
      expect(hasQuizStar(i)).toBe(false);
    }
    expect(addQuizLevel(key, store)).toBe(STAR_AFTER_LEVELS);
    expect(hasQuizStar(readQuizLevels(key, store))).toBe(true);
  });
});
