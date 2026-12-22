# AGENTS.md

Static school portal ("Созвездие тем"): React 19 + `vite-react-ssg` static site, content stored as JSON. All UI text is Russian. Deployed to GitHub Pages under `/school-portal/`.

## Commands

- `npm run dev` — SSG dev server (port 5173)
- `npm run build` — SSG build to `dist/` + sitemap; reads `data/` at build time
- `npm test` — runs **Jest first, then Vitest** (two separate suites, see Testing)
- `npm run typecheck` — `tsc --noEmit` (`src` + `vite.config.ts`)
- `npm run lint` / `npm run format` / `npm run format:check`
- `npm run validate:data` — validates every `data/*/*/content.json`
- `npm run unify:data` — normalizes/migrates content JSON (adds ids, fills required arrays)
- `npm run optimize:images` — regenerates `public/media` + icons from `design/`

Single test:
- TypeScript: `npx vitest run src/content/quizBatch.test.ts`
- JS engine: `node node_modules/jest/bin/jest.js --config jest.config.cjs`

## Architecture

- `src/routes.tsx` declares every route. Loaders pick an implementation by environment: build-time (`import.meta.env.SSR`) uses `src/content/loaders.ts` (reads files from disk, uses `sharp` for image sizes); the browser uses `src/content/clientLoaders.ts` (fetches the JSON). **Change both when you change data loading.**
- `src/content/catalog.ts` `GROUPS` is the single source of truth for classes, subjects, slugs, statuses and trainers. `status: "soon"` hides an entry; `quizzesOnly: true` hides topics and shows only the quiz list.
- Content lives at `data/<groupId>/<subjectId>/content.json`. The loaders glob **only** `content.json` (`import.meta.glob("/data/*/*/content.json")`). Legacy `paragraphs.json` + `quiz-*.json` still sit in `data/` but are **ignored at runtime** — edit `content.json`.
- Images are referenced relative to the subject folder as `"media/foo.jpg"`. `viteStaticCopy` copies `data/*/*/media/*` into `dist/`; the build reads real dimensions via `sharp`.
- Live quiz logic is TypeScript under `src/content/` (`quizCheck.ts`, `quizBatch.ts`, `quizLevels.ts`), tested with Vitest. `src/quiz-engine/*.js` is a standalone legacy engine imported **only by its own Jest tests**, not by the app.
- `src/core/site.ts` (`assetUrl`, `absoluteUrl`) handles the base path. Base derives from `VITE_SITE_URL` (default GitHub Pages `/school-portal/`). Never hardcode leading-slash absolute asset URLs.

## Testing

Two runners with disjoint scopes:
- **Jest** (`jest.config.cjs`): only `src/quiz-engine/**/*.test.js` (the legacy engine).
- **Vitest** (`vitest.config.ts`): only `src/**/*.test.ts`.

A new `*.test.ts` under `src/quiz-engine/` will not run in Jest; a new `*.test.js` will not run in Vitest. Match the existing placement.

## Gotchas

- **`README.md` and `docs/` are largely stale.** They describe an earlier vanilla-JS version (`assets/js/`, a `data.js` CONFIG, `admin.html`, Firebase auth, hash routing, `escapeHtml`, `Api.*`, `src/firebase.js`). None of that exists now. Trust `src/` and the config files over the prose. In `docs/CONTENT-GUIDE.md`, the `content.json` schema is accurate, but the `data.js`/CONFIG and `Api.clearCache()` instructions are not.
- Adding or renaming a subject requires **two** edits: add it to `GROUPS` in `src/content/catalog.ts` **and** create `data/<groupId>/<subjectId>/content.json` (the `id` must match the folder name).
- `vite.config.ts` `onFinished` does two non-obvious GitHub-Pages fixes: copies `404/index.html` → `404.html`, and adds trailing-slash aliases to the SSG loader manifest (client clicks use trailing slashes; without the alias the page renders as "not found").
- Analytics load only in production and only when `VITE_YM_ID` / `VITE_GA_ID` are set (`src/analytics`). No-ops in dev.
- Prettier: `printWidth: 100`, double quotes, `trailingComma: "es5"`. ESLint flat config treats `src/quiz-engine/*.js` as scripts (not ES modules) and ignores `**/*.html`.
- Old hash URLs (`#/class/6/history/...`) are redirected to the new paths by `src/content/legacyRedirect.ts`.

## Content schema

Follow `docs/data-schema.md` and the schema sections of `docs/CONTENT-GUIDE.md`. Question types: `choice`, `input`, `multiple_choice`, `match`, `fill_words`. Paragraph text supports `**bold**`, `*italic*`, and `\n` newlines. Run `npm run validate:data` after editing.
