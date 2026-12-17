import { Link } from "react-router-dom";
import { readyTrainers, type Group, type Subject } from "../../content/catalog";
import type { SubjectSummary } from "../../content/pageData";
import { paths } from "../../content/paths";
import { plural } from "../format";
import { SubjectBadge } from "./SubjectBadge";

export function summaryText(summary?: SubjectSummary): string {
  if (!summary) return "";
  const parts: string[] = [];
  if (summary.topics > 0) parts.push(`${summary.topics} ${plural(summary.topics, "тема", "темы", "тем")}`);
  if (summary.quizzes > 0) parts.push(`${summary.quizzes} ${plural(summary.quizzes, "тест", "теста", "тестов")}`);
  return parts.join(", ");
}

type Props = {
  group: Group;
  subject: Subject;
  summary?: SubjectSummary;
  headingLevel?: "h2" | "h3";
};

export function SubjectCard({ group, subject, summary, headingLevel: H = "h3" }: Props) {
  const trainers = readyTrainers(subject);
  if (subject.status !== "ready" && trainers.length === 0) return null;
  const meta =
    subject.status === "ready" ? summaryText(summary) || "Открыть предмет" : trainers.map((trainer) => trainer.name).join(", ");
  return (
    <Link className="card subject-card" to={paths.subject(group, subject)}>
      <SubjectBadge icon={subject.icon} />
      <span>
        <H className="card-title">{subject.name}</H>
        <span className="card-meta">{meta}</span>
      </span>
    </Link>
  );
}
