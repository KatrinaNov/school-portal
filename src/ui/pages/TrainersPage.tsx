import { Link } from "react-router-dom";
import { TRAINERS } from "../../content/catalog";
import { paths } from "../../content/paths";
import { Crumbs } from "../components/Crumbs";
import { Seo } from "../seo/Seo";

const crumbs = [
  { name: "Главная", path: paths.home() },
  { name: "Тренажёры", path: paths.trainers() },
];

export function Component() {
  return (
    <div className="container page">
      <Seo
        title="Тренажёры"
        description="Тренажёры для школьников: таблица умножения уже работает, английские слова готовятся."
        path={paths.trainers()}
        crumbs={crumbs}
      />
      <Crumbs items={crumbs} />
      <header className="page-head">
        <h1>Тренажёры</h1>
        <p className="lead">Короткие тренировки отдельно от тем и тестов. Регистрация не нужна.</p>
      </header>
      <div className="grid">
        {TRAINERS.map((t) =>
          t.status === "ready" ? (
            <Link key={t.id} className="card subject-card" to={paths.trainer(t)}>
              <span>
                <span className="card-title">{t.name}</span>
                <span className="card-meta">{t.description}</span>
              </span>
            </Link>
          ) : (
            <div key={t.id} className="card card--muted subject-card">
              <span>
                <span className="card-title">{t.name}</span>
                <span className="card-meta">{t.description}</span>
                <span className="soon">Скоро</span>
              </span>
            </div>
          )
        )}
      </div>
    </div>
  );
}
