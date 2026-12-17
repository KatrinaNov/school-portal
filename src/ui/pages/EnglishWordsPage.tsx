import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { reachGoal } from "../../analytics";
import { CLASS_GROUPS, findGroup } from "../../content/catalog";
import { paths } from "../../content/paths";
import { assetUrl } from "../../core/site";
import {
  answerMatches,
  buildChoices,
  buildControl,
  buildSitting,
  controlLine,
  emptyStats,
  isClosed,
  levelsForUnit,
  markWord,
  rememberControl,
  planetForWords,
  readStats,
  starsForMistakes,
  statsKey,
  wordPlanets,
  wordsForGrade,
  type GradeStats,
  type TaskKind,
  type WordEntry,
  type WordLevel,
  type WordRecord,
  type WordUnit,
} from "../../services/trainers/englishWords";
import { RankIcon } from "../components/RankIcon";
import { Kometka } from "../components/Kometka";
import { Crumbs } from "../components/Crumbs";
import { plural } from "../format";
import { Seo } from "../seo/Seo";
import { Component as NotFound } from "./NotFoundPage";

const trainerPath = "/trenazhery/anglijskie-slova/";
const illustratedUnits = ["u1", "u2", "u3", "u4", "u5", "u6", "u7", "u8", "u9"];

function wordImage(gradeId: string, wordId: string): string | null {
  if (gradeId !== "7") return null;
  const unitId = illustratedUnits.find((id) => wordId.startsWith(`${id}-`));
  return unitId ? assetUrl(`media/english-words/7/${unitId}/flat/${wordId}.webp`) : null;
}

