import { describe, expect, test } from "vitest";
import { legacyTarget, mapLegacyHash, mapLegacyPath } from "./legacyRedirect";

describe("mapLegacyHash", () => {
  test("ignores non-hash-router hashes", () => {
    expect(mapLegacyHash("")).toBeNull();
    expect(mapLegacyHash("#section")).toBeNull();
  });

  test("maps class, subject, topic and quiz routes", () => {
    expect(mapLegacyHash("#/class/6")).toBe("/6-klass/");
    expect(mapLegacyHash("#/class/6/history")).toBe("/6-klass/istoriya/");
    expect(mapLegacyHash("#/class/6/history/paragraph/19")).toBe("/6-klass/istoriya/temy/19/");
    expect(mapLegacyHash("#/class/6/historybel/quiz/quiz-17")).toBe("/6-klass/istoriya-belarusi/testy/quiz-17/");
  });

  test("maps the general group and the multiplication trainer", () => {
    expect(mapLegacyHash("#/class/0/minecraft")).toBe("/dlya-vseh/minecraft/");
    expect(mapLegacyHash("#/class/2/math/trainer/multiplication")).toBe("/trenazhery/tablica-umnozheniya/");
  });

  test("maps old pathnames and ignores the new ones", () => {
    expect(mapLegacyPath("/class/6/history/quiz/quiz-19")).toBe("/6-klass/istoriya/testy/quiz-19/");
    expect(mapLegacyPath("/class/2/math/trainer/multiplication/")).toBe("/trenazhery/tablica-umnozheniya/");
    expect(mapLegacyPath("/me")).toBe("/");
    expect(mapLegacyPath("/6-klass/istoriya/")).toBeNull();
  });

  test("reads the hash first and strips the site base from the pathname", () => {
    expect(legacyTarget("/school-portal/", "#/class/2/math", "/school-portal/")).toBe("/2-klass/matematika/");
    expect(legacyTarget("/school-portal/class/0/minecraft", "", "/school-portal/")).toBe("/dlya-vseh/minecraft/");
    expect(legacyTarget("/school-portal/6-klass/", "", "/school-portal/")).toBeNull();
  });

  test("sends removed and unknown routes home", () => {
    expect(mapLegacyHash("#/me")).toBe("/");
    expect(mapLegacyHash("#/admin")).toBe("/");
    expect(mapLegacyHash("#/class/42")).toBe("/");
    expect(mapLegacyHash("#/class/6/chemistry")).toBe("/6-klass/");
  });
});
