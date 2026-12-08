import { describe, expect, it } from "vitest";
import grade7 from "../../../data/trainers/english-words/7.json";
import {
  answerMatches,
  applyAnswer,
  buildChoices,
  foldAnswer,
  readStats,
  startSession,
  type GradeWords,
  type WordEntry,
} from "./englishWords";

const pack = grade7 as GradeWords;

describe("english word list", () => {
  it("keeps units 1 through 9 with unique ids", () => {
    expect(pack.units.map((unit) => unit.number)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9"]);
    expect(pack.units[0].words[0].en).toBe("appearance");
    expect(pack.units[2].words[0].en).toBe("baggy");
    expect(pack.units[2].words.at(-1)?.en).toBe("window shopping");
    const ids = pack.units.flatMap((unit) => unit.words.map((word) => word.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const word of pack.units.flatMap((unit) => unit.words)) {
      expect(word.en.trim()).not.toBe("");
      expect(word.ru.trim()).not.toBe("");
    }
  });
});

describe("answerMatches", () => {
  const word = (en: string, accept?: string[]): WordEntry => ({ id: "w", en, ru: "перевод", pos: "сущ.", accept });

  it("ignores case, articles, hyphen and british spelling", () => {
    expect(answerMatches(word("well-travelled"), "  The Well Travelled ")).toBe(true);
    expect(answerMatches(word("fitness centre"), "fitness center")).toBe(true);
    expect(answerMatches(word("jewellery"), "jewelry")).toBe(true);
    expect(answerMatches(word("be there for smb"), "to be there for somebody")).toBe(true);
    expect(answerMatches(word("have smth in common"), "have something in common")).toBe(true);
    expect(answerMatches(word("one-way ticket", ["single ticket"]), "single ticket")).toBe(true);
  });

  it("rejects a different word and an empty answer", () => {
    expect(answerMatches(word("store"), "shop")).toBe(false);
    expect(answerMatches(word("store"), "   ")).toBe(false);
    expect(foldAnswer("")).toBe("");
  });
});

describe("session", () => {
  it("finishes every choice before typing and returns a miss to the same round", () => {
    let session = startSession(["a", "b"]);
    expect(session.queue.map((task) => `${task.wordId}:${task.kind}`)).toEqual(["a:choice", "b:choice"]);

    session = applyAnswer(session, false);
    expect(session.queue.map((task) => `${task.wordId}:${task.kind}`)).toEqual(["b:choice", "a:choice"]);

    session = applyAnswer(session, true);
    expect(session.queue.map((task) => `${task.wordId}:${task.kind}`)).toEqual(["a:choice", "b:type"]);

    session = applyAnswer(session, true);
    expect(session.queue.map((task) => `${task.wordId}:${task.kind}`)).toEqual(["b:type", "a:type"]);

    session = applyAnswer(session, false);
    expect(session.queue.map((task) => `${task.wordId}:${task.kind}`)).toEqual(["a:type", "b:type"]);

    session = applyAnswer(session, true);
    session = applyAnswer(session, true);
    expect(session.phase).toBe("finished");
    expect(session.done).toBe(4);
    expect(session.queue).toHaveLength(0);
  });
});

describe("readStats", () => {
  it("keeps a saved mistake count and learned ids", () => {
    expect(readStats(null)).toEqual({ mistakes: 0, learned: [] });
    expect(readStats("{")).toEqual({ mistakes: 0, learned: [] });
    expect(readStats(JSON.stringify({ mistakes: 3, learned: ["u1-bald", "u1-bald", ""] }))).toEqual({
      mistakes: 3,
      learned: ["u1-bald"],
    });
  });
});

describe("buildChoices", () => {
  it("includes the answer once and up to three other spellings", () => {
    const words: WordEntry[] = ["store", "sale", "size", "tie", "sale"].map((en, index) => ({
      id: String(index),
      en,
      ru: en,
      pos: "сущ.",
    }));
    const options = buildChoices(words[0], words, () => 0);
    expect(options).toContain("store");
    expect(options.filter((option) => foldAnswer(option) === "sale")).toHaveLength(1);
    expect(new Set(options.map(foldAnswer)).size).toBe(options.length);
    expect(options.length).toBeLessThanOrEqual(4);
  });
});
