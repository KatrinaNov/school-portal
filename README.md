# Созвездие тем

Статический учебный портал для школьников: темы с конспектами, тесты с проверкой и тренажёры (таблица умножения, английские слова). React 19 + `vite-react-ssg`, контент хранится в JSON, сборка публикуется на GitHub Pages.

Живой сайт: https://katrinanov.github.io/school-portal/

## Требования

- Node.js 20+
- npm

## Команды

```bash
npm install                # установка зависимостей
npm run dev                # dev-сервер: http://localhost:5173/school-portal/
npm run build              # статическая сборка в dist/ + sitemap.xml
npm run preview            # локальный предпросмотр собранного dist/
npm test                   # Jest (legacy quiz-engine) + Vitest (src/**/*.test.ts)
npm run typecheck          # tsc --noEmit
npm run lint               # ESLint
npm run format             # Prettier --write
npm run format:check       # Prettier --check
npm run validate:data      # проверка data/*/*/content.json
npm run unify:data         # нормализация content.json (id, обязательные массивы)
npm run optimize:images    # пересборка public/media и иконок из design/
npm run optimize:redesign  # пересборка ассетов главной из design/hero-assets и design/redesign
```

## Структура

```
data/                        контент: data/<group>/<subject>/content.json + media/
public/                      статика: иконки, media, manifest.webmanifest, robots.txt
design/                      исходники иллюстраций и мокапов
scripts/                     сборка sitemap, оптимизация картинок, валидация контента
src/
  routes.tsx                 список маршрутов (SSG)
  content/                   каталог классов/предметов, загрузчики данных, логика тестов
  core/site.ts               SITE, assetUrl(), absoluteUrl() с учётом base path
  services/trainers/         логика тренажёров (умножение, английские слова, прогресс)
  quiz-engine/               legacy-движок тестов (используется только в Jest-тестах)
  styles/                    токены, общие стили, cosmic.css (главная), trainer.css и др.
  ui/
    components/              общие компоненты (SubjectBadge, Kometka, переводы и т.д.)
    layout/                  Header, Footer, Layout, ThemeToggle, CookieNotice
    pages/                   страницы (HomePage, GroupPage, SubjectPage, QuizPage…)
    seo/                     Seo-компонент (title, meta, JSON-LD)
```

## Контент

- Классы, предметы, слагы, статусы и тренажёры описаны в `src/content/catalog.ts` (`GROUPS`).
- Контент предмета лежит в `data/<groupId>/<subjectId>/content.json` (id предмета должен совпадать с именем папки).
- Схема описана в `docs/data-schema.md`, инструкция по добавлению материалов — в `docs/CONTENT-GUIDE.md`.
- После правок запускайте `npm run validate:data`.

## Ассеты

- `npm run optimize:images` — `design/mascot/`, `design/icons/` и др. → `public/media/`, `public/icons/`.
- `npm run optimize:redesign` — `design/hero-assets/` (фон героя, Кометка, ракета, фон футера) и `design/redesign/` (иконки предметов) → `public/media/redesign/`.
- `design/combined-mockup.png` — макет главной страницы.
- В `index.html` пути к иконкам и манифесту используют `%BASE_URL%`, чтобы работать под `/school-portal/`.

## Деплой

Push в `main` запускает workflow `.github/workflows/pages.yml`: `npm ci` → `npm run build` → публикация `dist/` через GitHub Actions. В настройках репозитория источник GitHub Pages должен быть **GitHub Actions** (не ветка), иначе параллельный legacy-деплой может выложить исходники вместо собранного сайта.

Base path берётся из `VITE_SITE_URL` (по умолчанию `https://katrinanov.github.io/school-portal/`). В `index.html` и `src/core/site.ts` не хардкодьте ведущий слэш для ассетов — используйте `assetUrl()` или `%BASE_URL%`.

## Документация

- `DESIGN.md` — визуальный язык, палитра, типографика, форма.
- `docs/data-schema.md` — схема `content.json`.
- `docs/CONTENT-GUIDE.md` — как добавлять предметы, темы, тесты и изображения.
- `docs/SECURITY.md` — модель безопасности статического сайта.
- `docs/CODE_REVIEW.md` — актуальный обзор кода и известные точки роста.
- `AGENTS.md` — краткая памятка для агентов/разработчиков.
