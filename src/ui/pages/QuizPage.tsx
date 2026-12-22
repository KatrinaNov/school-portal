import { useEffect, useRef, useState } from "react";
import { Link, useLoaderData, useParams } from "react-router-dom";
import { reachGoal } from "../../analytics";
import { findGroup, findSubject } from "../../content/catalog";
import { mediaUrl } from "../../content/media";
import type { QuizPageData } from "../../content/pageData";
import { paths } from "../../content/paths";
import {
  correctAnswerText,
  givenAnswerText,
  isComplete,
  isSupported,
  matchOrder,
  optionText,
  validateAnswer,
  type Answer,
} from "../../content/quizCheck";
import type { Quiz, QuizQuestion } from "../../content/types";
import { absoluteUrl } from "../../core/site";
import { Crumbs } from "../components/Crumbs";
import { Kometka } from "../components/Kometka";
import { Comet } from "../components/Sky";
import { plural } from "../format";
import { Seo } from "../seo/Seo";
import { BatchQuiz } from "./BatchQuiz";
import { Component as NotFound } from "./NotFoundPage";

const LETTERS = "АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩ";

function bestKey(groupId: string, subjectId: string, quizId: string) {
  return `quiz-best:${groupId}/${subjectId}/${quizId}`;
}

function readBest(key: string): number {
  try {
    const n = Number(localStorage.getItem(key));
    return Number.isFinite(n) && n > 0 ? Math.min(100, Math.floor(n)) : 0;
  } catch {
    return 0;
  }
}

function questionText(q: QuizQuestion): string {
  const text = (q as { q?: unknown }).q;
  return typeof text === "string" ? text : "";
}

function questionImage(q: QuizQuestion): string {
  const image = (q as { image?: unknown }).image;
  return typeof image === "string" ? image : "";
}

type Graded = { q: QuizQuestion; answer: Answer | undefined; ok: boolean };

export function Component() {
  const { groupSlug, subjectSlug } = useParams();
  const group = findGroup(groupSlug);
  const subject = findSubject(group, subjectSlug);
  const data = useLoaderData() as QuizPageData | null;
  if (!group || !subject || !data) return <NotFound />;
  if (data.quiz.flow === "batch") return <BatchQuiz group={group} subject={subject} data={data} />;
  return <QuizTake groupId={group.id} subjectId={subject.id} groupSlug={group.slug} subjectSlug={subject.slug} data={data} />;
}

