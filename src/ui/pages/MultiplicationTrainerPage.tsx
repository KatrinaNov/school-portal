import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { reachGoal } from "../../analytics";
import { findTrainer } from "../../content/catalog";
import { paths } from "../../content/paths";
import { Kometka } from "../components/Kometka";
import { Crumbs } from "../components/Crumbs";
import { Seo } from "../seo/Seo";
import { ProgressCard } from "./ProgressCard";
import {
  DEFAULT_TRAINER_SETTINGS,
  DURATION_OPTIONS_MS,
  FACTOR_OPTIONS,
  QUESTION_TIME_OPTIONS_MS,
  applyCorrect,
  applyWrong,
  correctAnswer,
  loadRecord,
  nextProblem,
  problemLabel,
  problemPrompt,
  removeRetry,
  saveRecord,
  shouldAutoCheck,
  shouldPauseAfterAnswer,
  upsertError,
  upsertRetry,
  type MultiplicationProblem,
  type StopMode,
  type TrainerError,
  type TrainerSettings,
} from "../../services/trainers/multiplication";
import { addXp, getProgressSnapshot, type ProgressSnapshot } from "../../services/trainers/progress";

type Phase = "setup" | "countdown" | "running" | "paused" | "finished";

type Feedback = {
  kind: "correct" | "wrong" | "reveal" | "timeout";
  text: string;
};

function formatMs(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m > 0 ? `${m}:${String(s).padStart(2, "0")}` : `${s}с`;
}

