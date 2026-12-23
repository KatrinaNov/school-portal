# Инструкция по контенту

Как добавлять темы, тесты и изображения. Формат данных — в `docs/data-schema.md`.

## 1. Где лежит контент

```
data/
└── <groupId>/                 id класса из src/content/catalog.ts: 2, 3, 6, 7, 0
    └── <subjectId>/           id предмета: math, history, english, historybel, literature, minecraft…
        ├── content.json       темы и тесты предмета (единственный источник данных)
        └── media/             картинки предмета
            ├── photo1.jpg
            └── map.png
```

- Каталог классов, предметов, слагoв и статусов — **`src/content/catalog.ts`** (объект `GROUPS`). Отдельного `data.js` больше нет.
- `content.json` — единственный формат, который читают загрузчики (`src/content/loaders.ts` при сборке и `src/content/clientLoaders.ts` в браузере).
- Предмет показывается на сайте, если `status: "ready"` или у него есть готовый тренажёр (`trainers`). `status: "soon"` скрывает предмет; `quizzesOnly: true` скрывает темы и оставляет только список тестов.

## 2. Добавить тему

В `data/<groupId>/<subjectId>/content.json` в массив `paragraphs` добавьте объект:

```json
{
  "id": "19",
  "title": "§19. Причины Реформации",
  "summary": "Короткое описание темы.",
  "image": "media/reformation.jpg",
  "sections": [
    { "title": "Предпосылки", "content": "Текст раздела с **жирным** и *курсивом*." }
  ],
  "dates": [{ "year": "1517", "event": "Начало Реформации" }],
  "terms": [{ "id": "t-19-1", "term": "Индульгенция", "definition": "Определение", "image": null }],
  "people": [{ "id": "p-19-1", "name": "Мартин Лютер", "description": "Кратко о человеке" }],
  "quizzes": [{ "id": "quiz-19", "title": "Тест по §19" }]
}
```

Поля `id` темы и `id` теста используются в URL страниц.

## 3. Добавить тест

В корневой массив `quizzes` добавьте объект и при необходимости сошлитесь на него из `paragraph.quizzes`:

```json
{
  "id": "quiz-19",
  "title": "Тест по §19",
  "source": "manual",
  "questions": [
    { "type": "choice", "q": "В каком году началась Реформация?", "a": ["1517", "1492", "1521"], "c": 0 },
    { "type": "input", "q": "Кто выступил с 95 тезисами?", "answer": "Мартин Лютер" },
    { "type": "match", "q": "Сопоставьте понятия", "pairs": [["Индульгенция", "Отпущение грехов"]] },
    { "type": "fill_words", "q": "Главный принцип: ___ и ___", "answers": ["вера", "Писание"] }
  ]
}
```

Поддерживаемые типы вопросов: `choice`, `input`, `multiple_choice`, `match`, `fill_words`.
Для пакетного режима на тест: `"flow": "batch", "batchSize": 10` (экран из N вопросов, затем следующий, пул повторяется).

## 4. Изображения

- Файлы — в `data/<groupId>/<subjectId>/media/`.
- В JSON — относительный путь от папки предмета: `"media/photo.jpg"`.
- При сборке папки `media` копируются в `dist/data/...` плагином `viteStaticCopy`; размеры подставляются при сборке (sharp).

## 5. Разметка

В `sections[].content` поддерживаются `**жирный**`, `*курсив*` и переносы строк `\n` (в JSON — `\\n`).

## 6. Добавить класс или предмет

1. В `src/content/catalog.ts` добавьте класс/предмет в `GROUPS` (id, slug, name, icon, status).
2. Создайте `data/<groupId>/<subjectId>/content.json` (папка и `id` должны совпадать).
3. Проверьте: `npm run validate:data`, затем `npm run build`.

Для нового типа иконки предмета добавьте файл в `design/redesign/` (`subject-<name>.png`), обновите массив `icons` в `scripts/optimize-redesign.mjs` и карту `ICON_FILE` в `src/ui/components/SubjectBadge.tsx`.

## 7. Памятка

```bash
npm run validate:data   # проверить все data/*/*/content.json
npm run unify:data      # нормализовать content.json (id, обязательные массивы)
npm run build           # проверить сборку и страницы
```
