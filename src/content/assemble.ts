import type { Subject } from "./catalog";
import type { QuizListItem, QuizPageData, SubjectPageData, SubjectSummary, TopicPageData } from "./pageData";
import type { Paragraph, Quiz, SubjectContent } from "./types";

function quizListItem(q: Quiz): QuizListItem {
  return {
    id: q.id,
    title: q.title,
    source: q.source,
    questions: q.questions.length,
    batch: q.flow === "batch" ? (q.batchSize ?? 10) : undefined,
  };
}

export function buildSummary(subject: Subject, content: SubjectContent): SubjectSummary {
  return {
    topics: subject.quizzesOnly ? 0 : content.paragraphs.length,
    quizzes: content.quizzes.length,
  };
}

export function buildSubjectPage(subject: Subject, content: SubjectContent): SubjectPageData {
  return {
    topics: subject.quizzesOnly
      ? []
      : content.paragraphs.map((p) => ({
          id: p.id,
          title: p.title,
          summary: p.summary || undefined,
          quizIds: (p.quizzes ?? []).map((q) => q.id),
        })),
    quizzes: content.quizzes.map(quizListItem),
  };
}

export function buildTopicPage(content: SubjectContent, topicId: string): TopicPageData | null {
  const idx = content.paragraphs.findIndex((p) => p.id === topicId);
  if (idx < 0) return null;
  const topic = content.paragraphs[idx];
  const refIds = new Set((topic.quizzes ?? []).map((q) => q.id));
  const link = (p?: Paragraph) => (p ? { id: p.id, title: p.title } : null);
  return {
    topic,
    quizzes: content.quizzes.filter((q) => refIds.has(q.id)).map(quizListItem),
    prev: link(content.paragraphs[idx - 1]),
    next: link(content.paragraphs[idx + 1]),
    imageSizes: {},
  };
}

export function buildQuizPage(subject: Subject, content: SubjectContent, quizId: string): QuizPageData | null {
  const quiz = content.quizzes.find((q) => q.id === quizId);
  if (!quiz) return null;
  const topic = subject.quizzesOnly
    ? undefined
    : content.paragraphs.find((p) => (p.quizzes ?? []).some((q) => q.id === quiz.id));
  return { quiz, topic: topic ? { id: topic.id, title: topic.title } : null };
}
