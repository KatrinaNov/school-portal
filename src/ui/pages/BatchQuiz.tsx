import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { reachGoal } from "../../analytics";
import type { Group, Subject } from "../../content/catalog";
import { quizDisplayTitle, type QuizPageData } from "../../content/pageData";
import { paths } from "../../content/paths";
import { drawBatch, openingDeck } from "../../content/quizBatch";
import { optionText } from "../../content/quizCheck";
import { addQuizLevel, hasQuizStar, quizLevelsKey, readQuizLevels, STAR_AFTER_LEVELS } from "../../content/quizLevels";
import type { QuizQuestion } from "../../content/types";
import { plural } from "../format";
import { Kometka, type KometkaMood } from "../components/Kometka";
import { Crumbs } from "../components/Crumbs";
import { Seo } from "../seo/Seo";

const LETTERS = "АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩ";

type Choice = Extract<QuizQuestion, { type: "choice" }>;

function isChoice(question: QuizQuestion): question is Choice {
  return question.type === "choice" && Array.isArray(question.a) && typeof question.c === "number";
}

type Round = {
  batch: Choice[];
  deck: Choice[];
  step: number;
  pick: number | null;
  phase: "ask" | "result";
  levelCorrect: number;
  correct: number;
  answered: number;
};

function QuizStar({ prize = false, label = "Звезда" }: { prize?: boolean; label?: string }) {
  return <span className={prize ? "quiz-star quiz-star--prize" : "quiz-star"} role="img" aria-label={label} />;
}

function levelsLeftLabel(left: number): string {
  return `До звезды осталось ${left} ${plural(left, "уровень", "уровня", "уровней")}.`;
}

function StarProgress({ cleared, celebrate }: { cleared: number; celebrate: boolean }) {
  const done = Math.min(cleared, STAR_AFTER_LEVELS);
  const left = STAR_AFTER_LEVELS - done;
  const label = left === 0 ? "Звезда твоя." : levelsLeftLabel(left);
  return (
    <div className="star-progress">
      {left > 0 ? <p className="star-goal">Пройди {STAR_AFTER_LEVELS} уровня и получи звезду.</p> : null}
      <div
        className="star-track"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={STAR_AFTER_LEVELS}
        aria-valuenow={done}
        aria-label={celebrate ? "Ура! Ты добрался до звезды!" : label}
      >
        <div className="star-track-fill" style={{ width: `${(done / STAR_AFTER_LEVELS) * 100}%` }} />
      </div>
      {celebrate ? null : <p className="star-left">{label}</p>}
    </div>
  );
}

function levelPraise(correct: number, total: number): { text: string; mood: KometkaMood; alt: string } {
  if (total > 0 && correct === total) {
    return { text: "Все ответы верные. Кометка аплодирует.", mood: "celebrating", alt: "Кометка празднует" };
  }
  if (correct >= total - 3) {
    return { text: "Почти всё верно. Кометка рада.", mood: "celebrating", alt: "Кометка празднует" };
  }
  if (correct * 2 >= total) {
    return { text: "Хороший заход. Можно идти дальше.", mood: "encouraging", alt: "Кометка подбадривает" };
  }
  return { text: "Есть над чем подумать. Кометка рядом.", mood: "thinking", alt: "Кометка думает" };
}

