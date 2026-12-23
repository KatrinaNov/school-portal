# Схема данных контента

Каждый предмет хранит контент в одном файле: **`data/<groupId>/<subjectId>/content.json`**.
Типы описаны в `src/content/types.ts`, проверка — `npm run validate:data`.

## Корень

| Поле | Тип | Обязательное | Описание |
|------|-----|--------------|----------|
| `version` | number | да | Версия схемы (`1`). |
| `meta` | object | да | `{ classId, subjectId, title, updated? }`. `classId`/`subjectId` должны совпадать с папками. |
| `paragraphs` | array | да | Темы (параграфы). |
| `quizzes` | array | да | Тесты с вопросами. |

## Темы (`paragraphs[]`)

| Поле | Тип | Описание |
|------|-----|----------|
| `id` | string | Идентификатор темы (используется в URL). |
| `title` | string | Заголовок темы. |
| `summary` | string? | Короткое описание. |
| `image` | string \| null | Картинка темы (`media/...`). |
| `sections[]` | array | Разделы: `{ id?, title?, content?, image? }`. |
| `dates[]` | array | Даты: `{ id?, year, event, image? }`. |
| `terms[]` | array | Термины: `{ id, term, definition, image }`. |
| `people[]` | array | Персоны: `{ id, name, description?, image? }`. |
| `quizzes[]` | array | Ссылки на тесты: `{ id, title?, source? }` (id из корневого `quizzes[]`). |

## Тесты (`quizzes[]`)

| Поле | Тип | Описание |
|------|-----|----------|
| `id` | string | Идентификатор теста (URL). |
| `title` | string | Название. |
| `source` | string? | Источник (`manual`, `dates`, `terms`, `people`, `combined`…). |
| `difficulty` | string? | Сложность. |
| `flow` | `"batch"`? | Пакетный режим: экран из `batchSize` вопросов, затем следующий. |
| `batchSize` | number? | Размер пачки для `flow: "batch"`. |
| `questions[]` | array | Вопросы. |

### Типы вопросов

Во всех типах `q` — текст вопроса, опционально `image` — путь относительно папки предмета (`media/foo.jpg`).

| type | Поля | Описание |
|------|------|----------|
| `choice` | `q`, `a[]`, `c`, `image?` | Один правильный вариант. `a` — строки или `{ text }`, `c` — индекс правильного (0-based). |
| `multiple_choice` | `q`, `a[]`, `c[]`, `image?` | Несколько правильных: `c` — массив индексов. |
| `match` | `q`, `pairs[][]` | Пары `[левое, правое]`; правая колонка перемешивается при показе. |
| `fill_words` | `q`, `answers[]` | Вставка слов по порядку пропусков (`___`), проверка без учёта регистра. |
| `input` | `q`, `answer` | Ввод ответа, проверка без учёта регистра и пробелов по краям. |

## Разметка в текстах

В `content` разделов поддерживаются `**жирный**`, `*курсив*` и переносы строк `\n`.

## Изображения

Файлы лежат в `data/<groupId>/<subjectId>/media/`, в JSON указывается относительный путь `media/имя-файла.jpg`.
При сборке `viteStaticCopy` копирует `data/*/*/media/*` в `dist/data/...`.

## Добавление класса или предмета

1. Добавьте запись в `GROUPS` в `src/content/catalog.ts` (`id`, `slug`, `name`, `icon`, `status`, при необходимости `trainers`, `quizzesOnly`).
2. Создайте `data/<groupId>/<subjectId>/content.json` (папка и `id` должны совпадать).
3. Запустите `npm run validate:data` и `npm run build`.
