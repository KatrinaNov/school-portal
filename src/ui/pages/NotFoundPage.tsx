import { Link } from "react-router-dom";
import { paths } from "../../content/paths";
import { Kometka } from "../components/Kometka";
import { Sparkles } from "../components/Sky";
import { Seo } from "../seo/Seo";

export function Component() {
  return (
    <div className="container page">
      <Seo
        title="Страница не найдена"
        description="Такой страницы на Созвездии тем нет."
        path="/404/"
        noindex
      />
      <div className="not-found">
        <div className="state">
          <h1>Страница не найдена</h1>
          <p>Кометка смотрела в эту сторону, но темы здесь нет. Вернись на главную и выбери класс.</p>
          <Link className="btn" to={paths.home()}>
            На главную
          </Link>
        </div>
        <div className="not-found-art">
          <Sparkles className="not-found-sparkles" />
          <Kometka width={220} mood="thinking" alt="Кометка ищет страницу" />
        </div>
      </div>
    </div>
  );
}
