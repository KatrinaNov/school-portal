import { Link } from "react-router-dom";
import type { Group, Subject } from "../../content/catalog";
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
  const body = (
    <>
      <SubjectBadge icon={subject.icon} />
      <span>
        <H className="card-title">{subject.name}</H>
        {subject.status === "ready" ? (
          <span className="card-meta">{summaryText(summary) || "Открыть предмет"}</span>
        ) : (
          <span className="soon">Скоро</span>
        )}
      </span>
    </>
  );

  if (subject.status !== "ready") {
    return <div className="card card--muted subject-card">{body}</div>;
  }
  return (
    <Link className="card subject-card" to={paths.subject(group, subject)}>
      {body}
    </Link>
  );
}
