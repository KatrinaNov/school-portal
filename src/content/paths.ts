import type { Group, Subject, Trainer } from "./catalog";

export const paths = {
  home: () => "/",
  group: (g: Group) => `/${g.slug}/`,
  subject: (g: Group, s: Subject) => `/${g.slug}/${s.slug}/`,
  topic: (g: Group, s: Subject, topicId: string) => `/${g.slug}/${s.slug}/temy/${encodeURIComponent(topicId)}/`,
  quiz: (g: Group, s: Subject, quizId: string) => `/${g.slug}/${s.slug}/testy/${encodeURIComponent(quizId)}/`,
  trainers: () => "/trenazhery/",
  trainer: (t: Trainer) => `/trenazhery/${t.slug}/`,
  trainerFor: (g: Group, t: Trainer) =>
    t.id === "english-words" && g.kind === "class" ? `/trenazhery/anglijskie-slova/${g.slug}/` : `/trenazhery/${t.slug}/`,
  englishGrade: (gradeSlug: string) => `/trenazhery/anglijskie-slova/${gradeSlug}/`,
  about: () => "/o-proekte/",
  privacy: () => "/politika-konfidencialnosti/",
};
