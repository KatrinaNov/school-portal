import { useEffect, useRef, useState } from "react";

type Sample = { ru: string; en: string };

const WORDS: Sample[] = [
  { ru: "борода", en: "beard" },
  { ru: "веснушка", en: "freckle" },
  { ru: "красивый", en: "good-looking" },
  { ru: "дружелюбный", en: "friendly" },
  { ru: "бровь", en: "eyebrow" },
  { ru: "пожилой", en: "elderly" },
];

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

/** One live English-word example for the home page trainer card. */
export function EnglishWordsSample() {
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<{ kind: "ok" | "bad"; text: string } | null>(null);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const sample = WORDS[index];

  const check = () => {
    if (status || value.trim() === "") return;
    if (normalize(value) === normalize(sample.en)) {
      setStatus({ kind: "ok", text: "Верно!" });
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        setIndex((i) => (i + 1) % WORDS.length);
        setValue("");
        setStatus(null);
      }, 900);
    } else {
      setStatus({ kind: "bad", text: "Попробуй ещё" });
    }
  };

  return (
    <div className="mini-demo mini-demo--word" role="group" aria-label="Пример из тренажёра">
      <span className="mini-demo-q mini-demo-q--word">{sample.ru}</span>
      <form
        className="mini-demo-input"
        onSubmit={(e) => {
          e.preventDefault();
          check();
        }}
      >
        <input
          type="text"
          value={value}
          aria-label="Перевод на английский"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={status?.kind === "ok"}
          onChange={(e) => setValue(e.target.value)}
        />
        <button type="submit" disabled={status?.kind === "ok" || value.trim() === ""}>
          Проверить
        </button>
      </form>
      <p className="mini-demo-status" data-kind={status?.kind} aria-live="polite">
        {status?.text ?? ""}
      </p>
    </div>
  );
}
