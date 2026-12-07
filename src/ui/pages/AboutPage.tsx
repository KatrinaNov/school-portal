import { paths } from "../../content/paths";
import { SITE } from "../../core/site";
import { Kometka } from "../components/Kometka";
import { Crumbs } from "../components/Crumbs";
import { Seo } from "../seo/Seo";

const crumbs = [
  { name: "Главная", path: paths.home() },
  { name: "О проекте", path: paths.about() },
];

export function Component() {
  return (
    <div className="container page">
      <Seo
        title="О проекте"
        description={`${SITE.name} собирает темы, тесты и тренажёры для школьников. Регистрация не нужна.`}
        path={paths.about()}
        crumbs={crumbs}
      />
      <Crumbs items={crumbs} />
      <article className="prose">
        <header className="page-head">
          <h1>О проекте</h1>
          <p className="lead">Школьные темы, короткие тесты и тренажёры. Бесплатно и без регистрации.</p>
        </header>
        <Kometka width={220} mood="encouraging" alt="Кометка рассказывает о проекте" />
        <p>
          Материалы собраны по школьной программе: конспект темы, проверка тестом и отдельный тренажёр, когда предмет
          этого просит.
        </p>
        <h2>Как устроен сайт</h2>
        <ul>
          <li>Класс, потом предмет, потом тема или тест.</li>
          <li>Тренажёры живут отдельно: таблица умножения уже работает, английские слова ещё готовятся.</li>
          <li>Раздел «Для всех» не привязан к классу. Сейчас там тесты по Minecraft.</li>
          <li>Карточка с пометкой «Скоро» означает, что предмет в плане, а материалов ещё нет.</li>
        </ul>
        <h2>Кометка</h2>
        <p>
          Кометка встречает на главной и приходит с результатом теста. Это талисман сайта, а не персонаж из учебника.
        </p>
      </article>
    </div>
  );
}