function closedIn(words: WordEntry[], stats: GradeStats): number {
  return words.filter((word) => isClosed(stats.words[word.id])).length;
}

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
        <p className="lead">Выбери класс. Слова идут уровнями: за один заход около десяти слов.</p>
      </header>
      <div className="grid">
        {CLASS_GROUPS.flatMap((group) => {
          const pack = wordsForGrade(group.id);
          if (!pack) return [];
          return (
            <Link key={group.id} className="card subject-card" to={paths.englishGrade(group.slug)}>
              <span>
                <span className="card-title">{group.name}</span>
                <span className="card-meta">
                  {pack.units.length} юнитов, {pack.units.reduce((sum, unit) => sum + unit.words.length, 0)} слов
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

type SittingResult = {
  mistakes: number;
  closedNow: number;
  levelDone: boolean;
  stars: number | null;
  planetName: string | null;
};

function GradeTrainer({ gradeId, gradeSlug, gradeName }: { gradeId: string; gradeSlug: string; gradeName: string }) {
  const pack = wordsForGrade(gradeId);
  const path = paths.englishGrade(gradeSlug);
  const crumbs = [
    { name: "Главная", path: paths.home() },
    { name: "Тренажёры", path: paths.trainers() },
    { name: "Английские слова", path: trainerPath },
    { name: gradeName, path },
  ];
  const [params] = useSearchParams();
  const [viewId, setViewId] = useState<string | null>(() => params.get("unit"));
  const unit = pack?.units.find((item) => item.id === viewId) ?? pack?.units[0];
  const [picked, setPicked] = useState<string[]>([]);
  const [unitsOpen, setUnitsOpen] = useState(false);
  const unitMenuRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"list" | "practice" | "result" | "control" | "control-result">("list");
  const [level, setLevel] = useState<WordLevel | null>(null);
  const [controlUnit, setControlUnit] = useState<WordUnit | null>(null);
  const [controlResult, setControlResult] = useState<{ score: number; best: number; title: string } | null>(null);
  const [run, setRun] = useState(0);
  const [summary, setSummary] = useState<SittingResult>({ mistakes: 0, closedNow: 0, levelDone: false, stars: null, planetName: null });
  const [stats, setStats] = useState<GradeStats>(emptyStats);
  const statsRef = useRef(stats);
  const beforeRef = useRef({ closed: 0, planetId: "" });
  const levelRef = useRef<WordLevel | null>(null);
  const controlRef = useRef<WordUnit | null>(null);
  statsRef.current = stats;

  useEffect(() => {
    try {
      setStats(readStats(localStorage.getItem(statsKey(gradeId))));
    } catch {
      setStats(emptyStats());
    }
  }, [gradeId]);

  useEffect(() => {
    if (!unitsOpen) return;
    const onPointer = (event: PointerEvent) => {
      if (!unitMenuRef.current?.contains(event.target as Node)) setUnitsOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setUnitsOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [unitsOpen]);

  const running = mode !== "list";
  useEffect(() => {
    if (!running) return;
    const mq = window.matchMedia("(max-width: 800px)");
    const root = document.documentElement;
    let locked = false;
    let scrollY = 0;

    const clearSheet = () => {
      root.style.removeProperty("--words-sheet-top");
      root.style.removeProperty("--words-sheet-height");
      root.removeAttribute("data-words-keyboard");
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
      root.style.setProperty("--words-sheet-top", `${top}px`);
      root.style.setProperty("--words-sheet-height", `${height}px`);
      root.toggleAttribute("data-words-keyboard", height < 520);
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

    const onFocusIn = (event: FocusEvent) => {
      if (!(event.target instanceof HTMLInputElement)) return;
      window.setTimeout(applyViewport, 50);
      window.setTimeout(applyViewport, 300);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMode("list");
    };

    sync();
    mq.addEventListener("change", sync);
    window.visualViewport?.addEventListener("resize", applyViewport);
    window.visualViewport?.addEventListener("scroll", applyViewport);
    document.addEventListener("focusin", onFocusIn);
    window.addEventListener("keydown", onKey);
    return () => {
      unlock();
      mq.removeEventListener("change", sync);
      window.visualViewport?.removeEventListener("resize", applyViewport);
      window.visualViewport?.removeEventListener("scroll", applyViewport);
      document.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("keydown", onKey);
    };
  }, [running]);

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

  const gradesWithWords = CLASS_GROUPS.filter((group) => wordsForGrade(group.id));
  const allWords = pack.units.flatMap((item) => item.words);
  const learnedTotal = closedIn(allWords, stats);
  const totalWords = allWords.length;
  const journey = planetForWords(learnedTotal, totalWords);
  const checkedLevels = pack.units.filter((item) => picked.includes(item.id)).flatMap((item) => levelsForUnit(item));

  const save = (next: GradeStats) => {
    try {
      localStorage.setItem(statsKey(gradeId), JSON.stringify(next));
    } catch {
      /* storage may be unavailable */
    }
    return next;
  };

  const chooseUnit = (next: WordUnit) => {
    setViewId(next.id);
    setMode("list");
  };

  const toggleUnit = (id: string) => {
    setViewId(id);
    setPicked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  };

  const record = (event: { ok: boolean; kind: TaskKind; wordId: string }) => {
    setStats((current) => {
      const words = { ...current.words, [event.wordId]: markWord(current.words[event.wordId], event.kind, event.ok) };
      let levels = current.levels;
      const active = levelRef.current;
      if (active && active.words.every((word) => isClosed(words[word.id]))) {
        const stars = starsForMistakes(active.words.reduce((sum, word) => sum + (words[word.id]?.mistakes ?? 0), 0));
        if (stars > (levels[active.id] ?? 0)) levels = { ...levels, [active.id]: stars };
      }
      const next = save({ mistakes: current.mistakes + (event.ok ? 0 : 1), words, levels, controls: current.controls });
      statsRef.current = next;
      return next;
    });
  };

  const start = (next: WordLevel) => {
    const closed = closedIn(allWords, statsRef.current);
    beforeRef.current = { closed, planetId: planetForWords(closed, totalWords).current?.id ?? "" };
    levelRef.current = next;
    setLevel(next);
    setRun((value) => value + 1);
    setMode("practice");
    reachGoal("trainer_start", { trainer: "english-words", words: next.words.filter((word) => !isClosed(statsRef.current.words[word.id])).length });
  };

  const finish = (sitting: { answered: number; mistakes: number }) => {
    const current = statsRef.current;
    const active = levelRef.current;
    const closed = closedIn(allWords, current);
    const planet = planetForWords(closed, totalWords).current;
    const done = active ? active.words.every((word) => isClosed(current.words[word.id])) : false;
    setSummary({
      mistakes: sitting.mistakes,
      closedNow: Math.max(0, closed - beforeRef.current.closed),
      levelDone: done,
      stars: done && active ? (current.levels[active.id] ?? null) : null,
      planetName: planet && planet.id !== beforeRef.current.planetId ? planet.name : null,
    });
    setMode("result");
    reachGoal("trainer_finish", { trainer: "english-words", answered: sitting.answered, correct: sitting.answered - sitting.mistakes });
  };

  const startControl = (next: WordUnit) => {
    controlRef.current = next;
    setControlUnit(next);
    setRun((value) => value + 1);
    setMode("control");
    reachGoal("trainer_start", { trainer: "english-words", words: Math.min(10, next.words.length) });
  };

  const finishControl = (score: number) => {
    const active = controlRef.current;
    if (!active) return;
    const remembered = rememberControl(statsRef.current.controls[active.id], score);
    setStats((current) => {
      const next = save({ ...current, controls: { ...current.controls, [active.id]: remembered } });
      statsRef.current = next;
      return next;
    });
    setControlResult({ score: remembered.last, best: remembered.best, title: `${active.number}. ${active.title}` });
    setMode("control-result");
    reachGoal("trainer_finish", { trainer: "english-words", answered: Math.min(10, active.words.length), correct: score });
  };

  const continueOn = () => {
    const active = levelRef.current;
    if (!active) {
      setMode("list");
      return;
    }
    if (active.words.some((word) => !isClosed(statsRef.current.words[word.id]))) {
      start(active);
      return;
    }
    const index = checkedLevels.findIndex((item) => item.id === active.id);
    const open = (item: WordLevel) => item.words.some((word) => !isClosed(statsRef.current.words[word.id]));
    const target = checkedLevels.slice(index + 1).find(open) ?? checkedLevels.slice(0, index).find(open);
    if (target) start(target);
    else setMode("list");
  };

  const pickedUnits = pack.units.filter((item) => picked.includes(item.id));
  const menuLabel =
    pickedUnits.length === 0
      ? "Выбери юниты"
      : pickedUnits.length === 1
        ? `${pickedUnits[0].number}. ${pickedUnits[0].title}`
        : `Юниты: ${pickedUnits.length}`;

  return (
    <div className="container page">
      <Seo
        title={`Английские слова, ${gradeName}`}
        description={`Слова ${gradeName.replace("класс", "класса")} короткими уровнями. Задание на русском, ответ на английском.`}
        path={path}
        crumbs={crumbs}
      />
      <Crumbs items={crumbs} />
      <header className="page-head">
        <p className="trainer-eyebrow">Тренажёр</p>
        <h1>Английские слова</h1>
        <p className="lead">Отметь юнит и пройди уровень. В одном заходе до десяти слов: часть нужно выбрать, часть написать.</p>
        {gradesWithWords.length > 1 ? (
          <div className="words-toolbar" role="navigation" aria-label="Класс">
            {gradesWithWords.map((group) => (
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
        ) : null}
      </header>

      <div className="words-stats" aria-label="Статистика">
        <p className="words-stat">
          <span className="words-stat-label">Закрыто слов</span>
          <strong>
            {learnedTotal} из {totalWords}
          </strong>
        </p>
        <p className="words-stat">
          <span className="words-stat-label">Ошибок</span>
          <strong>{stats.mistakes}</strong>
        </p>
        <p className="words-stat">
          <span className="words-stat-label">Планета</span>
          <strong>{journey.current?.name ?? "Ещё в пути"}</strong>
        </p>
      </div>
      <p className="trainer-hint">
        Слово закрывается после двух верных ответов. Если была ошибка, нужны ещё верный выбор и верное письмо.
        {journey.next ? ` До планеты «${journey.next.name}» ещё ${journey.next.words - learnedTotal} ${plural(journey.next.words - learnedTotal, "слово", "слова", "слов")}.` : " Все планеты открыты."}
      </p>
      <ol className="rank-path words-planets" aria-label="Планеты">
        {wordPlanets(totalWords).map((planet) => (
          <li key={planet.id} data-reached={learnedTotal >= planet.words ? "true" : "false"}>
            <RankIcon planet={planet.id} title={planet.name} />
            {planet.name}
          </li>
        ))}
      </ol>

      <div className="words-layout">
        <div className="words-unit-menu" ref={unitMenuRef}>
          <button
            type="button"
            className="words-unit-menu-btn"
            aria-expanded={unitsOpen}
            aria-controls="words-unit-panel"
            onClick={() => setUnitsOpen((open) => !open)}
          >
            <span>{menuLabel}</span>
            <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d={unitsOpen ? "m2 8 4-4 4 4" : "m2 4 4 4 4-4"} />
            </svg>
          </button>
          <ul id="words-unit-panel" className="words-unit-panel" hidden={!unitsOpen}>
              {pack.units.map((item) => {
                const done = closedIn(item.words, stats);
                return (
                  <li key={item.id}>
                    <label className="words-unit-option">
                      <input
                        type="checkbox"
                        checked={picked.includes(item.id)}
                        onChange={() => toggleUnit(item.id)}
                      />
                      <span>
                        <span className="words-unit-title">
                          {item.number}. {item.title}
                        </span>
                        <small>
                          закрыто {done} из {item.words.length}
                        </small>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
        </div>
        <ul className="words-units" aria-label="Юниты">
          {pack.units.map((item) => {
            const done = closedIn(item.words, stats);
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
                    закрыто {done} из {item.words.length}
                  </small>
                </button>
              </li>
            );
          })}
        </ul>

        <section
          className={mode === "list" ? undefined : "words-stage words-stage--run"}
          aria-labelledby={mode === "list" ? "words-unit-title" : undefined}
          aria-label={mode === "list" ? undefined : "Задание"}
        >
          {mode === "list" ? (
            <LevelList
              gradeId={gradeId}
              unit={unit}
              units={pack.units}
              levels={checkedLevels}
              stats={stats}
              onStart={start}
              onControl={startControl}
            />
          ) : null}
          {mode === "practice" && level ? (
            <Practice
              key={run}
              gradeId={gradeId}
              level={level}
              pool={allWords}
              stats={stats}
              onExit={() => setMode("list")}
              onFinish={finish}
              onMark={record}
            />
          ) : null}
          {mode === "control" && controlUnit ? (
            <ControlRun key={run} gradeId={gradeId} unit={controlUnit} onExit={() => setMode("list")} onFinish={finishControl} />
          ) : null}
          {mode === "control-result" && controlResult ? (
            <ControlResult
              result={controlResult}
              onAgain={() => {
                if (controlRef.current) startControl(controlRef.current);
              }}
              onList={() => setMode("list")}
            />
          ) : null}
          {mode === "result" ? (
            <div className="words-result">
              <Kometka width={140} mood={summary.mistakes === 0 ? "celebrating" : "encouraging"} alt="" />
              <div>
                <p className="lead">
                  Заход закончен. Закрыто {summary.closedNow} {plural(summary.closedNow, "слово", "слова", "слов")}. Ошибок за этот раз:{" "}
                  {summary.mistakes}. Всего закрыто {learnedTotal} из {totalWords}.
                </p>
                {summary.levelDone && summary.stars ? (
                  <p className="trainer-hint">
                    Уровень пройден. {summary.stars} {plural(summary.stars, "звезда", "звезды", "звёзд")}.
                  </p>
                ) : null}
                {summary.planetName ? <p className="trainer-hint">Открыта планета {summary.planetName}.</p> : null}
                <div className="btn-row">
                  <button type="button" className="btn btn--star" onClick={continueOn}>
                    Дальше
                  </button>
                  <button type="button" className="btn btn--secondary" onClick={() => setMode("list")}>
                    К уровням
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

function LevelList({
  gradeId,
  unit,
  units,
  levels,
  stats,
  onStart,
  onControl,
}: {
  gradeId: string;
  unit: WordUnit;
  units: WordUnit[];
  levels: WordLevel[];
  stats: GradeStats;
  onStart: (level: WordLevel) => void;
  onControl: (unit: WordUnit) => void;
}) {
  const titles = new Map(units.map((item) => [item.id, `${item.number}. ${item.title}`]));
  const groups: { unit: WordUnit; levels: WordLevel[] }[] = [];
  for (const level of levels) {
    const owner = units.find((item) => item.id === level.unitId);
    const last = groups[groups.length - 1];
    if (!owner) continue;
    if (!last || last.unit.id !== owner.id) groups.push({ unit: owner, levels: [level] });
    else last.levels.push(level);
  }
  return (
    <>
      <h2 id="words-unit-title">Уровни</h2>
      <p className="trainer-hint">
        {levels.length === 0
          ? "Отметь хотя бы один юнит. Тогда здесь появятся его уровни."
          : "Уровень идёт по порядку учебника. Заход берёт до 10 слов, которые ещё не закрыты."}
      </p>
      {groups.length > 0 ? (
        <ul className="words-levels">
          {groups.flatMap((group) => [
            ...group.levels.map((level) => {
              const done = closedIn(level.words, stats);
              const open = done < level.words.length;
              const stars = stats.levels[level.id];
              return (
                <li key={level.id} className="words-level">
                  <div>
                    <strong>
                      {titles.get(level.unitId)}, уровень {level.index + 1}
                    </strong>
                    <span className="words-level-meta">
                      {level.words.length} {plural(level.words.length, "слово", "слова", "слов")}, закрыто {done} из {level.words.length}
                      {stars ? `. ${stars} ${plural(stars, "звезда", "звезды", "звёзд")}` : ""}
                    </span>
                  </div>
                  <button type="button" className="btn btn--star" disabled={!open} onClick={() => onStart(level)}>
                    {open ? "Начать" : "Пройден"}
                  </button>
                </li>
              );
            }),
            <ControlCard key={`${group.unit.id}-control`} unit={group.unit} score={stats.controls[group.unit.id]} onStart={() => onControl(group.unit)} />,
          ])}
        </ul>
      ) : null}
      <h3>
        Слова: {unit.number}. {unit.title}
      </h3>
      <ul className="words-list">
        {unit.words.map((word) => {
          const record = stats.words[word.id];
          const image = wordImage(gradeId, word.id);
          return (
            <li key={word.id}>
              <div className="words-row">
                {image ? <img src={image} alt="" width={56} height={56} /> : null}
                <span>
                  <span className="words-row-en">{word.en}</span>
                  <span className="words-row-pos">{word.pos}</span>
                  <span className="words-row-ru"> {word.ru}</span>
                  <WordState record={record} />
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function ControlCard({
  unit,
  score,
  onStart,
}: {
  unit: WordUnit;
  score: { last: number; best: number } | undefined;
  onStart: () => void;
}) {
  return (
    <li className="words-level words-level--control">
      <div>
        <strong>
          {unit.number}. {unit.title}, контрольный тест
        </strong>
        <span className="words-level-meta">
          10 слов, только письмо
          {score ? `. Последняя оценка ${score.last} из 10. Лучшая ${score.best} из 10` : ""}
        </span>
      </div>
      <button type="button" className="btn btn--star" onClick={onStart}>
        {score ? "Ещё раз" : "Начать"}
      </button>
    </li>
  );
}

function ControlResult({
  result,
  onAgain,
  onList,
}: {
  result: { score: number; best: number; title: string };
  onAgain: () => void;
  onList: () => void;
}) {
  const line = controlLine(result.score);
  const freshBest = result.score === result.best;
  return (
    <div className="words-result">
      <Kometka
        width={180}
        mood={line.mood}
        alt={
          line.mood === "celebrating"
            ? "Кометка празднует"
            : line.mood === "thinking"
              ? "Кометка думает"
              : line.mood === "hello"
                ? "Кометка машет"
                : "Кометка подбадривает"
        }
      />
      <div>
        <p className="words-score">
          {result.score} из 10
        </p>
        <p className="lead">{line.text}</p>
        <p className="trainer-hint">
          {result.title}. {freshBest ? "Это лучшая оценка." : `Лучшая оценка: ${result.best} из 10.`}
        </p>
        <div className="btn-row">
          <button type="button" className="btn btn--star" onClick={onAgain}>
            Ещё раз
          </button>
          <button type="button" className="btn btn--secondary" onClick={onList}>
            К уровням
          </button>
        </div>
      </div>
    </div>
  );
}

function ControlRun({
  gradeId,
  unit,
  onExit,
  onFinish,
}: {
  gradeId: string;
  unit: WordUnit;
  onExit: () => void;
  onFinish: (score: number) => void;
}) {
  const [queue] = useState(() => buildControl(unit.words));
  const [index, setIndex] = useState(0);
  const [mark, setMark] = useState<{ ok: boolean } | null>(null);
  const [draft, setDraft] = useState("");
  const correct = useRef(0);
  const timer = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const word = queue[index];

  useEffect(
    () => () => {
      if (timer.current != null) window.clearTimeout(timer.current);
    },
    []
  );

  useEffect(() => {
    if (!mark) inputRef.current?.focus();
  }, [word?.id, index, mark]);

  const goNext = () => {
    setMark(null);
    setDraft("");
    if (index + 1 >= queue.length) onFinish(correct.current);
    else setIndex((value) => value + 1);
  };

  const commit = (ok: boolean) => {
    if (mark || !word) return;
    if (ok) correct.current += 1;
    setMark({ ok });
    if (ok) timer.current = window.setTimeout(goNext, 550);
  };

  if (!word) return null;
  const image = wordImage(gradeId, word.id);

  return (
    <div className="words-card">
      <p className="trainer-hint">
        Контрольный тест · Напиши по-английски · {index + 1} из {queue.length}
      </p>
      <div className="words-progress" aria-hidden="true">
        <span style={{ width: `${(index / queue.length) * 100}%` }} />
      </div>
      {image ? <img className="words-picture words-picture--small" src={image} alt="" /> : null}
      <p className="words-row-pos">{word.pos}</p>
      <h3 className="words-prompt" id="words-prompt">
        {word.ru}
      </h3>
      <form
        className="words-type"
        onSubmit={(event) => {
          event.preventDefault();
          commit(answerMatches(word, draft));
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
      {mark ? (
        <p className={mark.ok ? "words-feedback words-feedback--ok" : "words-feedback words-feedback--bad"} role="status">
          {mark.ok ? "Верно" : `Пока не то. Нужно: ${word.en}`}
        </p>
      ) : null}
      {mark && !mark.ok ? (
        <div className="words-toolbar">
          <button type="button" className="btn" onClick={goNext}>
            Дальше
          </button>
        </div>
      ) : null}
      <div className="words-toolbar">
        <button type="button" className="btn btn--secondary" onClick={onExit}>
          К уровням
        </button>
      </div>
    </div>
  );
}

function WordState({ record }: { record: WordRecord | undefined }) {
  if (isClosed(record)) return <span className="words-row-state">Закрыто</span>;
  if (record?.repair.includes("choice") && record.repair.includes("type")) return <span className="words-row-state">Нужны выбор и письмо</span>;
  if (record?.repair.includes("choice")) return <span className="words-row-state">Нужен выбор</span>;
  if (record?.repair.includes("type")) return <span className="words-row-state">Нужно письмо</span>;
  if (record && record.streak > 0) return <span className="words-row-state">Ещё один верный ответ</span>;
  return null;
}

function Practice({
  gradeId,
  level,
  pool,
  stats,
  onExit,
  onFinish,
  onMark,
}: {
  gradeId: string;
  level: WordLevel;
  pool: WordEntry[];
  stats: GradeStats;
  onExit: () => void;
  onFinish: (stats: { answered: number; mistakes: number }) => void;
  onMark: (event: { ok: boolean; kind: TaskKind; wordId: string }) => void;
}) {
  const [tasks] = useState(() => buildSitting(level.words, stats));
  const [index, setIndex] = useState(0);
  const [mark, setMark] = useState<{ ok: boolean; picked?: string } | null>(null);
  const [draft, setDraft] = useState("");
  const checks = useRef(0);
  const mistakes = useRef(0);
  const timer = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const task = tasks[index];
  const word = level.words.find((item) => item.id === task?.wordId) ?? pool.find((item) => item.id === task?.wordId);

  useEffect(
    () => () => {
      if (timer.current != null) window.clearTimeout(timer.current);
    },
    []
  );

  useEffect(() => {
    if (task?.kind === "type" && !mark) inputRef.current?.focus();
  }, [task?.wordId, task?.kind, index, mark]);

  const options = useMemo(() => {
    if (!word || task?.kind !== "choice") return [];
    const source = level.words.length >= 4 ? level.words : pool;
    return buildChoices(word, source);
  }, [word, pool, level.words, task?.kind, index]);

  const goNext = () => {
    setMark(null);
    setDraft("");
    if (index + 1 >= tasks.length) onFinish({ answered: checks.current, mistakes: mistakes.current });
    else setIndex((value) => value + 1);
  };

  const commit = (ok: boolean, picked?: string) => {
    if (mark || !task) return;
    checks.current += 1;
    if (!ok) mistakes.current += 1;
    onMark({ ok, kind: task.kind, wordId: task.wordId });
    setMark({ ok, picked });
    if (ok) timer.current = window.setTimeout(goNext, 550);
  };

  if (tasks.length === 0) {
    return (
      <div className="words-card">
        <p className="lead">В этом уровне все слова уже закрыты.</p>
        <button type="button" className="btn btn--secondary" onClick={onExit}>
          К уровням
        </button>
      </div>
    );
  }

  if (!task || !word) return null;
  const image = wordImage(gradeId, word.id);

  return (
    <div className="words-card">
      <p className="trainer-hint">
        Уровень {level.index + 1} · {task.kind === "choice" ? "Выбери перевод" : "Напиши по-английски"} · {index + 1} из {tasks.length}
      </p>
      <div className="words-progress" aria-hidden="true">
        <span style={{ width: `${(index / tasks.length) * 100}%` }} />
      </div>
      {image ? <img className={task.kind === "choice" ? "words-picture" : "words-picture words-picture--small"} src={image} alt="" /> : null}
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
          <button type="button" className="btn" onClick={goNext}>
            Дальше
          </button>
        </div>
      ) : null}
      <div className="words-toolbar">
        <button type="button" className="btn btn--secondary" onClick={onExit}>
          К уровням
        </button>
      </div>
    </div>
  );
}
