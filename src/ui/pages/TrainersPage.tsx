import { Link } from "react-router-dom";
import { TRAINERS } from "../../content/catalog";
import { paths } from "../../content/paths";
import { Crumbs } from "../components/Crumbs";
import { EnglishWordsSample } from "../components/EnglishWordsSample";
import { MultiplicationSample } from "../components/MultiplicationSample";
import { Seo } from "../seo/Seo";

const crumbs = [
  { name: "Главная", path: paths.home() },
  { name: "Тренажёры", path: paths.trainers() },
];

function SampleFor({ id }: { id: string }) {
  if (id === "multiplication") return <MultiplicationSample />;
  if (id === "english-words") return <EnglishWordsSample />;
  return null;
}

export function Component() {
  return (
    <div className="container page">
      <Seo
        title="Тренажёры"
        description="Тренажёры для школьников: таблица умножения и английские слова."
        path={paths.trainers()}
        crumbs={crumbs}
      />
      <Crumbs items={crumbs} />
      <header className="page-head">
        <h1>Тренажёры</h1>
        <p className="lead">Тренируйся, как в игре: короткие заходы, очки и прогресс за каждым верным ответом.</p>
      </header>
      <div className="trainer-cards">
        {TRAINERS.map((t) =>
          t.status === "ready" ? (
            <div key={t.id} className="card trainer-card">
              <div>
                <h3>{t.name}</h3>
                <p>{t.description}</p>
                <Link className="btn btn--star" to={paths.trainer(t)}>
                  Открыть тренажёр
                </Link>
              </div>
              <SampleFor id={t.id} />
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
  );
}
