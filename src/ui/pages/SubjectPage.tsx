import { useEffect, useState } from "react";
import { Link, useLoaderData, useParams } from "react-router-dom";
import { findGroup, findSubject, findTrainer } from "../../content/catalog";
import { quizDisplayTitle, type SubjectPageData } from "../../content/pageData";
import { paths } from "../../content/paths";
import { hasQuizStar, quizLevelsKey, readQuizLevels } from "../../content/quizLevels";
import { Crumbs } from "../components/Crumbs";
import { Constellation } from "../components/Sky";
import { SubjectBadge } from "../components/SubjectBadge";
import { summaryText } from "../components/SubjectCard";
import { plural } from "../format";
import { Seo } from "../seo/Seo";
import { Component as NotFound } from "./NotFoundPage";

export function Component() {
  const { groupSlug, subjectSlug } = useParams();
  const group = findGroup(groupSlug);
  const subject = findSubject(group, subjectSlug);
  const data = useLoaderData() as SubjectPageData | null;
  const quizIds = data?.quizzes.map((quiz) => quiz.id).join("\n") ?? "";
  const [starred, setStarred] = useState<string[]>([]);
  useEffect(() => {
    if (!group || !subject) return;
    const ids = quizIds ? quizIds.split("\n") : [];
    setStarred(ids.filter((id) => hasQuizStar(readQuizLevels(quizLevelsKey(group.id, subject.id, id)))));
  }, [group, subject, quizIds]);
  if (!group || !subject || !data) return <NotFound />;

  const isClass = group.kind === "class";
  const heading = isClass ? `${subject.name}, ${group.name}` : subject.name;
  const quizTitle = new Map(data.quizzes.map((q) => [q.id, q.title]));
  const trainers = (subject.trainers ?? []).map(findTrainer).filter((t) => t.status === "ready");
  const counts = summaryText({ topics: data.topics.length, quizzes: data.quizzes.length });
  const trainerNames = trainers.map((t) => t.name).join(", ");
  const lead = counts || trainerNames;

  const place = isClass ? `${subject.name} для ${group.label} класса` : subject.name;
  const description = counts
    ? `${place} онлайн: ${counts}. Читай тему и сразу проверяй себя.`
    : `${place}: ${trainerNames}.`;
  const crumbs = [
    { name: "Главная", path: paths.home() },
    { name: group.name, path: paths.group(group) },
    { name: subject.name, path: paths.subject(group, subject) },
  ];

  return (
    <div className="container page">
      <Seo title={heading} description={description} path={paths.subject(group, subject)} crumbs={crumbs} />
      <Crumbs items={crumbs} />
      <header className="page-head subject-head">
        <SubjectBadge icon={subject.icon} />
        <div>
          <h1>{heading}</h1>
          <p className="lead">{lead}</p>
        </div>
      </header>

      {trainers.length > 0 ? (
        <section className="section" aria-labelledby="subject-trainers">
          <h2 id="subject-trainers">Тренажёры</h2>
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

      {data.topics.length > 0 ? (
        <section className="section" aria-labelledby="subject-topics">
          <div className="section-head">
            <h2 id="subject-topics">Темы</h2>
            <Constellation className="topic-constellation sky-draw" />
          </div>
          <ol className="constellation">
            {data.topics.map((t) => (
              <li key={t.id} className="constellation-item">
                <div className="card">
                  <Link to={paths.topic(group, subject, t.id)} className="card-title">
                    {t.title}
                  </Link>
                  {t.summary ? <span className="card-meta">{t.summary}</span> : null}
                  {t.quizIds.length > 0 ? (
                    <div className="constellation-quizzes">
                      {t.quizIds
                        .filter((id) => quizTitle.has(id))
                        .map((id) => (
                          <Link key={id} to={paths.quiz(group, subject, id)}>
                            {quizTitle.get(id)}
                          </Link>
                        ))}
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {data.topics.length > 0 || data.quizzes.length > 0 ? (
        <section className="section" aria-labelledby="subject-quizzes">
          <h2 id="subject-quizzes">Тесты</h2>
          {data.quizzes.length === 0 ? (
            <div className="state">
              <p>Тестов по этому предмету пока нет. Загляни позже или открой темы выше.</p>
            </div>
          ) : (
            <ul className="row-list">
              {data.quizzes.map((q) => (
                <li key={q.id}>
                  <Link className="row-link" to={paths.quiz(group, subject, q.id)}>
                    <span className="row-link-name">
                      {quizDisplayTitle(q.title, q.source)}
                      {starred.includes(q.id) ? <span className="quiz-star" role="img" aria-label="Звезда" /> : null}
                    </span>
                    <span className="row-link-meta">
                      {q.batch
                        ? `по ${q.batch} ${plural(q.batch, "вопрос", "вопроса", "вопросов")}`
                        : `${q.questions} ${plural(q.questions, "вопрос", "вопроса", "вопросов")}`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
