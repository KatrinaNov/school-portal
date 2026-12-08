import type { LoaderFunctionArgs } from "react-router-dom";
import type { RouteRecord } from "vite-react-ssg";
import { GROUPS } from "./content/catalog";
import { Layout } from "./ui/layout/Layout";

type Loaders = typeof import("./content/loaders");
type PageLoaders = Pick<Loaders, "summariesData" | "subjectPageData" | "topicPageData" | "quizPageData">;

/** Build reads files from disk. In the browser the same functions fetch the JSON assets. */
function buildTimeLoader<T>(fn: (m: PageLoaders, params: LoaderFunctionArgs["params"]) => Promise<T>) {
  return async ({ params }: LoaderFunctionArgs) => {
    const m = import.meta.env.SSR ? await import("./content/loaders") : await import("./content/clientLoaders");
    return fn(m, params);
  };
}

function buildTimePaths(fn: (m: Loaders) => Promise<string[]>) {
  return async () => {
    if (import.meta.env.SSR) {
      const m = await import("./content/loaders");
      return (await fn(m)).map((p) => p.replace(/\/$/, ""));
    }
    return [];
  };
}

export const routes: RouteRecord[] = [
  {
    path: "/",
    element: <Layout />,
    entry: "src/ui/layout/Layout.tsx",
    children: [
      {
        index: true,
        lazy: () => import("./ui/pages/HomePage"),
        loader: buildTimeLoader((m) => m.summariesData()),
      },
      { path: "trenazhery", lazy: () => import("./ui/pages/TrainersPage") },
      { path: "trenazhery/tablica-umnozheniya", lazy: () => import("./ui/pages/MultiplicationTrainerPage") },
      { path: "trenazhery/anglijskie-slova", lazy: () => import("./ui/pages/EnglishWordsPage") },
      {
        path: "trenazhery/anglijskie-slova/:gradeSlug",
        lazy: () => import("./ui/pages/EnglishWordsPage"),
        getStaticPaths: () =>
          GROUPS.filter((g) => g.kind === "class").map((g) => `/trenazhery/anglijskie-slova/${g.slug}`),
      },
      { path: "o-proekte", lazy: () => import("./ui/pages/AboutPage") },
      { path: "politika-konfidencialnosti", lazy: () => import("./ui/pages/PrivacyPage") },
      { path: "404", lazy: () => import("./ui/pages/NotFoundPage") },
      {
        path: ":groupSlug",
        lazy: () => import("./ui/pages/GroupPage"),
        loader: buildTimeLoader((m) => m.summariesData()),
        getStaticPaths: () => GROUPS.map((g) => `/${g.slug}`),
      },
      {
        path: ":groupSlug/:subjectSlug",
        lazy: () => import("./ui/pages/SubjectPage"),
        loader: buildTimeLoader((m, p) => m.subjectPageData(p.groupSlug, p.subjectSlug)),
        getStaticPaths: buildTimePaths((m) => m.subjectStaticPaths()),
      },
      {
        path: ":groupSlug/:subjectSlug/temy/:topicId",
        lazy: () => import("./ui/pages/TopicPage"),
        loader: buildTimeLoader((m, p) => m.topicPageData(p.groupSlug, p.subjectSlug, p.topicId)),
        getStaticPaths: buildTimePaths((m) => m.topicStaticPaths()),
      },
      {
        path: ":groupSlug/:subjectSlug/testy/:quizId",
        lazy: () => import("./ui/pages/QuizPage"),
        loader: buildTimeLoader((m, p) => m.quizPageData(p.groupSlug, p.subjectSlug, p.quizId)),
        getStaticPaths: buildTimePaths((m) => m.quizStaticPaths()),
      },
      { path: "*", lazy: () => import("./ui/pages/NotFoundPage") },
    ],
  },
];