function CheatSheet() {
  const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const [active, setActive] = useState<{ a: number; b: number } | null>(null);

  return (
    <section className="trainer-cheatsheet" aria-label="Шпаргалка по таблице умножения">
      <h2>Шпаргалка</h2>
      <p className="trainer-hint">Нажмите на ячейку, чтобы увидеть пример.</p>
      {active ? (
        <p className="trainer-cheatsheet-example" aria-live="polite">
          {active.a} × {active.b} = {active.a * active.b}
        </p>
      ) : null}
      <div className="trainer-table-wrap">
        <table className="trainer-table">
          <thead>
            <tr>
              <th>×</th>
              {nums.map((n) => (
                <th key={n}>{n}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {nums.map((a) => (
              <tr key={a}>
                <th>{a}</th>
                {nums.map((b) => (
                  <td key={`${a}-${b}`}>
                    <button
                      type="button"
                      className={
                        active && active.a === a && active.b === b
                          ? "trainer-table-cell trainer-table-cell--active"
                          : "trainer-table-cell"
                      }
                      onClick={() => setActive({ a, b })}
                    >
                      {a * b}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function Component() {
  const [settings, setSettings] = useState<TrainerSettings>(DEFAULT_TRAINER_SETTINGS);
  const [phase, setPhase] = useState<Phase>("setup");
  const [problem, setProblem] = useState<MultiplicationProblem>(() => nextProblem([], null, [], DEFAULT_TRAINER_SETTINGS));
  const [input, setInput] = useState("");
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [multiplier, setMultiplier] = useState(1);
  const [record, setRecord] = useState(() => loadRecord());
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [errors, setErrors] = useState<TrainerError[]>([]);
  const [retryQueue, setRetryQueue] = useState<MultiplicationProblem[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [sessionLeftMs, setSessionLeftMs] = useState(settings.durationMs);
  const [questionLeftMs, setQuestionLeftMs] = useState<number | null>(settings.questionTimeMs);
  const [lastPauseReason, setLastPauseReason] = useState<Feedback | null>(null);
  const [countdownValue, setCountdownValue] = useState(3);
  const [progress, setProgress] = useState<ProgressSnapshot>(() => getProgressSnapshot());
  const playRef = useRef<HTMLElement | null>(null);

  const answeringLock = useRef(false);
  const sessionOpen = useRef(false);
  const answeredRef = useRef(0);
  const correctRef = useRef(0);
  const sessionEndAt = useRef(0);
  const questionEndAt = useRef<number | null>(null);
  const problemRef = useRef(problem);
  const retryQueueRef = useRef(retryQueue);
  const scoreRef = useRef(score);
  const multiplierRef = useRef(multiplier);
  const settingsRef = useRef(settings);
  const phaseRef = useRef(phase);

  problemRef.current = problem;
  retryQueueRef.current = retryQueue;
  scoreRef.current = score;
  multiplierRef.current = multiplier;
  settingsRef.current = settings;
  phaseRef.current = phase;

  const answer = useMemo(() => correctAnswer(problem), [problem]);

  const sessionProgress =
    phase === "setup" || phase === "finished" || phase === "countdown"
      ? 1
      : Math.max(0, Math.min(1, sessionLeftMs / settings.durationMs));

  const questionProgress =
    settings.questionTimeMs == null || questionLeftMs == null
      ? 1
      : Math.max(0, Math.min(1, questionLeftMs / settings.questionTimeMs));

  const goNextProblem = useCallback(() => {
    const next = nextProblem(
      retryQueueRef.current,
      problemRef.current,
      settingsRef.current.factors,
      settingsRef.current
    );
    setProblem(next);
    setInput("");
    setFeedback(null);
    answeringLock.current = false;
    if (settingsRef.current.questionTimeMs != null) {
      questionEndAt.current = performance.now() + settingsRef.current.questionTimeMs;
      setQuestionLeftMs(settingsRef.current.questionTimeMs);
    } else {
      questionEndAt.current = null;
      setQuestionLeftMs(null);
    }
  }, []);

  const finishSession = useCallback(() => {
    setPhase("finished");
    answeringLock.current = false;
    if (sessionOpen.current) {
      sessionOpen.current = false;
      reachGoal("trainer_finish", {
        trainer: "multiplication",
        answered: answeredRef.current,
        correct: correctRef.current,
      });
    }
    const prevRecord = record;
    const nextRecord = saveRecord(scoreRef.current);
    setIsNewRecord(scoreRef.current > prevRecord && scoreRef.current > 0);
    setRecord(nextRecord);
    setFeedback(null);
  }, [record]);

  const pauseSessionClock = useCallback(() => {
    const left = Math.max(0, sessionEndAt.current - performance.now());
    setSessionLeftMs(left);
  }, []);

  const resolveAnswer = useCallback(
    (raw: string, opts: { revealed?: boolean; timedOut?: boolean } = {}) => {
      if (answeringLock.current || phaseRef.current !== "running") return;
      answeringLock.current = true;

      const current = problemRef.current;
      const correct = correctAnswer(current);
      const given = raw.trim();
      const isCorrect = !opts.revealed && !opts.timedOut && given !== "" && Number(given) === correct;

      let fb: Feedback;
      if (isCorrect) {
        const applied = applyCorrect(scoreRef.current, multiplierRef.current);
        setScore(applied.score);
        setMultiplier(applied.multiplier);
        setCorrectCount((c) => c + 1);
        setRetryQueue((list) => removeRetry(list, current));
        setProgress(addXp(applied.pointsEarned));
        fb = { kind: "correct", text: `Верно! +${applied.pointsEarned}` };
      } else {
        setMultiplier(applyWrong(multiplierRef.current).multiplier);
        setErrors((list) => upsertError(list, current, given || (opts.timedOut ? "время" : "?")));
        setRetryQueue((list) => upsertRetry(list, current));
        if (opts.timedOut) {
          fb = { kind: "timeout", text: `Время! Правильно: ${correct}` };
        } else if (opts.revealed) {
          fb = { kind: "reveal", text: `Ответ: ${correct}` };
        } else {
          fb = { kind: "wrong", text: `Неверно. Правильно: ${correct}` };
        }
      }

      setFeedback(fb);
      answeredRef.current += 1;
      if (isCorrect) correctRef.current += 1;
      setAnsweredCount((n) => n + 1);

      if (shouldPauseAfterAnswer(settingsRef.current.stopMode, isCorrect)) {
        pauseSessionClock();
        setLastPauseReason(fb);
        setPhase("paused");
        return;
      }

      window.setTimeout(() => {
        if (phaseRef.current !== "running") return;
        if (performance.now() >= sessionEndAt.current) {
          finishSession();
          return;
        }
        goNextProblem();
      }, isCorrect ? 350 : 900);
    },
    [finishSession, goNextProblem, pauseSessionClock]
  );

  const appendDigit = useCallback(
    (digit: string) => {
      if (phase !== "running" || answeringLock.current) return;
      setInput((prev) => {
        const next = `${prev}${digit}`.replace(/^0+(?=\d)/, "");
        if (next.length > 4) return prev;
        if (shouldAutoCheck(next, answer)) {
          queueMicrotask(() => resolveAnswer(next));
        }
        return next;
      });
    },
    [answer, phase, resolveAnswer]
  );

  const backspace = useCallback(() => {
    if (phase !== "running" || answeringLock.current) return;
    setInput((prev) => prev.slice(0, -1));
  }, [phase]);

  const reveal = useCallback(() => {
    resolveAnswer(input, { revealed: true });
  }, [input, resolveAnswer]);

  const beginTimedSession = useCallback(() => {
    const cfg = settingsRef.current;
    sessionEndAt.current = performance.now() + cfg.durationMs;
    setSessionLeftMs(cfg.durationMs);
    if (cfg.questionTimeMs != null) {
      questionEndAt.current = performance.now() + cfg.questionTimeMs;
      setQuestionLeftMs(cfg.questionTimeMs);
    } else {
      questionEndAt.current = null;
      setQuestionLeftMs(null);
    }
    answeringLock.current = false;
    if (!sessionOpen.current) {
      sessionOpen.current = true;
      reachGoal("trainer_start", {
        trainer: "multiplication",
        duration: Math.round(settingsRef.current.durationMs / 1000),
      });
    }
    setPhase("running");
  }, []);

  const startSession = useCallback(() => {
    answeringLock.current = true;
    setScore(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    answeredRef.current = 0;
    correctRef.current = 0;
    sessionOpen.current = false;
    setMultiplier(1);
    setErrors([]);
    setRetryQueue([]);
    setIsNewRecord(false);
    setFeedback(null);
    setLastPauseReason(null);
    setInput("");
    const first = nextProblem([], null, settings.factors, settings);
    setProblem(first);
    setSessionLeftMs(settings.durationMs);
    setQuestionLeftMs(settings.questionTimeMs);
    setCountdownValue(3);
    setPhase("countdown");
  }, [settings]);

  useEffect(() => {
    if (phase !== "countdown") return;

    const frame = window.requestAnimationFrame(() => {
      playRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    setCountdownValue(3);
    const timers = [2, 1].map((value, index) =>
      window.setTimeout(() => setCountdownValue(value), (index + 1) * 1000)
    );
    const startTimer = window.setTimeout(() => {
      beginTimedSession();
    }, 3000);

    return () => {
      window.cancelAnimationFrame(frame);
      timers.forEach((id) => window.clearTimeout(id));
      window.clearTimeout(startTimer);
    };
  }, [phase, beginTimedSession]);

  const inputRef = useRef(input);
  inputRef.current = input;

  useEffect(() => {
    if (phase !== "running") return;

    let raf = 0;
    const tick = () => {
      const now = performance.now();
      const leftSession = Math.max(0, sessionEndAt.current - now);
      setSessionLeftMs(leftSession);

      if (leftSession <= 0) {
        finishSession();
        return;
      }

      if (questionEndAt.current != null) {
        const leftQ = Math.max(0, questionEndAt.current - now);
        setQuestionLeftMs(leftQ);
        if (leftQ <= 0 && !answeringLock.current) {
          resolveAnswer(inputRef.current, { timedOut: true });
          return;
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, finishSession, resolveAnswer]);

  const continueAfterPause = useCallback(() => {
    if (sessionLeftMs <= 0) {
      finishSession();
      return;
    }
    sessionEndAt.current = performance.now() + sessionLeftMs;
    setPhase("running");
    goNextProblem();
  }, [finishSession, goNextProblem, sessionLeftMs]);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase === "paused") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          continueAfterPause();
        }
        return;
      }
      if (phase !== "running") return;

      if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        appendDigit(e.key);
        return;
      }
      if (e.key === "Backspace") {
        e.preventDefault();
        backspace();
        return;
      }
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (e.key === " " || input === "") {
          reveal();
        } else {
          resolveAnswer(input);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, appendDigit, backspace, reveal, resolveAnswer, input, continueAfterPause]);

  const trainer = findTrainer("multiplication");
  const crumbs = [
    { name: "Главная", path: paths.home() },
    { name: "Тренажёры", path: paths.trainers() },
    { name: trainer.name, path: paths.trainer(trainer) },
  ];

  return (
    <div className="container page trainer">
      <Seo
        title="Таблица умножения"
        description="Тренажёр таблицы умножения и деления: примеры от 1×1 до 10×10 на время, повтор ошибок и ранг за опыт."
        path={paths.trainer(trainer)}
        crumbs={crumbs}
      />
      <Crumbs items={crumbs} />
      <div className="trainer-top">
        <div>
          <p className="trainer-eyebrow">Тренажёр</p>
          <h1>Таблица умножения</h1>
        </div>
        <Link to={paths.trainers()} className="btn btn--secondary">
          К тренажёрам
        </Link>
      </div>

      <p className="trainer-hint">Цифры на клавиатуре вводят ответ. Пробел показывает ответ.</p>

      <div className="trainer-stats" aria-label="Статистика тренировки">
        <div className="trainer-stat">
          <span className="trainer-stat-label">Очки</span>
          <strong>{score}</strong>
        </div>
        <div className="trainer-stat">
          <span className="trainer-stat-label">Верно</span>
          <strong>{correctCount}</strong>
        </div>
        <div className="trainer-stat">
          <span className="trainer-stat-label">Множитель</span>
          <strong>X{multiplier}</strong>
        </div>
        <div className="trainer-stat">
          <span className="trainer-stat-label">Рекорд</span>
          <strong>{record}</strong>
        </div>
      </div>
      <p className="trainer-score-hint">
        Очки: <strong>10 × множитель</strong> за верный ответ. Серия верных поднимает множитель до{" "}
        <strong>X10</strong>. Ошибка сбрасывает на <strong>X1</strong>. Эти же очки идут в опыт ранга.
      </p>

      <ProgressCard progress={progress} />

      {phase === "setup" && (
        <section className="trainer-panel">
          <h2>Настройки</h2>

          <label className="trainer-check">
            <input
              type="checkbox"
              checked={settings.showKeyboard}
              onChange={(e) => setSettings((s) => ({ ...s, showKeyboard: e.target.checked }))}
            />
            Показать клавиатуру
          </label>

          <fieldset className="trainer-fieldset">
            <legend>Умножение на</legend>
            <p className="trainer-hint">Можно выбрать несколько. Если ничего не выбрано, берётся вся таблица.</p>
            <div className="trainer-chips">
              {FACTOR_OPTIONS.map((n) => {
                const checked = settings.factors.includes(n);
                return (
                  <label key={n} className={checked ? "trainer-chip trainer-chip--active" : "trainer-chip"}>
                    <input
                      type="checkbox"
                      className="trainer-chip-input"
                      checked={checked}
                      onChange={() =>
                        setSettings((s) => ({
                          ...s,
                          factors: checked
                            ? s.factors.filter((f) => f !== n)
                            : [...s.factors, n].sort((a, b) => a - b),
                        }))
                      }
                    />
                    На {n}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="trainer-fieldset">
            <legend>Деление</legend>
            <p className="trainer-hint">
              Делимое — из таблицы умножения на выбранные числа. Если ничего не выбрано, берётся вся таблица.
            </p>
            <label className="trainer-check">
              <input
                type="checkbox"
                checked={settings.divisionOnly || settings.division}
                disabled={settings.divisionOnly}
                onChange={(e) => setSettings((s) => ({ ...s, division: e.target.checked }))}
              />
              Добавить примеры на деление
            </label>
            <label className="trainer-check">
              <input
                type="checkbox"
                checked={settings.divisionOnly}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    divisionOnly: e.target.checked,
                    division: e.target.checked ? false : s.division,
                  }))
                }
              />
              Только примеры на деление
            </label>
          </fieldset>

          <fieldset className="trainer-fieldset">
            <legend>Остановка</legend>
            {(
              [
                ["never", "Никогда"],
                ["on_error", "На ошибке"],
                ["always", "Всегда"],
              ] as Array<[StopMode, string]>
            ).map(([value, label]) => (
              <label key={value} className="trainer-radio">
                <input
                  type="radio"
                  name="stopMode"
                  checked={settings.stopMode === value}
                  onChange={() => setSettings((s) => ({ ...s, stopMode: value }))}
                />
                {label}
              </label>
            ))}
          </fieldset>

          <fieldset className="trainer-fieldset">
            <legend>Длительность тренировки</legend>
            <div className="trainer-chips">
              {DURATION_OPTIONS_MS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  className={
                    settings.durationMs === opt.ms
                      ? "trainer-chip trainer-chip--active"
                      : "trainer-chip"
                  }
                  onClick={() => setSettings((s) => ({ ...s, durationMs: opt.ms }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="trainer-fieldset">
            <legend>Времени на один вопрос</legend>
            <div className="trainer-chips">
              {QUESTION_TIME_OPTIONS_MS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  className={
                    settings.questionTimeMs === opt.ms
                      ? "trainer-chip trainer-chip--active"
                      : "trainer-chip"
                  }
                  onClick={() => setSettings((s) => ({ ...s, questionTimeMs: opt.ms }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          <button type="button" className="btn btn--star" onClick={startSession}>
            Начать тренировку
          </button>
        </section>
      )}

      {(phase === "countdown" || phase === "running" || phase === "paused") && (
        <section
          ref={playRef}
          className={
            phase === "countdown" ? "trainer-play trainer-play--countdown" : "trainer-play"
          }
          aria-live="polite"
        >
          <div className="trainer-timers" aria-hidden={phase === "countdown"}>
            <div className="trainer-timer trainer-timer--question">
              <div className="trainer-timer-label">
                На вопрос
                <span>
                  {settings.questionTimeMs == null
                    ? "∞"
                    : formatMs(questionLeftMs ?? settings.questionTimeMs)}
                </span>
              </div>
              <div className="trainer-timer-track">
                <div
                  className="trainer-timer-fill trainer-timer-fill--question"
                  style={{ transform: `scaleX(${questionProgress})` }}
                />
              </div>
            </div>
            <div className="trainer-timer trainer-timer--session">
              <div className="trainer-timer-label">
                Тренировка
                <span>{formatMs(sessionLeftMs)}</span>
              </div>
              <div className="trainer-timer-track">
                <div
                  className="trainer-timer-fill trainer-timer-fill--session"
                  style={{ transform: `scaleX(${sessionProgress})` }}
                />
              </div>
            </div>
          </div>

          <div className="trainer-problem">
            <span>{problemPrompt(problem)}</span>
            <span className="trainer-answer">{input || " "}</span>
          </div>

          {phase === "countdown" ? (
            <p className="trainer-feedback trainer-feedback--idle">Приготовьтесь…</p>
          ) : feedback ? (
            <p
              className={
                feedback.kind === "correct"
                  ? "trainer-feedback trainer-feedback--ok"
                  : "trainer-feedback trainer-feedback--bad"
              }
            >
              {feedback.text}
            </p>
          ) : (
            <p className="trainer-feedback trainer-feedback--idle">Введите ответ</p>
          )}

          {phase === "paused" ? (
            <div className="trainer-pause">
              {lastPauseReason ? <p>{lastPauseReason.text}</p> : null}
              <button type="button" className="btn" onClick={continueAfterPause}>
                Дальше
              </button>
            </div>
          ) : null}

          {settings.showKeyboard && (phase === "running" || phase === "countdown") ? (
            <div
              className="trainer-pad"
              role="group"
              aria-label="Цифровая клавиатура"
              aria-hidden={phase === "countdown"}
            >
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                <button
                  key={d}
                  type="button"
                  className="trainer-pad-key"
                  disabled={phase === "countdown"}
                  onClick={() => appendDigit(d)}
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                className="trainer-pad-key trainer-pad-key--action"
                disabled={phase === "countdown"}
                onClick={reveal}
              >
                Не знаю
              </button>
              <button
                type="button"
                className="trainer-pad-key"
                disabled={phase === "countdown"}
                onClick={() => appendDigit("0")}
              >
                0
              </button>
              <button
                type="button"
                className="trainer-pad-key trainer-pad-key--action"
                disabled={phase === "countdown"}
                onClick={backspace}
              >
                ⌫
              </button>
            </div>
          ) : null}

          <button
            type="button"
            className="btn btn--secondary trainer-end-btn"
            disabled={phase === "countdown"}
            onClick={finishSession}
          >
            Завершить
          </button>

          {phase === "countdown" ? (
            <div className="trainer-countdown-overlay" aria-live="assertive" aria-atomic="true">
              <div key={countdownValue} className="trainer-countdown-number">
                {countdownValue}
              </div>
            </div>
          ) : null}
        </section>
      )}

      {phase === "finished" && (
        <section className="trainer-panel trainer-result">
          <div className="trainer-result-head">
            <Kometka
              width={140}
              mood={isNewRecord || (answeredCount > 0 && correctCount / answeredCount >= 0.7) ? "celebrating" : "encouraging"}
              alt={isNewRecord ? "Кометка празднует рекорд" : "Кометка после тренировки"}
            />
            <h2>Статистика тренировки</h2>
          </div>
          {isNewRecord ? <p className="trainer-record-banner">Новый рекорд!</p> : null}
          <ul className="trainer-result-list">
            <li>
              Очки: <strong>{score}</strong>
            </li>
            <li>
              Верных ответов: <strong>{correctCount}</strong> из {answeredCount}
            </li>
            <li>
              Рекорд: <strong>{record}</strong>
            </li>
            <li>
              Ошибок: <strong>{errors.length}</strong>
            </li>
          </ul>
          <div className="btn-row">
            <button type="button" className="btn btn--star" onClick={startSession}>
              Новая тренировка
            </button>
            <button type="button" className="btn btn--secondary" onClick={() => setPhase("setup")}>
              Настройки
            </button>
          </div>
        </section>
      )}

      <section className="trainer-errors" aria-label="Ошибки">
        <h2>Ошибки</h2>
        {errors.length === 0 ? (
          <p className="trainer-hint">Здесь появятся ошибки, допущенные во время тренировки.</p>
        ) : (
          <ul className="trainer-error-list">
            {errors.map((e) => (
              <li key={`${e.kind}:${e.a}x${e.b}`}>
                <span>
                  {problemLabel(e)} = {e.correct}
                </span>
                <span className="trainer-error-given">было: {e.given}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <CheatSheet />
    </div>
  );
}
