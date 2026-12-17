import type { Group, Subject } from "./catalog";
import type { Paragraph, Quiz } from "./types";

export type SubjectSummary = { topics: number; quizzes: number };
export type SummariesData = { summaries: Record<string, SubjectSummary> };

export function summaryKey(group: Group, subject: Subject) {
  return `${group.id}/${subject.id}`;
}

export type TopicListItem = { id: string; title: string; summary?: string; quizIds: string[] };
export type QuizListItem = { id: string; title: string; source?: string; questions: number; batch?: number };

export function quizDisplayTitle(title: string, source?: string): string {
  if (!source || source === "manual") return title;
  return `«${title}», ${source}`;
}

export type SubjectPageData = {
  topics: TopicListItem[];
  quizzes: QuizListItem[];
};

export type ImageSize = { width: number; height: number };

export type TopicPageData = {
  topic: Paragraph;
  quizzes: QuizListItem[];
  prev: { id: string; title: string } | null;
  next: { id: string; title: string } | null;
  /** Intrinsic sizes of images used in the topic, keyed by the raw `image` value. */
  imageSizes: Record<string, ImageSize>;
};

export type QuizPageData = {
  quiz: Quiz;
  topic: { id: string; title: string } | null;
};
