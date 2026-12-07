import { Link } from "react-router-dom";
import { paths } from "../../content/paths";
import { Crumbs } from "../components/Crumbs";
import { Seo } from "../seo/Seo";

const crumbs = [
  { name: "Главная", path: paths.home() },
  { name: "Тренажёры", path: paths.trainers() },
  { name: "Английские слова", path: "/trenazhery/anglijskie-slova/" },
];

export function Component() {
  return (
    <div className="container page">
      <Seo
        title="Английские слова"
        description="Тренажёр английских слов по классам ещё готовится."
        path="/trenazhery/anglijskie-slova/"
        crumbs={crumbs}
        noindex
      />
      <Crumbs items={crumbs} />
      <div className="state">
        <h1>Английские слова</h1>
        <p>Тренажёр по классам ещё готовится: карточки, выбор перевода и написание слов. Списков слов пока нет.</p>
        <span className="soon">Скоро</span>
        <Link className="btn btn--secondary" to={paths.trainers()}>
          К тренажёрам
        </Link>
      </div>
    </div>
  );
}
