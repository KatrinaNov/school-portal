import { describe, expect, it } from "vitest";
import {
  correctAnswer,
  createRandomProblem,
  nextProblem,
  pickKind,
  problemLabel,
  problemPrompt,
  type MultiplicationProblem,
} from "./multiplication";

const multiply = (a: number, b: number): MultiplicationProblem => ({ a, b, kind: "multiply" });
const divide = (a: number, b: number): MultiplicationProblem => ({ a, b, kind: "divide" });

describe("correctAnswer", () => {
  it("multiplies for multiply problems", () => {
    expect(correctAnswer(multiply(6, 7))).toBe(42);
  });

  it("returns the second factor for divide problems (dividend ÷ divisor)", () => {
    // 6 × 7 = 42, so 42 ÷ 6 = 7
    expect(correctAnswer(divide(6, 7))).toBe(7);
    expect(correctAnswer(divide(7, 6))).toBe(6);
  });
});

describe("problemPrompt / problemLabel", () => {
  it("renders the operation matching the kind", () => {
    expect(problemPrompt(multiply(6, 7))).toBe("6 × 7 =");
    expect(problemPrompt(divide(6, 7))).toBe("42 ÷ 6 =");
    expect(problemLabel(divide(6, 7))).toBe("42 ÷ 6");
    expect(problemLabel(multiply(6, 7))).toBe("6 × 7");
  });
});

describe("pickKind", () => {
  it("is always multiply by default", () => {
    for (let i = 0; i < 20; i++) {
      expect(pickKind({ division: false, divisionOnly: false })).toBe("multiply");
    }
  });

  it("is always divide when divisionOnly is set", () => {
    for (let i = 0; i < 20; i++) {
      expect(pickKind({ division: true, divisionOnly: true })).toBe("divide");
    }
  });

  it("mixes both when division is set", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) seen.add(pickKind({ division: true, divisionOnly: false }));
    expect(seen.has("multiply")).toBe(true);
    expect(seen.has("divide")).toBe(true);
  });
});

describe("createRandomProblem", () => {
  it("tags the requested kind and stays in the 1..10 table", () => {
    for (let i = 0; i < 100; i++) {
      const p = createRandomProblem(null, [], "divide");
      expect(p.kind).toBe("divide");
      expect(p.a).toBeGreaterThanOrEqual(1);
      expect(p.a).toBeLessThanOrEqual(10);
      expect(p.b).toBeGreaterThanOrEqual(1);
      expect(p.b).toBeLessThanOrEqual(10);
    }
  });

  it("honours the factor filter for both kinds", () => {
    for (let i = 0; i < 100; i++) {
      const p = createRandomProblem(null, [7], "divide");
      expect(p.a === 7 || p.b === 7).toBe(true);
    }
  });
});

describe("nextProblem with division settings", () => {
  it("only produces division when divisionOnly is set", () => {
    for (let i = 0; i < 100; i++) {
      const p = nextProblem([], null, [], { division: false, divisionOnly: true });
      expect(p.kind).toBe("divide");
    }
  });

  it("never produces division by default", () => {
    for (let i = 0; i < 100; i++) {
      const p = nextProblem([], null, [], { division: false, divisionOnly: false });
      expect(p.kind).toBe("multiply");
    }
  });

  it("replays a stored mistake with its original kind", () => {
    const error = divide(8, 3);
    let replayed = false;
    for (let i = 0; i < 500; i++) {
      const p = nextProblem([error], null, [], { division: true, divisionOnly: false });
      if (p.kind === "divide" && p.a === 8 && p.b === 3) replayed = true;
    }
    expect(replayed).toBe(true);
  });
});
