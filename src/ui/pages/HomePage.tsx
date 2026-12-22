import { Link } from "react-router-dom";
import { CLASS_GROUPS, GROUPS, TRAINERS, groupHasContent } from "../../content/catalog";
import { paths } from "../../content/paths";
import { SITE, absoluteUrl, assetUrl } from "../../core/site";
import { SubjectBadge } from "../components/SubjectBadge";
import { SubjectTabs } from "../components/HomeSubjects";
import { MultiplicationSample } from "../components/MultiplicationSample";
import { EnglishWordsSample } from "../components/EnglishWordsSample";
import { Seo } from "../seo/Seo";

const forAll = GROUPS.find((g) => g.kind === "collection")!;

export function Component() {
  const multiplication = TRAINERS.find((t) => t.id === "multiplication")!;
  const english = TRAINERS.find((t) => t.id === "english-words")!;

  return (
    <div className="cosmic-home">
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

      <section className="cosmic-hero" aria-labelledby="home-title">
        <img
          className="cosmic-hero-bg"
          src={assetUrl("media/redesign/hero-bg.webp")}
          alt=""
          aria-hidden="true"
          width={1920}
          height={900}
          fetchPriority="high"
          decoding="async"
        />
        <div className="cosmic-hero-art">
          <img
            className="cosmic-hero-rocket"
            src={assetUrl("media/redesign/hero-rocket.webp")}
            alt=""
            width={183}
            height={240}
            decoding="async"
          />
          <img
            className="cosmic-hero-kometka"
            src={assetUrl("media/redesign/hero-kometka.webp")}
            alt="Кометка сидит на астероиде и машет рукой, рядом летит ракета"
            width={540}
            height={496}
            fetchPriority="high"
            decoding="async"
          />
        </div>
        <div className="container cosmic-hero-inner">
          <div className="cosmic-hero-copy">
            <h1 id="home-title">
              <span>Темы, тесты </span>
              <span>и тренажёры </span>
              <span>для школьников</span>
            </h1>
            <p className="cosmic-intro">
              <span>Выбери класс, прочитай тему, проверь себя </span>
              <span>тестом и потренируйся на скорость. </span>
              <span>Без регистрации и бесплатно.</span>
            </p>
            <div className="cosmic-class-chips">
              {CLASS_GROUPS.filter(groupHasContent).map((group) => (
                <Link key={group.id} className="cosmic-class-chip" to={paths.group(group)}>
                  {group.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="cosmic-subject-section" id="subjects" aria-labelledby="subjects-title">
        <div className="container">
          <h2 id="subjects-title" className="cosmic-section-title">
            Предметы по классам
          </h2>
          <SubjectTabs />
        </div>
      </section>

      <section className="cosmic-trainers" id="trainers" aria-labelledby="trainers-title">
        <div className="container cosmic-trainer-content">
          <div className="cosmic-trainer-head">
            <h2 id="trainers-title">Тренажёры</h2>
            <Link to={paths.trainers()}>Все тренажёры</Link>
          </div>
          <div className="cosmic-trainer-grid">
            <article className="cosmic-trainer">
              <h3>{multiplication.name}</h3>
              <p>Проверь, насколько уверенно ты знаешь таблицу умножения.</p>
              <MultiplicationSample />
              <Link className="cosmic-trainer-btn" to={paths.trainer(multiplication)}>
                Начать
              </Link>
            </article>
            <article className="cosmic-trainer">
              <h3>{english.name}</h3>
              <p>Выучи полезные английские слова и проверь их в быстром тесте.</p>
              <EnglishWordsSample />
              <Link className="cosmic-trainer-btn" to={paths.trainer(english)}>
                Начать
              </Link>
            </article>
          </div>

          <div className="cosmic-for-all-block">
            <h2>Для всех</h2>
            <Link className="cosmic-for-all-card" to={paths.group(forAll)}>
              <SubjectBadge icon="game" />
              <span>
                <span className="cosmic-for-all-name">Minecraft</span>
                <span className="cosmic-for-all-text">
                  Полезные задания и мини-игры для совместного обучения.
                </span>
              </span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