export function BatchQuiz({ group, subject, data }: { group: Group; subject: Subject; data: QuizPageData }) {
  const quiz = data.quiz;
  const pool = quiz.questions.filter(isChoice);
  const size = quiz.batchSize && quiz.batchSize > 0 ? quiz.batchSize : 15;
  const [state, setState] = useState<Round>(() => {
    const drawn = drawBatch(openingDeck(pool), pool, size);
    return { ...drawn, step: 0, pick: null, phase: "ask", levelCorrect: 0, correct: 0, answered: 0 };
  });
  const started = useRef(false);
  const levelsKey = quizLevelsKey(group.id, subject.id, quiz.id);
  const [cleared, setCleared] = useState(0);
  const [justStar, setJustStar] = useState(false);
  const { batch, step, pick, phase, levelCorrect, correct, answered } = state;
  const earned = hasQuizStar(cleared);

  useEffect(() => {
    setCleared(readQuizLevels(levelsKey));
  }, [levelsKey]);

  useEffect(() => {
    if (phase !== "ask") return;
    const mq = window.matchMedia("(max-width: 860px)");
    const root = document.documentElement;
    let locked = false;
    let scrollY = 0;

    const clearSheet = () => {
      root.style.removeProperty("--quiz-sheet-top");
      root.style.removeProperty("--quiz-sheet-height");
    };

    const unlock = () => {
      if (!locked) return;
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      window.scrollTo(0, scrollY);
      locked = false;
      clearSheet();
    };

    const applyViewport = () => {
      if (!mq.matches) return;
      const viewport = window.visualViewport;
      const height = viewport?.height ?? window.innerHeight;
      const top = viewport?.offsetTop ?? 0;
      root.style.setProperty("--quiz-sheet-top", `${top}px`);
      root.style.setProperty("--quiz-sheet-height", `${height}px`);
    };

    const sync = () => {
      if (!mq.matches) {
        unlock();
        return;
      }
      if (!locked) {
        scrollY = window.scrollY;
        document.body.style.position = "fixed";
        document.body.style.top = `-${scrollY}px`;
        document.body.style.left = "0";
        document.body.style.right = "0";
        document.body.style.width = "100%";
        locked = true;
      }
      applyViewport();
    };

    sync();
    mq.addEventListener("change", sync);
    window.visualViewport?.addEventListener("resize", applyViewport);
    window.visualViewport?.addEventListener("scroll", applyViewport);
    return () => {
      unlock();
      mq.removeEventListener("change", sync);
      window.visualViewport?.removeEventListener("resize", applyViewport);
      window.visualViewport?.removeEventListener("scroll", applyViewport);
    };
  }, [phase]);
  const question = batch[step];
  const last = step >= batch.length - 1;
  const praise = levelPraise(levelCorrect, batch.length);

  const path = paths.quiz(group, subject, quiz.id);
  const quizName = quizDisplayTitle(quiz.title, quiz.source);
  const crumbs = [
    { name: "Главная", path: paths.home() },
    { name: group.name, path: paths.group(group) },
    { name: subject.name, path: paths.subject(group, subject) },
    { name: quizName, path },
  ];
  const description = `Тест ${quizName}, для ${group.label} класса. По ${size} вопросов, потом результат.`;

  const choose = (option: number) => {
    if (pick != null || !question) return;
    if (!started.current) {
      started.current = true;
      reachGoal("quiz_start", { quiz: quiz.id });
    }
    const ok = option === question.c;
    setState((current) => ({
      ...current,
      pick: option,
      levelCorrect: current.levelCorrect + (ok ? 1 : 0),
      correct: current.correct + (ok ? 1 : 0),
      answered: current.answered + 1,
    }));
  };

  const next = () => {
    if (pick == null) return;
    if (last) {
      const percent = batch.length ? Math.round((levelCorrect / batch.length) * 100) : 0;
      const nextCount = addQuizLevel(levelsKey);
      setCleared(nextCount);
      setJustStar(nextCount === STAR_AFTER_LEVELS);
      reachGoal("quiz_finish", { quiz: quiz.id, score: percent });
    }
    setState((current) => {
      if (current.step < current.batch.length - 1) return { ...current, step: current.step + 1, pick: null };
      return { ...current, phase: "result" };
    });
  };

  const more = () => {
    setJustStar(false);
    setState((current) => {
      const drawn = drawBatch(current.deck, pool, size);
      return { ...current, ...drawn, step: 0, pick: null, phase: "ask", levelCorrect: 0 };
    });
  };

  if (phase === "result") {
    return (
      <div className="container page">
        <Seo title={`${quizName}, ${group.name}`} description={description} path={path} crumbs={crumbs} />
        <Crumbs items={crumbs} />
        <header className="page-head">
          <h1 className="quiz-title">
            {quizName}
            {earned ? <QuizStar label="Звезда за четыре уровня" /> : null}
          </h1>
          <p className="lead">Уровень пройден.</p>
        </header>
        <div className="quiz-result">
          <div className="quiz-result-art">
            {justStar ? <QuizStar prize label="Звезда" /> : null}
            <Kometka width={180} mood={justStar ? "celebrating" : praise.mood} alt={justStar ? "Кометка празднует" : praise.alt} />
          </div>
          <div>
            <p className="quiz-score">
              {levelCorrect} из {batch.length}
            </p>
            <p className={justStar ? "star-win" : undefined}>{justStar ? "Ура! Ты добрался до звезды!" : praise.text}</p>
            <p className="quiz-hint">Всего верно {correct} из {answered}.</p>
            <StarProgress cleared={cleared} celebrate={justStar} />
            <div className="btn-row">
              <button type="button" className="btn" onClick={more}>
                Ещё
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!question) return null;
  const options = Array.isArray(question.a) ? question.a : [];

  return (
    <div className="container page quiz-sheet">
      <Seo title={`${quizName}, ${group.name}`} description={description} path={path} crumbs={crumbs} />
      <Crumbs items={crumbs} />
        <header className="page-head">
          <h1 className="quiz-title">
            {quizName}
            {earned ? <QuizStar label="Звезда за четыре уровня" /> : null}
          </h1>
          <p className="lead">Один вопрос и четыре ответа. После {size} вопросов Кометка покажет результат.</p>
        </header>
      <div className="quiz">
        <div className="quiz-progress">
          <Link className="quiz-back" to={paths.subject(group, subject)}>
            К предмету
          </Link>
          <span>
            {step + 1} из {batch.length}
          </span>
          {earned ? <QuizStar label="Звезда за четыре уровня" /> : null}
          <div className="quiz-progress-track" aria-hidden="true">
            <div className="quiz-progress-fill" style={{ width: `${((step + 1) / batch.length) * 100}%` }} />
          </div>
        </div>
        <p className="quiz-hint">
          {step === 0 && pick == null
            ? "В этом уровне пока нет ответов."
            : `В этом уровне верно ${levelCorrect} из ${step + (pick == null ? 0 : 1)}.`}
        </p>
        <div className="quiz-card">
          <h2 className="quiz-question" id="batch-q">
            {question.q}
          </h2>
          <div className="answers" role="group" aria-labelledby="batch-q">
            {options.map((option, optionIndex) => {
              const chosen = pick === optionIndex;
              const right = pick != null && optionIndex === question.c;
              const wrong = chosen && !right;
              const className = ["answer", right ? "answer--right" : "", wrong ? "answer--wrong" : ""].filter(Boolean).join(" ");
              return (
                <button
                  key={optionIndex}
                  type="button"
                  className={className}
                  aria-pressed={chosen}
                  disabled={pick != null}
                  onClick={() => choose(optionIndex)}
                >
                  <span className="answer-mark" aria-hidden="true">
                    {LETTERS[optionIndex] ?? optionIndex + 1}
                  </span>
                  {optionText(option)}
                </button>
              );
            })}
          </div>
          {pick != null ? (
            <p className={pick === question.c ? "quiz-feedback quiz-feedback--ok" : "quiz-feedback quiz-feedback--bad"} role="status">
              {pick === question.c ? "Верно" : "Пока не то."}
              {pick === question.c ? null : <span className="quiz-feedback-need"> Нужно: {optionText(options[question.c])}</span>}
            </p>
          ) : null}
          <div className="quiz-nav">
            <button type="button" className="btn" onClick={next} disabled={pick == null}>
              {last ? "Результат" : "Дальше"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
