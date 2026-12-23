# Code Review

Обзор актуального состояния проекта (декабрь 2026). Прошлая версия документа описывала удалённую vanilla-JS реализацию и заменена.

## Что проверено

- `src/` (страницы, компоненты, стили, логика контента и тренажёров), `scripts/`, `public/`, `data/`, `design/`, конфиги и документация.
- `npm run typecheck`, `npm test` (Jest + Vitest), `npm run lint`, `npm run validate:data`, `npm run build`.
- Фактические сборки: поиск неиспользуемых файлов, CSS-классов, зависимостей и медиа.

## Исправлено при чистке

- **Мёртвый CSS:** из `cosmic.css` удалены неиспользуемые классы (`.cosmic-trainer-title`, `.cosmic-subject-meta`, `.cosmic-class-link`, `.cosmic-for-all`, `.cosmic-trainers-link`, `.cosmic-puff`); из `home.css` — старые стили героя/лент/табов (остались только стили страницы тренажёров и `.mini-demo*`); из `sky.css` — неиспользуемые анимации `.hero-orbit`/`.hero-sparkles`.
- **Мёртвый код:** из `Header.tsx` убран класс `nav-link--active` (его не было в CSS) — активный раздел теперь помечается `aria-current="page"`, как и остальные пункты меню. В `QuizPage.tsx` удалены неиспользуемые пропсы `groupId`/`subjectId`, в `multiplication.ts` — неиспользуемый параметр.
- **Неиспользуемые ассеты:** удалены 8 неиспользуемых файлов из `public/media/redesign/` (старые `clouds*`, `hero-art`, `kometka-*`, `rocket-*`, `space-bg`), соответствующие исходники из `design/` и генерация из `scripts/optimize-redesign.mjs`; удалён корневой `assets/media/comet-boy-3d.png` (1.2 МБ, не использовался).
- **Одноразовые скрипты и мокапы:** удалены `scripts/add-*.mjs`, `generate-hero-assets.mjs`, `generate-home-mockup.mjs`, `design/homepage-mockup.*`, альтернативные фоны в `design/hero-assets/` (~30 МБ).
- **Legacy-данные:** удалены неиспользуемые `data/*/*/paragraphs.json` и `quiz-*.json` (рантайм читает только `content.json`), а также `data/schema-v1.json` и `data/school-portal-data-initial.json`.
- **Зависимости:** удалены неиспользуемые `@fontsource/nunito` и `@fontsource/unbounded` (шрифты проекта — Inter и Playfair Display).
- **ESLint:** в конфиг добавлены глобалы для `scripts/*.mjs` (`Buffer`, `URL`) и `src/quiz-engine` (`module`, `global`), ошибки линта устранены.
- **`public/robots.txt`** был пустым (0 байт) — добавлен корректный файл с ссылкой на `sitemap.xml`.
- **Документация:** переписаны `README.md`, `DESIGN.md`, `AGENTS.md`, `docs/CONTENT-GUIDE.md`, `docs/data-schema.md`, `docs/SECURITY.md`; удалены устаревшие `docs/CODE_REVIEW.md` (старая версия) и `docs/ROADMAP.md` (описывал ранний vanilla-прототип).

## Найденные проблемы и рекомендации

### 1. SSR/hydration (исправлено ранее)

- `EnglishWordsSample` использовал `Math.random()` в начальном состоянии → несовпадение серверной и клиентской разметки. Сейчас первый раунд детерминированный, перемешивание — только в обработчиках клика. Аналогичное требование действует для любых новых интерактивных компонентов на главной.

### 2. Ссылка «Предметы» в шапке

Переход `<Link to="/#subjects">` с внутренней страницы (проверено с `/3-klass/`) корректно приводит к секции предметов на главной (hash `#subjects`, прокрутка к секции). Отдельного обработчика не требуется.

### 3. Демо-слова в `EnglishWordsSample`

12 пар слов захардкожены в компоненте и дублируют `data/trainers/english-words/7.json`. Это сознательный компромисс (не тянуть весь датасет в бандл главной), но при изменении данных пример может разойтись с тренажёром. Вариант: держать общий маленький JSON-словарь (`data/trainers/english-words/demo.json`) и импортировать его в оба места.

### 4. `src/quiz-engine/*.js`

Legacy-движок импортируется только Jest-тестами и не используется приложением; логика продублирована в TS (`src/content/quizCheck.ts` и др.). Стоит либо удалить движок и его тесты, либо явно пометить как архив (сейчас так и описано в `AGENTS.md`).

### 5. `body:has(.cosmic-home)` в `cosmic.css`

Стили шапки/футера главной завязаны на `:has()` — работает в современных браузерах, но дороже при пересчёте стилей. Как альтернатива — класс на `body` из `Layout` по `location.pathname === "/"`. Приоритет низкий.

### 6. Производительность и доступность

- У всех ключевых изображений заданы `width`/`height` (меньше CLS); hero-картинки — `fetchPriority="high"`.
- Иконки предметов в `SubjectBadge` имеют `width/height=64`, но CSS растягивает до 88px — соотношение сторон сохранено, но лучше синхронизировать атрибуты с отображением.
- У табов классов есть клавиатурная навигация (стрелки/Home/End) и `aria-controls`; у live-ответов тренажёров — `aria-live="polite"`.

### 7. Тесты

Покрыта логика контента и тренажёров (Vitest 44 + Jest 39). Компоненты и SSR-рендер тестами не покрыты — можно добавить smoke-проверку сборки HTML главной (наличие секций, отсутствие `%BASE_URL%`/`Math.random`-расхождений).

### 8. Прочее

- `scripts/unify-content.mjs` всё ещё содержит ветку миграции из `paragraphs.json`; legacy-файлов больше нет, ветку можно упростить.
- `npm run format:check` падает на ~70 файлах: код в репозитории исторически не прогнан Prettier (плюс на Windows `core.autocrlf=true` даёт CRLF). Перед массовым форматированием стоит добавить в `.prettierrc.json` `"endOfLine": "auto"` и прогнать `npm run format` отдельным коммитом.
- `public/media/redesign/*.webp` пересобираются скриптом `npm run optimize:redesign`; исходники лежат в `design/hero-assets/` (4 файла) и `design/redesign/` (6 иконок предметов).
- `dist/` и `node_modules/` в `.gitignore`; крупные исходники дизайна (`design/hero-assets/*.png`, `design/redesign/*.png`) занимают ~20 МБ — при желании их можно вынести в Git LFS или внешнее хранилище.
