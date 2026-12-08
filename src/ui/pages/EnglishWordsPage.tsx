import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { reachGoal } from "../../analytics";
import { CLASS_GROUPS, findGroup } from "../../content/catalog";
import { paths } from "../../content/paths";
import {
  answerMatches,
  applyAnswer,
  buildChoices,
  emptyStats,
  readStats,
  startSession,
  statsKey,
  wordsForGrade,
  type GradeStats,
  type TaskKind,
  type WordEntry,
  type WordSession,
  type WordUnit,
} from "../../services/trainers/englishWords";
import { Kometka } from "../components/Kometka";
import { Crumbs } from "../components/Crumbs";
import { Seo } from "../seo/Seo";
import { Component as NotFound } from "./NotFoundPage";

const trainerPath = "/trenazhery/anglijskie-slova/";

export function Component() {
  const { gradeSlug } = useParams();
  if (!gradeSlug) return <GradePicker />;
  const group = findGroup(gradeSlug);
  if (!group || group.kind !== "class") return <NotFound />;
  return <GradeTrainer key={group.id} gradeId={group.id} gradeSlug={group.slug} gradeName={group.name} />;
}

function GradePicker() {
  const crumbs = [
    { name: "Главная", path: paths.home() },
    { name: "Тренажёры", path: paths.trainers() },
    { name: "Английские слова", path: trainerPath },
  ];
  return (
    <div className="container page">
      <Seo
        title="Английские слова"
        description="Тренажёр английских слов по классам и юнитам. Задание на русском, ответ на английском."
        path={trainerPath}
        crumbs={crumbs}
      />
      <Crumbs items={crumbs} />
      <header className="page-head">
        <p className="trainer-eyebrow">Тренажёр</p>
        <h1>Английские слова</h1>
        <p className="lead">Выбери класс. Слова идут по юнитам: сначала выбор перевода, потом письмо.</p>
      </header>
      <div className="grid">
        {CLASS_GROUPS.map((group) => {
          const pack = wordsForGrade(group.id);
          return pack ? (
            <Link key={group.id} className="card subject-card" to={paths.englishGrade(group.slug)}>
              <span>
                <span className="card-title">{group.name}</span>
                <span className="card-meta">
                  {pack.units.length} юнитов, {pack.units.reduce((sum, unit) => sum + unit.words.length, 0)} слов
                </span>
              </span>
            </Link>
          ) : (
            <div key={group.id} className="card card--muted subject-card">
              <span>
                <span className="card-title">{group.name}</span>
                <span className="card-meta">Списка слов пока нет</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GradeTrainer({ gradeId, gradeSlug, gradeName }: { gradeId: string; gradeSlug: string; gradeName: string }) {
  const pack = wordsForGrade(gradeId);
  const path = paths.englishGrade(gradeSlug);
  const crumbs = [
    { name: "Главная", path: paths.home() },
    { name: "Тренажёры", path: paths.trainers() },
    { name: "Английские слова", path: trainerPath },
    { name: gradeName, path },
  ];
  const [params, setParams] = useSearchParams();
  const requested = params.get("unit");
  const unit = pack?.units.find((item) => item.id === requested) ?? pack?.units[0];
  const [picked, setPicked] = useState<string[]>(() => (unit ? [unit.id] : []));
  const [excluded, setExcluded] = useState<string[]>([]);
  const [mode, setMode] = useState<"list" | "practice" | "result">("list");
  const [run, setRun] = useState(0);
  const [summary, setSummary] = useState({ answered: 0, correct: 0, total: 0 });
  const [stats, setStats] = useState<GradeStats>(emptyStats);

  useEffect(() => {
    try {
      setStats(readStats(localStorage.getItem(statsKey(gradeId))));
    } catch {
      setStats(emptyStats());
    }
  }, [gradeId]);

  if (!pack || !unit) {
    return (
      <div className="container page">
        <Seo title={`Английские слова, ${gradeName}`} description="Списка слов для этого класса пока нет." path={path} crumbs={crumbs} noindex />
        <Crumbs items={crumbs} />
        <header className="page-head">
          <h1>Английские слова</h1>
          <p className="lead">Для {gradeName.replace("класс", "класса")} списка слов пока нет.</p>
        </header>
        <Link className="btn btn--secondary" to={trainerPath}>
          К выбору класса
        </Link>
      </div>
    );
  }

  const training = pack.units
    .filter((item) => picked.includes(item.id))
    .flatMap((item) => item.words.filter((word) => !excluded.includes(word.id)));
  const pool = training.length >= 4 ? training : pack.units.flatMap((item) => item.words);
  const learnedIds = new Set(stats.learned);
  const totalWords = pack.units.reduce((sum, item) => sum + item.words.length, 0);
  const learnedTotal = pack.units.reduce((sum, item) => sum + item.words.filter((word) => learnedIds.has(word.id)).length, 0);
  const pickedLabel = pack.units
    .filter((item) => picked.includes(item.id))
    .map((item) => item.number)
    .join(", ");

  const chooseUnit = (next: WordUnit) => {
    setParams({ unit: next.id }, { replace: true });
    setMode("list");
  };

  const toggleUnit = (id: string) => {
    setPicked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  const toggleWord = (id: string) => {
    setExcluded((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  const record = (event: { ok: boolean; kind: TaskKind; wordId: string }) => {
    setStats((current) => {
      const learned =
        event.ok && event.kind === "type" && !current.learned.includes(event.wordId) ? [...current.learned, event.wordId] : current.learned;
      const next = { mistakes: current.mistakes + (event.ok ? 0 : 1), learned };
      try {
        localStorage.setItem(statsKey(gradeId), JSON.stringify(next));
      } catch {
        /* storage may be unavailable */
      }
      return next;
    });
  };

  const finish = (session: { answered: number; correct: number; total: number }) => {
    setSummary(session);
    setMode("result");
    reachGoal("trainer_finish", {
      trainer: "english-words",
      answered: session.answered,
      correct: session.correct,
    });
  };

  const start = () => {
    setRun((value) => value + 1);
    setMode("practice");
    reachGoal("trainer_start", { trainer: "english-words", words: training.length });
  };

  return (
    <div className="container page">
      <Seo
        title={`Английские слова, ${gradeName}`}
        description={`Слова ${gradeName.replace("класс", "класса")} по юнитам. Задание на русском, ответ на английском: сначала выбор, потом письмо.`}
        path={path}
        crumbs={crumbs}
      />
      <Crumbs items={crumbs} />
      <header className="page-head">
        <p className="trainer-eyebrow">Тренажёр</p>
        <h1>Английские слова</h1>
        <p className="lead">Задание на русском. Сначала выбери английское слово, потом напиши его сам. Ошибка вернётся в конец очереди.</p>
        <div className="words-toolbar" role="navigation" aria-label="Класс">
          {CLASS_GROUPS.map((group) => (
            <Link
              key={group.id}
              className="chip"
              to={paths.englishGrade(group.slug)}
              aria-current={group.id === gradeId ? "page" : undefined}
            >
              {group.label}
            </Link>
          ))}
        </div>
      </header>

      <div className="words-stats" aria-label="Статистика">
        <p className="words-stat">
          <span className="words-stat-label">Выучено слов</span>
          <strong>
            {learnedTotal} из {totalWords}
          </strong>
        </p>
        <p className="words-stat">
          <span className="words-stat-label">Ошибок</span>
          <strong>{stats.mistakes}</strong>
        </p>
      </div>
      <p className="trainer-hint">Слово считается выученным, когда его получилось написать. Ошибки остаются, даже если выйти раньше.</p>

      <div className="words-layout">
        <ul className="words-units" aria-label="Юниты">
          {pack.units.map((item) => {
            const learnedHere = item.words.filter((word) => learnedIds.has(word.id)).length;
            return (
              <li key={item.id} className="words-unit-row">
                <label className="words-unit-check">
                  <input
                    type="checkbox"
                    checked={picked.includes(item.id)}
                    aria-label={`Юнит ${item.number} в тренировке`}
                    onChange={() => toggleUnit(item.id)}
                  />
                </label>
                <button
                  type="button"
                  className="words-unit"
                  aria-current={item.id === unit.id ? "true" : undefined}
                  onClick={() => chooseUnit(item)}
                >
                  <span className="words-unit-title">
                    {item.number}. {item.title}
                  </span>
                  <small>
                    выучено {learnedHere} из {item.words.length}
                  </small>
                </button>
              </li>
            );
          })}
        </ul>

        <section aria-labelledby="words-unit-title">
          <h2 id="words-unit-title">
            Юнит {unit.number}. {unit.title}
          </h2>
          {mode === "list" ? (
            <WordList
              unit={unit}
              excluded={excluded}
              unitInTraining={picked.includes(unit.id)}
              trainingCount={training.length}
              trainingLabel={pickedLabel}
              onToggle={toggleWord}
              onAll={() => {
                const ids = new Set(unit.words.map((word) => word.id));
                setExcluded((current) => current.filter((id) => !ids.has(id)));
              }}
              onNone={() => {
                setExcluded((current) => [...new Set([...current, ...unit.words.map((word) => word.id)])]);
              }}
              onStart={start}
            />
          ) : null}
          {mode === "practice" ? (
            <Practice key={run} words={training} pool={pool} onExit={() => setMode("list")} onFinish={finish} onMark={record} />
          ) : null}
          {mode === "result" ? (
            <div className="words-result">
              <Kometka width={140} mood={summary.answered === summary.correct ? "celebrating" : "encouraging"} alt="" />
              <div>
                <p className="lead">
                  Тренировка закончена. Ошибок за этот раз: {summary.answered - summary.correct}. Всего выучено {learnedTotal} из {totalWords}.
                </p>
                <div className="btn-row">
                  <button type="button" className="btn btn--star" onClick={start}>
                    Ещё раз
                  </button>
                  <button type="button" className="btn btn--secondary" onClick={() => setMode("list")}>
                    К списку слов
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function WordList({
  unit,
  excluded,
  unitInTraining,
  trainingCount,
  trainingLabel,
  onToggle,
  onAll,
  onNone,
  onStart,
}: {
  unit: WordUnit;
  excluded: string[];
  unitInTraining: boolean;
  trainingCount: number;
  trainingLabel: string;
  onToggle: (id: string) => void;
  onAll: () => void;
  onNone: () => void;
  onStart: () => void;
}) {
  const kept = unit.words.filter((word) => !excluded.includes(word.id)).length;
  return (
    <>
      <p className="trainer-hint">
        Галочка слева у юнита включает его в тренировку. Здесь можно убрать отдельные слова: в списке они останутся.
        {unitInTraining ? "" : " Этот юнит пока не отмечен, его слова в тренировку не войдут."}
      </p>
      <div className="words-toolbar">
        <button type="button" className="btn btn--secondary" onClick={onAll}>
          Отметить все
        </button>
        <button type="button" className="btn btn--secondary" onClick={onNone}>
          Снять все
        </button>
        <span className="trainer-hint">
          В этом юните {kept} из {unit.words.length}. В тренировке {trainingCount}
          {trainingLabel ? ` · юниты ${trainingLabel}` : ""}
        </span>
      </div>
      <ul className="words-list">
        {unit.words.map((word) => {
          const on = !excluded.includes(word.id);
          return (
            <li key={word.id}>
              <label className="words-row" data-off={on ? "false" : "true"}>
                <input type="checkbox" checked={on} onChange={() => onToggle(word.id)} />
                <span>
                  <span className="words-row-en">{word.en}</span>
                  <span className="words-row-pos">{word.pos}</span>
                  <span className="words-row-ru"> {word.ru}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <div className="words-toolbar">
        <button type="button" className="btn btn--star" disabled={trainingCount === 0} onClick={onStart}>
          Начать
        </button>
      </div>
    </>
  );
}

function Practice({
  words,
  pool,
  onExit,
  onFinish,
  onMark,
}: {
  words: WordEntry[];
  pool: WordEntry[];
  onExit: () => void;
  onFinish: (stats: { answered: number; correct: number; total: number }) => void;
  onMark: (event: { ok: boolean; kind: TaskKind; wordId: string }) => void;
}) {
  const [session, setSession] = useState<WordSession>(() => startSession(words.map((word) => word.id)));
  const [mark, setMark] = useState<{ ok: boolean; picked?: string } | null>(null);
  const [draft, setDraft] = useState("");
  const [attempt, setAttempt] = useState(0);
  const checks = useRef(0);
  const correct = useRef(0);
  const sessionRef = useRef(session);
  const timer = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  sessionRef.current = session;

  useEffect(
    () => () => {
      if (timer.current != null) window.clearTimeout(timer.current);
    },
    []
  );

  const task = session.queue[0];
  const word = words.find((item) => item.id === task?.wordId);

  useEffect(() => {
    if (task?.kind === "type" && !mark) inputRef.current?.focus();
  }, [task?.wordId, task?.kind, attempt, mark]);
  const options = useMemo(() => {
    if (!word || task?.kind !== "choice") return [];
    return buildChoices(word, pool);
  }, [word, pool, task?.kind, attempt]);

  const goNext = (ok: boolean) => {
    const next = applyAnswer(sessionRef.current, ok);
    setSession(next);
    setMark(null);
    setDraft("");
    setAttempt((value) => value + 1);
    if (next.phase === "finished") {
      onFinish({ answered: checks.current, correct: correct.current, total: next.total });
    }
  };

  const commit = (ok: boolean, picked?: string) => {
    if (mark || !task) return;
    checks.current += 1;
    if (ok) correct.current += 1;
    onMark({ ok, kind: task.kind, wordId: task.wordId });
    setMark({ ok, picked });
    if (ok) {
      timer.current = window.setTimeout(() => goNext(true), 550);
    }
  };

  if (!task || !word) return null;

  return (
    <div className="words-card">
      <p className="trainer-hint">
        {task.kind === "choice" ? "Выбери перевод" : "Напиши по-английски"} · {session.done} из {session.total}
      </p>
      <div className="words-progress" aria-hidden="true">
        <span style={{ width: `${session.total === 0 ? 0 : (session.done / session.total) * 100}%` }} />
      </div>
      <p className="words-row-pos">{word.pos}</p>
      <h3 className="words-prompt" id="words-prompt">
        {word.ru}
      </h3>
      {task.kind === "choice" ? (
        <div className="words-options" role="group" aria-labelledby="words-prompt">
          {options.map((option) => {
            const isAnswer = answerMatches(word, option);
            const picked = mark?.picked === option;
            const className = [
              "words-option",
              mark && isAnswer ? "words-option--right" : "",
              mark && picked && !isAnswer ? "words-option--wrong" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <button key={option} type="button" className={className} disabled={mark != null} onClick={() => commit(isAnswer, option)}>
                {option}
              </button>
            );
          })}
        </div>
      ) : (
        <form
          className="words-type"
          onSubmit={(event) => {
            event.preventDefault();
            commit(answerMatches(word, draft), draft);
          }}
        >
          <input
            ref={inputRef}
            aria-label="Английское слово"
            value={draft}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            disabled={mark != null}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" className="btn" disabled={mark != null || draft.trim() === ""}>
            Проверить
          </button>
        </form>
      )}
      {mark ? (
        <p className={mark.ok ? "words-feedback words-feedback--ok" : "words-feedback words-feedback--bad"} role="status">
          {mark.ok ? "Верно" : `Пока не то. Нужно: ${word.en}`}
        </p>
      ) : null}
      {mark && !mark.ok ? (
        <div className="words-toolbar">
          <button type="button" className="btn" onClick={() => goNext(false)}>
            Дальше
          </button>
        </div>
      ) : null}
      <div className="words-toolbar">
        <button type="button" className="btn btn--secondary" onClick={onExit}>
          К списку слов
        </button>
      </div>
    </div>
  );
}
