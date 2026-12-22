import { useEffect, useRef, useState } from "react";

// Words from grade-7 trainer data, short Russian translations so pills fit on one row.
const WORD_PAIRS: Array<{ en: string; ru: string }> = [
  { en: "bald", ru: "лысый" },
  { en: "beard", ru: "борода" },
  { en: "beauty", ru: "красота" },
  { en: "fringe", ru: "чёлка" },
  { en: "pale", ru: "бледный" },
  { en: "skin", ru: "кожа" },
  { en: "eyebrow", ru: "бровь" },
  { en: "lip", ru: "губа" },
  { en: "fair", ru: "светлый" },
  { en: "elderly", ru: "пожилой" },
  { en: "moustache", ru: "усы" },
  { en: "wrinkle", ru: "морщина" },
];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Build one question round. The initial round (random = false) must be deterministic so
 * the server-rendered markup and the first client render match exactly (no hydration mismatch).
 */
function makeRound(pairIndex: number, random = true) {
  const pair = WORD_PAIRS[pairIndex % WORD_PAIRS.length];
  const pool = WORD_PAIRS.filter((p) => p.ru !== pair.ru);
  const others = (random ? shuffle(pool) : pool).slice(0, 2);
  const options = random ? shuffle([pair.ru, ...others.map((p) => p.ru)]) : [pair.ru, ...others.map((p) => p.ru)];
  return { en: pair.en, correct: pair.ru, options };
}

export function EnglishWordsSample() {
  const [pairIndex, setPairIndex] = useState(0);
  const [round, setRound] = useState(() => makeRound(0, false));
  // Show a solved example on load (matches the mockup); first click turns it into a real attempt.
  const [picked, setPicked] = useState<string | null>(round.correct);
  const [interacted, setInteracted] = useState(false);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const pick = (value: string) => {
    if (interacted && picked === round.correct) return; // solved, waiting for the next word
    setInteracted(true);
    setPicked(value);
    if (value === round.correct) {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        const nextIndex = pairIndex + 1;
        setPairIndex(nextIndex);
        setRound(makeRound(nextIndex));
        setPicked(null);
      }, 900);
    }
  };

  const showStatus = interacted && picked !== null;

  return (
    <div className="mini-demo" role="group" aria-label="Пример из тренажёра">
      <span className="mini-demo-q mini-demo-q--word">{round.en} — ?</span>
      <div className="mini-demo-options">
        {round.options.map((option) => (
          <button
            key={option}
            type="button"
            className={
              picked === option ? (option === round.correct ? "is-right" : "is-wrong") : undefined
            }
            onClick={() => pick(option)}
          >
            {option}
          </button>
        ))}
      </div>
      <p
        className="mini-demo-status"
        data-kind={showStatus ? (picked === round.correct ? "ok" : "bad") : undefined}
        aria-live="polite"
      >
        {showStatus ? (picked === round.correct ? "Верно!" : "Попробуй ещё") : ""}
      </p>
    </div>
  );
}
