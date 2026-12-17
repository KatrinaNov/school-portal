import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import grade7 from "../../../data/trainers/english-words/7.json";
import {
  answerMatches,
  buildChoices,
  buildControl,
  buildSitting,
  CONTROL_LINES,
  controlLine,
  rememberControl,
  emptyStats,
  foldAnswer,
  isClosed,
  levelsForUnit,
  markWord,
  planetForWords,
  readStats,
  starsForMistakes,
  type GradeStats,
  type GradeWords,
  type WordEntry,
  type WordRecord,
} from "./englishWords";

const pack = grade7 as GradeWords;

function word(en: string, accept?: string[]): WordEntry {
  return { id: en, en, ru: "перевод", pos: "сущ.", accept };
}

function words(ids: string[]): WordEntry[] {
  return ids.map((id) => ({ id, en: id, ru: id, pos: "сущ." }));
}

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

  it("splits every unit into the planned levels", () => {
    const sizes = pack.units.map((unit) => levelsForUnit(unit).map((level) => level.words.length));
    expect(sizes).toEqual([
      [12, 12, 12, 12],
      [13, 12, 12, 12],
      [12, 12, 12],
      [9, 9, 9],
      [12, 12, 11],
      [12, 12, 12, 12, 11],
      [12, 12, 11],
      [13, 13, 12],
      [10, 10, 10, 10],
    ]);
  });

  it("has a flat picture for every unit 3 word", () => {
    const dir = path.join(process.cwd(), "public/media/english-words/7/u3/flat");
    for (const word of pack.units[2].words) {
      expect(fs.existsSync(path.join(dir, `${word.id}.webp`))).toBe(true);
    }
  });
});

describe("answerMatches", () => {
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

describe("word progress", () => {
  it("closes a word after two correct answers and stops there", () => {
    let record = markWord(undefined, "choice", true);
    expect(isClosed(record)).toBe(false);
    record = markWord(record, "type", true);
    expect(isClosed(record)).toBe(true);
  });

  it("asks for a choice and a typed answer after a mistake, then starts that pair over", () => {
    let record = markWord(markWord(undefined, "choice", true), "type", false);
    expect(isClosed(record)).toBe(false);
    expect(record.repair).toEqual(["choice", "type"]);
    record = markWord(record, "choice", true);
    expect(record.repair).toEqual(["type"]);
    record = markWord(record, "choice", false);
    expect(record.repair).toEqual(["choice", "type"]);
    record = markWord(record, "type", true);
    record = markWord(record, "choice", true);
    expect(isClosed(record)).toBe(true);
  });

  it("gives 3, 2 or 1 star from the level mistake count", () => {
    expect(starsForMistakes(0)).toBe(3);
    expect(starsForMistakes(3)).toBe(2);
    expect(starsForMistakes(4)).toBe(1);
  });
});

describe("buildSitting", () => {
  const stats = (words: Record<string, WordRecord> = {}): GradeStats => ({ ...emptyStats(), words });

  it("draws at most 10 words and 15 tasks, without repeating a word back to back", () => {
    const tasks = buildSitting(words(["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"]), stats(), () => 0);
    expect(new Set(tasks.map((task) => task.wordId)).size).toBeLessThanOrEqual(10);
    expect(tasks.length).toBeLessThanOrEqual(15);
    expect(tasks.length).toBeGreaterThan(0);
    for (let index = 1; index < tasks.length; index += 1) {
      expect(tasks[index].wordId).not.toBe(tasks[index - 1].wordId);
    }
  });

  it("gives a word with mistakes both situations when the cap allows", () => {
    const tasks = buildSitting(words(["a", "b"]), stats({ a: { mistakes: 1, streak: 0, repair: ["choice", "type"] } }), () => 0);
    const kinds = tasks.filter((task) => task.wordId === "a").map((task) => task.kind);
    expect(kinds).toContain("choice");
    expect(kinds).toContain("type");
    expect(tasks.filter((task) => task.wordId === "b")).toHaveLength(1);
  });

  it("leaves a closed word out of the draw", () => {
    const tasks = buildSitting(words(["a", "b"]), stats({ a: { mistakes: 0, streak: 2, repair: [] } }), () => 0);
    expect(tasks.map((task) => task.wordId)).toEqual(["b"]);
  });
});

describe("planets", () => {
  it("opens the moon at 12 words and the last planet at the whole list", () => {
    expect(planetForWords(11, 367).current).toBeNull();
    expect(planetForWords(12, 367).current?.name).toBe("Луна");
    expect(planetForWords(48, 367).current?.name).toBe("Марс");
    expect(planetForWords(367, 367).current?.name).toBe("Другая галактика");
    expect(planetForWords(367, 367).next).toBeNull();
  });
});

describe("control test", () => {
  it("draws 10 distinct words and keeps the latest score without lowering the best", () => {
    const drawn = buildControl(words(["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"]), () => 0);
    expect(drawn).toHaveLength(10);
    expect(new Set(drawn.map((item) => item.id)).size).toBe(10);
    const first = rememberControl(undefined, 8);
    expect(first).toEqual({ last: 8, best: 8 });
    expect(rememberControl(first, 6)).toEqual({ last: 6, best: 8 });
    expect(rememberControl(first, 12)).toEqual({ last: 10, best: 10 });
  });

  it("has a different line for every score from 0 to 10", () => {
    expect(CONTROL_LINES).toHaveLength(11);
    expect(new Set(CONTROL_LINES.map((line) => line.text)).size).toBe(11);
    expect(controlLine(0).mood).toBe("thinking");
    expect(controlLine(10).mood).toBe("celebrating");
    expect(controlLine(4).mood).toBe("encouraging");
    expect(controlLine(6).mood).toBe("hello");
  });

  it("reads a saved control score", () => {
    const stats = readStats(JSON.stringify({ controls: { u3: { last: 6, best: 9 }, bad: { last: 11, best: 4 } } }));
    expect(stats.controls.u3).toEqual({ last: 6, best: 9 });
    expect(stats.controls.bad).toBeUndefined();
  });
});

describe("readStats", () => {
  it("keeps saved progress and treats an old learned list as closed words", () => {
    expect(readStats(null)).toEqual(emptyStats());
    expect(readStats("{")).toEqual(emptyStats());
    const stats = readStats(JSON.stringify({ mistakes: 3, learned: ["u1-bald", "u1-bald", ""] }));
    expect(stats.mistakes).toBe(3);
    expect(isClosed(stats.words["u1-bald"])).toBe(true);
    expect(stats.words[""]).toBeUndefined();
  });
});

describe("buildChoices", () => {
  it("includes the answer once and up to three other spellings", () => {
    const list: WordEntry[] = ["store", "sale", "size", "tie", "sale"].map((en, index) => ({
      id: String(index),
      en,
      ru: en,
      pos: "сущ.",
    }));
    const options = buildChoices(list[0], list, () => 0);
    expect(options).toContain("store");
    expect(options.filter((option) => foldAnswer(option) === "sale")).toHaveLength(1);
    expect(new Set(options.map(foldAnswer)).size).toBe(options.length);
    expect(options.length).toBeLessThanOrEqual(4);
  });
});
