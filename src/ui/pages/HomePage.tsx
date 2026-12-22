import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link, useLoaderData } from "react-router-dom";
import { CLASS_GROUPS, GROUPS, TRAINERS, groupHasContent } from "../../content/catalog";
import { summaryKey, type SummariesData } from "../../content/pageData";
import { paths } from "../../content/paths";
import { SITE, absoluteUrl } from "../../core/site";
import { Kometka } from "../components/Kometka";
import { Constellation, Orbit, PlanetArt, Sparkles, Stardust } from "../components/Sky";
import { SubjectCard } from "../components/SubjectCard";
import { MultiplicationSample } from "../components/MultiplicationSample";
import { EnglishWordsSample } from "../components/EnglishWordsSample";
import { Seo } from "../seo/Seo";

const forAll = GROUPS.find((g) => g.kind === "collection")!;

function SubjectTabs({ summaries }: { summaries: SummariesData["summaries"] }) {
  const classes = CLASS_GROUPS.filter(groupHasContent);
  const [active, setActive] = useState(0);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const last = classes.length - 1;
    let next = active;
    if (e.key === "ArrowRight") next = active === last ? 0 : active + 1;
    else if (e.key === "ArrowLeft") next = active === 0 ? last : active - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    else return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <>
      <div className="tabs-list" role="tablist" aria-label="Классы">
        {classes.map((g, i) => (
          <button
            key={g.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${g.id}`}
            aria-selected={i === active}
            aria-controls={`panel-${g.id}`}
            tabIndex={i === active ? 0 : -1}
            className="chip"
            onClick={() => setActive(i)}
            onKeyDown={onKey}
          >
            {g.name}
          </button>
        ))}
      </div>
      {classes.map((g, i) => (
        <div
          key={g.id}
          role="tabpanel"
          id={`panel-${g.id}`}
          aria-labelledby={`tab-${g.id}`}
          hidden={i !== active}
          tabIndex={0}
        >
          <div className="grid">
            {g.subjects.map((s) => (
              <SubjectCard key={s.id} group={g} subject={s} summary={summaries[summaryKey(g, s)]} />
            ))}
          </div>
          <p className="tab-panel-foot">
            <Link to={paths.group(g)}>Все предметы, {g.name}</Link>
          </p>
        </div>
      ))}
    </>
  );
}

export function Component() {
  const data = useLoaderData() as SummariesData | null;
  const summaries = data?.summaries ?? {};
  const multiplication = TRAINERS.find((t) => t.id === "multiplication")!;
  const otherTrainers = TRAINERS.filter((t) => t.id !== "multiplication");

  return (
    <>
      <Seo
        title={SITE.name}
        description={SITE.description}
        path={paths.home()}
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: SITE.name,
            url: SITE.url,
            inLanguage: "ru",
            description: SITE.description,
          },
          {
            "@context": "https://schema.org",
            "@type": "EducationalOrganization",
            name: SITE.name,
            url: SITE.url,
            logo: absoluteUrl("icons/icon-512.png"),
          },
        ]}
      />

      <section className="hero hero--tinted">
        <Stardust className="hero-dust" />
        <div className="container hero-inner">
          <div>
            <h1>
              Темы, тесты и <em>тренажёры</em> для школьников
            </h1>
            <p className="lead">
              Выбери класс, прочитай тему, проверь себя тестом и потренируйся на скорость. Без регистрации и бесплатно.
            </p>
            <p className="hero-picker-label" id="hero-picker-label">
              Какой у тебя класс?
            </p>
            <ul className="hero-picker" aria-labelledby="hero-picker-label">
              {CLASS_GROUPS.filter(groupHasContent).map((g) => (
                <li key={g.id}>
                  <Link className="chip" to={paths.group(g)} aria-label={g.name}>
                    {g.label}
                    <small aria-hidden="true">класс</small>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="hero-art">
            <Orbit className="hero-orbit" />
            <Sparkles className="hero-sparkles" />
            <Kometka width={360} priority alt="Кометка, талисман сайта, машет рукой" />
            <p className="hero-bubble">Привет! Я Кометка. Полетели по темам?</p>
          </div>
        </div>
      </section>

      <div className="home-bands">
        <section className="home-band home-band--tint" aria-labelledby="subjects-title">
          <Stardust className="band-dust" />
          <Constellation className="band-art band-art--left sky-draw" />
          <div className="container">
            <SectionHead id="subjects-title" glyph="▦" tone="primary" title="Предметы по классам" />
            <SubjectTabs summaries={summaries} />
          </div>
        </section>

        <section className="home-band" aria-labelledby="trainers-title">
          <Stardust className="band-dust band-dust--flip" />
          <Orbit className="band-art band-art--right hero-orbit" />
          <div className="container">
            <SectionHead id="trainers-title" glyph="★" tone="star" title="Тренажёры">
              <Link to={paths.trainers()}>Все тренажёры</Link>
            </SectionHead>
            <div className="trainer-cards">
              <div className="card trainer-card">
                <div>
                  <h3>{multiplication.name}</h3>
                  <p>{multiplication.description}</p>
                  <Link className="btn btn--star" to={paths.trainer(multiplication)}>
                    Тренировать умножение
                  </Link>
                </div>
                <MultiplicationSample />
              </div>
              {otherTrainers.map((t) =>
                t.status === "ready" ? (
                  <div key={t.id} className="card trainer-card">
                    <div>
                      <h3>{t.name}</h3>
                      <p>{t.description}</p>
                      <Link className="btn btn--star" to={paths.trainer(t)}>
                        Открыть тренажёр
                      </Link>
                    </div>
                    {t.id === "english-words" ? <EnglishWordsSample /> : null}
                  </div>
                ) : (
                  <div key={t.id} className="card card--muted trainer-card trainer-card--soon">
                    <div>
                      <h3>{t.name}</h3>
                      <p>{t.description}</p>
                      <span className="soon">Скоро</span>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        </section>

        <section className="home-band home-band--tint" aria-labelledby="for-all-title">
          <Stardust className="band-dust" />
          <PlanetArt className="band-art band-art--right" />
          <div className="container">
            <SectionHead id="for-all-title" glyph="◆" tone="game" title="Для всех" />
            <p className="muted">Тесты не по школьной программе, а просто для интереса.</p>
            <div className="grid">
              {forAll.subjects.map((s) => (
                <SubjectCard key={s.id} group={forAll} subject={s} summary={summaries[summaryKey(forAll, s)]} />
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

function SectionHead({
  id,
  glyph,
  tone,
  title,
  children,
}: {
  id: string;
  glyph: string;
  tone: "primary" | "star" | "game";
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="section-head">
      <h2 id={id} className="section-head-title">
        <span className="section-head-icon" data-tone={tone} aria-hidden="true">
          {glyph}
        </span>
        {title}
      </h2>
      {children ? <div className="section-head-side">{children}</div> : null}
    </div>
  );
}
