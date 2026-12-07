import { useEffect, useRef, useState } from "react";

type Sample = { a: number; b: number; options: number[] };

function makeSample(a: number, b: number): Sample {
  const correct = a * b;
  const wrong = new Set<number>();
  for (const d of [a, -a, b, -b, 1, -1, 10]) {
    const v = correct + d;
    if (v > 0 && v !== correct) wrong.add(v);
    if (wrong.size === 2) break;
  }
  const options = [correct, ...wrong];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { a, b, options };
}

const FIRST: Sample = { a: 7, b: 8, options: [54, 56, 63] };

/** One live multiplication example for the home page trainer card. */
export function MultiplicationSample() {
  const [sample, setSample] = useState<Sample>(FIRST);
  const [status, setStatus] = useState<{ kind: "ok" | "bad"; text: string } | null>(null);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const pick = (value: number) => {
    if (value === sample.a * sample.b) {
      setStatus({ kind: "ok", text: "Верно!" });
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        setSample(makeSample(2 + Math.floor(Math.random() * 8), 2 + Math.floor(Math.random() * 8)));
        setStatus(null);
      }, 900);
    } else {
      setStatus({ kind: "bad", text: "Попробуй ещё" });
    }
  };

  return (
    <div className="mini-demo" role="group" aria-label="Пример из тренажёра">
      <span className="mini-demo-q">
        {sample.a} × {sample.b} = ?
      </span>
      <div className="mini-demo-options">
        {sample.options.map((o) => (
          <button key={`${sample.a}x${sample.b}-${o}`} type="button" onClick={() => pick(o)}>
            {o}
          </button>
        ))}
      </div>
      <p className="mini-demo-status" data-kind={status?.kind} aria-live="polite">
        {status?.text ?? ""}
      </p>
    </div>
  );
}
