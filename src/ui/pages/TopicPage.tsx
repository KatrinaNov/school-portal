import { Link, useLoaderData, useParams } from "react-router-dom";
import { findGroup, findSubject } from "../../content/catalog";
import { mediaUrl } from "../../content/media";
import type { TopicPageData } from "../../content/pageData";
import { paths } from "../../content/paths";
import { SITE, absoluteUrl } from "../../core/site";
import { Crumbs } from "../components/Crumbs";
import { plural } from "../format";
import { Seo } from "../seo/Seo";
import { Component as NotFound } from "./NotFoundPage";

function clip(text: string, max = 155) {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).replace(/[\s,.;:]+\S*$/, "")}…`;
}

export function Component() {
  const { groupSlug, subjectSlug } = useParams();
  const group = findGroup(groupSlug);
  const subject = findSubject(group, subjectSlug);
  const data = useLoaderData() as TopicPageData | null;
  if (!group || !subject || !data) return <NotFound />;

  const { topic, quizzes, prev, next, imageSizes } = data;
  const isClass = group.kind === "class";
  const sections = (topic.sections ?? []).filter((s) => s.title || s.content || s.image);
  const firstText = sections.find((s) => s.content)?.content ?? "";
  const description = clip(
    topic.summary ||
      firstText ||
      `${topic.title}: конспект темы${isClass ? ` по предмету «${subject.name}» для ${group.label} класса` : ""}.`
  );
  const path = paths.topic(group, subject, topic.id);
  const crumbs = [
    { name: "Главная", path: paths.home() },
    { name: group.name, path: paths.group(group) },
    { name: subject.name, path: paths.subject(group, subject) },
    { name: topic.title, path },
  ];

  const image = (value?: string | null, className = "topic-image") => {
    const src = mediaUrl(group, subject, value);
    if (!src) return null;
    const size = value ? imageSizes[value] : undefined;
    return (
      <img
        className={className}
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        width={size?.width}
        height={size?.height}
      />
    );
  };

  return (
    <div className="container page">
      <Seo
        title={isClass ? `${topic.title}: ${subject.name.toLowerCase()}, ${group.label} класс` : topic.title}
        description={description}
        path={path}
        crumbs={crumbs}
        ogType="article"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "LearningResource",
          name: topic.title,
          description,
          url: absoluteUrl(path),
          inLanguage: "ru",
          learningResourceType: "конспект",
          ...(isClass ? { educationalLevel: `${group.label} класс`, about: subject.name } : {}),
          isAccessibleForFree: true,
          provider: { "@type": "Organization", name: SITE.name, url: SITE.url },
        }}
      />
      <Crumbs items={crumbs} />

      <article className="topic">
        <header className="page-head">
          <h1>{topic.title}</h1>
          {topic.summary ? <p className="lead">{topic.summary}</p> : null}
        </header>

        {image(topic.image)}

        {sections.map((s, i) => (
          <section key={s.id ?? i} className="topic-section">
            {s.title ? <h2>{s.title}</h2> : null}
            {image(s.image)}
            {s.content ? <p className="topic-section-text">{s.content}</p> : null}
          </section>
        ))}

        {topic.dates?.length ? (
          <section className="topic-section" aria-labelledby="topic-dates">
            <h2 id="topic-dates">Даты</h2>
            <dl className="term-list term-list--dates">
              {topic.dates.map((d, i) => (
                <div key={d.id ?? i}>
                  <dt>{d.year}</dt>
                  <dd>{d.event}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        {topic.terms?.length ? (
          <section className="topic-section" aria-labelledby="topic-terms">
            <h2 id="topic-terms">Термины</h2>
            <dl className="term-list">
              {topic.terms.map((t) => (
                <div key={t.id}>
                  <dt>{t.term}</dt>
                  <dd>{t.definition}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        {topic.people?.length ? (
          <section className="topic-section" aria-labelledby="topic-people">
            <h2 id="topic-people">Персоны</h2>
            <dl className="term-list">
              {topic.people.map((p) => (
                <div key={p.id ?? p.name}>
                  <dt>{p.name}</dt>
                  {p.description ? <dd>{p.description}</dd> : null}
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        {quizzes.length > 0 ? (
          <section className="topic-check" aria-labelledby="topic-check">
            <h2 id="topic-check">Проверь себя</h2>
            <ul className="row-list">
              {quizzes.map((q) => (
                <li key={q.id}>
                  <Link className="row-link" to={paths.quiz(group, subject, q.id)}>
                    {q.title}
                    <span className="row-link-meta">
                      {q.questions} {plural(q.questions, "вопрос", "вопроса", "вопросов")}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {prev || next ? (
          <nav className="pager" aria-label="Соседние темы">
            {prev ? (
              <Link className="card" to={paths.topic(group, subject, prev.id)} rel="prev">
                <small>Предыдущая тема</small>
                {prev.title}
              </Link>
            ) : null}
            {next ? (
              <Link className="card pager-next" to={paths.topic(group, subject, next.id)} rel="next">
                <small>Следующая тема</small>
                {next.title}
              </Link>
            ) : null}
          </nav>
        ) : null}
      </article>
    </div>
  );
}