function QuizTake({
  groupId,
  subjectId,
  groupSlug,
  subjectSlug,
  data,
}: {
  groupId: string;
  subjectId: string;
  groupSlug: string;
  subjectSlug: string;
  data: QuizPageData;
}) {
  const group = findGroup(groupSlug)!;
  const subject = findSubject(group, subjectSlug)!;
  const quiz = data.quiz;
  const questions = quiz.questions.filter(isSupported);
  const key = bestKey(group.id, subject.id, quiz.id);

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [mode, setMode] = useState<"take" | "result">("take");
  const [graded, setGraded] = useState<Graded[] | null>(null);
  const [best, setBest] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    setBest(readBest(key));
  }, [key]);

  const path = paths.quiz(group, subject, quiz.id);
  const crumbs = [
    { name: "Главная", path: paths.home() },
    { name: group.name, path: paths.group(group) },
    { name: subject.name, path: paths.subject(group, subject) },
    ...(data.topic ? [{ name: data.topic.title, path: paths.topic(group, subject, data.topic.id) }] : []),
    { name: quiz.title, path },
  ];
  const isClass = group.kind === "class";
  const description = isClass
    ? `Тест «${quiz.title}» по предмету «${subject.name}», ${group.label} класс: ${questions.length} ${plural(questions.length, "вопрос", "вопроса", "вопросов")}.`
    : `Тест «${quiz.title}»: ${questions.length} ${plural(questions.length, "вопрос", "вопроса", "вопросов")}.`;

  const noteStart = () => {
    if (started.current) return;
    started.current = true;
    reachGoal("quiz_start", { quiz: quiz.id });
  };

  const setAnswer = (index: number, answer: Answer) => {
    noteStart();
    setAnswers((prev) => {
      const next = prev.slice();
      next[index] = answer;
      return next;
    });
  };

  const finish = () => {
    const rows = questions.map((q, i) => ({ q, answer: answers[i], ok: validateAnswer(q, answers[i]) }));
    const correct = rows.filter((r) => r.ok).length;
    const percent = rows.length ? Math.round((correct / rows.length) * 100) : 0;
    setGraded(rows);
    setMode("result");
    const stored = readBest(key);
    const nextBest = Math.max(stored, percent);
    if (nextBest > stored) {
      try {
        localStorage.setItem(key, String(nextBest));
      } catch {
        /* ignore quota */
      }
    }
    setBest(nextBest);
    reachGoal("quiz_finish", { quiz: quiz.id, score: percent });
  };

  const retry = () => {
    started.current = false;
    setAnswers([]);
    setGraded(null);
    setStep(0);
    setMode("take");
  };

  const q = questions[step];
  const current = answers[step];
  const percent = graded ? Math.round((graded.filter((r) => r.ok).length / graded.length) * 100) : 0;

  return (
    <div className={mode === "take" && questions.length > 0 ? "container page quiz-sheet" : "container page"}>
      <Seo
        title={quiz.title}
        description={description}
        path={path}
        crumbs={crumbs}
        jsonLd={quizJsonLd(quiz, questions, absoluteUrl(path), isClass ? `${group.label} класс` : undefined, subject.name)}
      />
      <Crumbs items={crumbs} />
      <header className="page-head">
        <h1>{quiz.title}</h1>
        {data.topic ? (
          <p className="lead">
            Тема: <Link to={paths.topic(group, subject, data.topic.id)}>{data.topic.title}</Link>
          </p>
        ) : null}
      </header>

      {questions.length === 0 ? (
        <div className="state">
          <p>В этом тесте пока нет вопросов.</p>
          <Link className="btn btn--secondary" to={paths.subject(group, subject)}>
            К предмету
          </Link>
        </div>
      ) : mode === "result" && graded ? (
        <Result
          percent={percent}
          correct={graded.filter((r) => r.ok).length}
          total={graded.length}
          best={best}
          rows={graded}
          onRetry={retry}
          backTo={paths.subject(group, subject)}
        />
      ) : (
        <div className="quiz">
          <div className="quiz-progress">
            <Link className="quiz-back" to={paths.subject(group, subject)}>
              К предмету
            </Link>
            <span>
              {step + 1} из {questions.length}
            </span>
            <div className="quiz-progress-track" aria-hidden="true">
              <div className="quiz-progress-fill" style={{ width: `${((step + 1) / questions.length) * 100}%` }} />
            </div>
          </div>
          <div className="quiz-card">
            <h2 className="quiz-question">{questionText(q)}</h2>
            <QuestionImage group={group} subject={subject} q={q} />
            <p className="quiz-hint">{hint(q)}</p>
            <QuestionBody q={q} answer={current} onChange={(a) => setAnswer(step, a)} />
            <div className="quiz-nav">
              {step > 0 ? (
                <button type="button" className="btn btn--secondary" onClick={() => setStep((s) => s - 1)}>
                  Назад
                </button>
              ) : null}
              {step === questions.length - 1 ? (
                <button type="button" className="btn" onClick={finish} disabled={!isComplete(q, current)}>
                  Проверить
                </button>
              ) : (
                <button
                  type="button"
                  className="btn"
                  onClick={() => setStep((s) => s + 1)}
                  disabled={!isComplete(q, current)}
                >
                  Дальше
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function hint(q: QuizQuestion): string {
  if (q.type === "multiple_choice") return "Можно выбрать несколько ответов.";
  if (q.type === "fill_words") return "Впиши пропущенные слова по порядку.";
  if (q.type === "match") return "Подбери пару для каждой строки.";
  if (q.type === "input") return "Напиши ответ своими словами. Регистр не важен.";
  return "Выбери один ответ.";
}

function QuestionImage({
  group,
  subject,
  q,
}: {
  group: NonNullable<ReturnType<typeof findGroup>>;
  subject: NonNullable<ReturnType<typeof findSubject>>;
  q: QuizQuestion;
}) {
  const src = mediaUrl(group, subject, questionImage(q));
  if (!src) return null;
  return <img className="quiz-q-image" src={src} alt="" />;
}

function QuestionBody({ q, answer, onChange }: { q: QuizQuestion; answer?: Answer; onChange: (a: Answer) => void }) {
  if (q.type === "choice" || q.type === "multiple_choice") {
    const opts = Array.isArray(q.a) ? q.a : [];
    return (
      <div className="answers" role={q.type === "choice" ? "group" : undefined} aria-label="Варианты ответа">
        {opts.map((opt, i) => {
          const selected = q.type === "choice" ? answer?.type === "choice" && answer.index === i : false;
          if (q.type === "choice") {
            return (
              <button
                key={i}
                type="button"
                className="answer"
                aria-pressed={selected}
                onClick={() => onChange({ type: "choice", index: i })}
              >
                <span className="answer-mark" aria-hidden="true">
                  {LETTERS[i] ?? i + 1}
                </span>
                {optionText(opt)}
              </button>
            );
          }
          const checked = answer?.type === "multiple_choice" && answer.indices.includes(i);
          return (
            <label key={i} className="answer">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => {
                  const cur = answer?.type === "multiple_choice" ? answer.indices : [];
                  const next = new Set(cur);
                  if (e.target.checked) next.add(i);
                  else next.delete(i);
                  onChange({ type: "multiple_choice", indices: [...next] });
                }}
              />
              {optionText(opt)}
            </label>
          );
        })}
      </div>
    );
  }

  if (q.type === "input") {
    return (
      <input
        className="field"
        type="text"
        value={answer?.type === "input" ? answer.value : ""}
        aria-label="Ответ"
        autoComplete="off"
        onChange={(e) => onChange({ type: "input", value: e.target.value })}
      />
    );
  }

  if (q.type === "fill_words") {
    const expected = Array.isArray(q.answers) ? q.answers : [];
    const values = answer?.type === "fill_words" ? answer.values : [];
    return (
      <div className="fill-words">
        {expected.map((_, i) => (
          <input
            key={i}
            className="field"
            type="text"
            aria-label={`Пропуск ${i + 1}`}
            autoComplete="off"
            value={values[i] ?? ""}
            onChange={(e) => {
              const next = expected.map((__, j) => (answer?.type === "fill_words" ? (answer.values[j] ?? "") : ""));
              next[i] = e.target.value;
              onChange({ type: "fill_words", values: next });
            }}
          />
        ))}
      </div>
    );
  }

  if (q.type === "match") {
    const order = matchOrder(q);
    const pairs: Array<[string, string]> = (q as { pairs?: Array<[string, string]> }).pairs ?? [];
    const selected = answer?.type === "match" ? answer.selected : pairs.map(() => -1);
    return (
      <ol className="match-list">
        {pairs.map(([left], leftIdx) => (
          <li key={left} className="match-row">
            <label htmlFor={`match-${leftIdx}`}>{left}</label>
            <select
              id={`match-${leftIdx}`}
              className="field"
              value={selected[leftIdx] ?? -1}
              onChange={(e) => {
                const next = pairs.map((_, i) => selected[i] ?? -1);
                next[leftIdx] = Number(e.target.value);
                onChange({ type: "match", selected: next });
              }}
            >
              <option value={-1}>Выбери пару</option>
              {order.map((pairIdx, pos) => (
                <option key={pairIdx} value={pos}>
                  {pairs[pairIdx][1]}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ol>
    );
  }

  return null;
}

function Result({
  percent,
  correct,
  total,
  best,
  rows,
  onRetry,
  backTo,
}: {
  percent: number;
  correct: number;
  total: number;
  best: number;
  rows: Graded[];
  onRetry: () => void;
  backTo: string;
}) {
  const line =
    percent === 100
      ? "Все ответы верные. Кометка аплодирует."
      : percent >= 70
        ? "Хороший результат. Можно закрепить ещё одним проходом."
        : "Есть над чем поработать. Ниже разбор каждого вопроса.";
  const freshBest = percent > 0 && percent === best;

  return (
    <>
      <div className="quiz-result">
        <div className="quiz-result-art">
          <Comet className="quiz-comet sky-draw" />
          <Kometka
            width={180}
            mood={percent >= 70 ? "celebrating" : "encouraging"}
            alt={percent >= 70 ? "Кометка празднует результат" : "Кометка подбадривает"}
          />
        </div>
        <div>
          <p className="quiz-score">
            {correct} из {total}
          </p>
          {freshBest ? <p className="quiz-best">Лучший результат: {best}%</p> : best > percent ? <p>Лучший результат: {best}%</p> : null}
          <p>{line}</p>
          <div className="btn-row">
            <button type="button" className="btn" onClick={onRetry}>
              Пройти ещё раз
            </button>
            <Link className="btn btn--secondary" to={backTo}>
              К предмету
            </Link>
          </div>
        </div>
      </div>
      <section className="review" aria-labelledby="review-title">
        <h2 id="review-title">Разбор</h2>
        <ol className="review-list">
          {rows.map((row, i) => (
            <li key={i} className="review-item" data-ok={row.ok ? "true" : "false"}>
              <span className="review-status">{row.ok ? "Верно" : "Мимо"}</span>
              <div>
                <p>{questionText(row.q)}</p>
                <p className="review-answer">Твой ответ: {givenAnswerText(row.q, row.answer)}</p>
                {row.ok ? null : <p className="review-answer">Правильно: {correctAnswerText(row.q)}</p>}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

function quizJsonLd(quiz: Quiz, questions: QuizQuestion[], url: string, level: string | undefined, about: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Quiz",
    name: quiz.title,
    url,
    about,
    isAccessibleForFree: true,
    ...(level ? { educationalLevel: level } : {}),
    hasPart: questions.map((q) => ({
      "@type": "Question",
      name: questionText(q),
      eduQuestionType:
        q.type === "multiple_choice" ? "Checkbox" : q.type === "choice" ? "Multiple choice" : "Open ended",
    })),
  };
}
