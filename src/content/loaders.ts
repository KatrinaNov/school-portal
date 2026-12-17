import path from "node:path";
import { buildQuizPage, buildSubjectPage, buildSummary, buildTopicPage } from "./assemble";
import { GROUPS, findGroup, findSubject, openSubjects, readySubjects, readyTrainers, type Group, type Subject } from "./catalog";
import {
  summaryKey,
  type ImageSize,
  type QuizPageData,
  type SubjectPageData,
  type SubjectSummary,
  type SummariesData,
  type TopicPageData,
} from "./pageData";
import { paths } from "./paths";
import type { Paragraph, SubjectContent } from "./types";

// Build-time only: imported from route loaders behind `import.meta.env.SSR`.
const files = import.meta.glob<SubjectContent>("/data/*/*/content.json", { import: "default" });

async function loadContent(group: Group, subject: Subject): Promise<SubjectContent | null> {
  const load = files[`/data/${group.id}/${subject.id}/content.json`];
  return load ? await load() : null;
}

export async function summariesData(): Promise<SummariesData> {
  const summaries: Record<string, SubjectSummary> = {};
  for (const group of GROUPS) {
    for (const subject of readySubjects(group)) {
      const content = await loadContent(group, subject);
      if (!content) continue;
      summaries[summaryKey(group, subject)] = buildSummary(subject, content);
    }
  }
  return { summaries };
}

function resolve(groupSlug?: string, subjectSlug?: string) {
  const group = findGroup(groupSlug);
  const subject = findSubject(group, subjectSlug);
  if (!group || !subject || subject.status !== "ready") return null;
  return { group, subject };
}

export async function subjectPageData(groupSlug?: string, subjectSlug?: string): Promise<SubjectPageData | null> {
  const group = findGroup(groupSlug);
  const subject = findSubject(group, subjectSlug);
  if (!group || !subject || !openSubjects(group).includes(subject)) return null;
  const content = await loadContent(group, subject);
  if (content) return buildSubjectPage(subject, content);
  return readyTrainers(subject).length > 0 ? { topics: [], quizzes: [] } : null;
}

async function readImageSizes(group: Group, subject: Subject, topic: Paragraph): Promise<Record<string, ImageSize>> {
  const values = [topic.image, ...(topic.sections ?? []).map((s) => s.image)].filter(
    (v): v is string => typeof v === "string" && v.trim() !== "" && !/^https?:/i.test(v) && !v.includes("..")
  );
  if (values.length === 0) return {};
  const sharp = (await import("sharp")).default;
  const out: Record<string, ImageSize> = {};
  for (const v of values) {
    try {
      const file = path.join(process.cwd(), "data", group.id, subject.id, v.replace(/^\.\//, ""));
      const meta = await sharp(file).metadata();
      if (meta.width && meta.height) out[v] = { width: meta.width, height: meta.height };
    } catch {
      /* missing file: rendered without intrinsic size */
    }
  }
  return out;
}

export async function topicPageData(
  groupSlug?: string,
  subjectSlug?: string,
  topicId?: string
): Promise<TopicPageData | null> {
  const r = resolve(groupSlug, subjectSlug);
  if (!r || r.subject.quizzesOnly) return null;
  if (!topicId) return null;
  const content = await loadContent(r.group, r.subject);
  const page = content ? buildTopicPage(content, topicId) : null;
  if (!page) return null;
  page.imageSizes = await readImageSizes(r.group, r.subject, page.topic);
  return page;
}

export async function quizPageData(
  groupSlug?: string,
  subjectSlug?: string,
  quizId?: string
): Promise<QuizPageData | null> {
  const r = resolve(groupSlug, subjectSlug);
  if (!r) return null;
  if (!quizId) return null;
  const content = await loadContent(r.group, r.subject);
  return content ? buildQuizPage(r.subject, content, quizId) : null;
}

export async function subjectStaticPaths(): Promise<string[]> {
  return GROUPS.flatMap((g) => openSubjects(g).map((s) => paths.subject(g, s)));
}

export async function topicStaticPaths(): Promise<string[]> {
  const out: string[] = [];
  for (const g of GROUPS) {
    for (const s of readySubjects(g)) {
      if (s.quizzesOnly) continue;
      const content = await loadContent(g, s);
      content?.paragraphs.forEach((p) => out.push(paths.topic(g, s, p.id)));
    }
  }
  return out;
}

export async function quizStaticPaths(): Promise<string[]> {
  const out: string[] = [];
  for (const g of GROUPS) {
    for (const s of readySubjects(g)) {
      const content = await loadContent(g, s);
      content?.quizzes.forEach((q) => out.push(paths.quiz(g, s, q.id)));
    }
  }
  return out;
}
