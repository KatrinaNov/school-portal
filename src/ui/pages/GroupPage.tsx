import { useEffect } from "react";
import { Link, useLoaderData, useParams } from "react-router-dom";
import { reachGoal } from "../../analytics";
import { findGroup, findTrainer, groupHasContent, openSubjects, readySubjects, type TrainerId } from "../../content/catalog";
import { summaryKey, type SummariesData } from "../../content/pageData";
import { paths } from "../../content/paths";
import { Crumbs } from "../components/Crumbs";
import { SubjectCard } from "../components/SubjectCard";
import { Seo } from "../seo/Seo";
import { Component as NotFound } from "./NotFoundPage";

export function Component() {
  const { groupSlug } = useParams();
  const group = findGroup(groupSlug);
  const data = useLoaderData() as SummariesData | null;

  useEffect(() => {
    if (group?.kind === "class") reachGoal("class_open", { class: group.id });
  }, [group]);

  if (!group) return <NotFound />;

  const summaries = data?.summaries ?? {};
  const hasContent = groupHasContent(group);
  const isClass = group.kind === "class";
  const subjects = openSubjects(group);
  const hasLessons = readySubjects(group).some((subject) => !subject.quizzesOnly);
  const trainerIds = [...new Set(subjects.flatMap((s) => s.trainers ?? []))] as TrainerId[];
  const trainers = trainerIds.map(findTrainer).filter((t) => t.status === "ready");
  const subjectNames = subjects.map((s) => s.name.toLowerCase()).join(", ");

  const title = isClass ? `${group.name}: темы и тесты онлайн` : "Тесты для всех";
  const description = isClass
    ? `Темы и тесты для ${group.label} класса: ${subjectNames}. Конспекты параграфов, проверка ответов и тренажёры.`
    : "Тесты и задания не по школьной программе, а просто для интереса.";
  const crumbs = [
    { name: "Главная", path: paths.home() },
    { name: group.name, path: paths.group(group) },
  ];

  return (
    <div className="container page">
      <Seo title={title} description={description} path={paths.group(group)} crumbs={crumbs} noindex={!hasContent} />
      <Crumbs items={crumbs} />
      <header className="page-head">
        <h1>{isClass ? `${group.name}` : "Для всех"}</h1>
        <p className="lead">
          {isClass
            ? hasLessons
              ? "Выбери предмет: внутри темы с конспектом и тесты для проверки."
              : hasContent
                ? "Выбери предмет."
                : "Материалы для этого класса готовятся. Скоро здесь появятся темы и тесты."
            : "Тесты не по школьной программе, а просто для интереса."}
        </p>
      </header>

      {subjects.length > 0 ? (
        <section aria-label="Предметы">
          <div className="grid group-subjects">
            {subjects.map((s) => (
              <SubjectCard key={s.id} group={group} subject={s} summary={summaries[summaryKey(group, s)]} headingLevel="h2" />
            ))}
          </div>
        </section>
      ) : null}

      {trainers.length > 0 ? (
        <section className="section" aria-labelledby="group-trainers">
          <h2 id="group-trainers">Тренажёры для этого класса</h2>
          <ul className="row-list">
            {trainers.map((t) => (
              <li key={t.id}>
                <Link className="row-link" to={paths.trainerFor(group, t)}>
                  {t.name}
                  <span className="row-link-meta">{t.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
