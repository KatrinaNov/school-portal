import { GROUPS, findGroup, findSubject, openSubjects, readySubjects, readyTrainers, type Group, type Subject } from "./catalog";
import { buildQuizPage, buildSubjectPage, buildSummary, buildTopicPage } from "./assemble";
import { summaryKey, type QuizPageData, type SubjectPageData, type SummariesData, type TopicPageData } from "./pageData";
import type { SubjectContent } from "./types";

// URLs only: the JSON itself is fetched when a page needs it, so it stays out of the bundle.
const urls = import.meta.glob<string>("/data/*/*/content.json", {
  query: "?url",
  import: "default",
  eager: true,
});

async function loadContent(group: Group, subject: Subject): Promise<SubjectContent | null> {
  const url = urls[`/data/${group.id}/${subject.id}/content.json`];
  if (!url) return null;
  const res = await fetch(url);
  if (!res.ok) return null;
  return (await res.json()) as SubjectContent;
}

function resolve(groupSlug?: string, subjectSlug?: string) {
  const group = findGroup(groupSlug);
  const subject = findSubject(group, subjectSlug);
  if (!group || !subject || subject.status !== "ready") return null;
  return { group, subject };
}

export async function summariesData(): Promise<SummariesData> {
  const summaries: SummariesData["summaries"] = {};
  for (const group of GROUPS) {
    for (const subject of readySubjects(group)) {
      const content = await loadContent(group, subject);
      if (content) summaries[summaryKey(group, subject)] = buildSummary(subject, content);
    }
  }
  return { summaries };
}

export async function subjectPageData(groupSlug?: string, subjectSlug?: string): Promise<SubjectPageData | null> {
  const group = findGroup(groupSlug);
  const subject = findSubject(group, subjectSlug);
  if (!group || !subject || !openSubjects(group).includes(subject)) return null;
  const content = await loadContent(group, subject);
  if (content) return buildSubjectPage(subject, content);
  return readyTrainers(subject).length > 0 ? { topics: [], quizzes: [] } : null;
}

export async function topicPageData(
  groupSlug?: string,
  subjectSlug?: string,
  topicId?: string
): Promise<TopicPageData | null> {
  const r = resolve(groupSlug, subjectSlug);
  if (!r || r.subject.quizzesOnly || !topicId) return null;
  const content = await loadContent(r.group, r.subject);
  return content ? buildTopicPage(content, topicId) : null;
}

export async function quizPageData(
  groupSlug?: string,
  subjectSlug?: string,
  quizId?: string
): Promise<QuizPageData | null> {
  const r = resolve(groupSlug, subjectSlug);
  if (!r || !quizId) return null;
  const content = await loadContent(r.group, r.subject);
  return content ? buildQuizPage(r.subject, content, quizId) : null;
}
