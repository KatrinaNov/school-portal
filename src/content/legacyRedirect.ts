import { GROUPS, findTrainer } from "./catalog";
import { paths } from "./paths";

/**
 * Maps an old HashRouter URL (`#/class/6/history/quiz/quiz-19`) to the new path.
 * Returns null when the hash is not a legacy route.
 */
export function mapLegacyHash(hash: string): string | null {
  if (!hash.startsWith("#/")) return null;
  const parts = hash
    .slice(2)
    .split(/[?#]/)[0]
    .split("/")
    .filter(Boolean)
    .map((p) => decodeURIComponent(p));

  if (parts.length === 0) return paths.home();
  if (parts[0] !== "class") return paths.home();

  const [, classId, subjectId, kind, itemId] = parts;
  const group = GROUPS.find((g) => g.id === classId);
  if (!group) return paths.home();
  if (!subjectId) return paths.group(group);

  const subject = group.subjects.find((s) => s.id === subjectId);
  if (!subject) return paths.group(group);

  if (kind === "paragraph" && itemId) return paths.topic(group, subject, itemId);
  if (kind === "quiz" && itemId) return paths.quiz(group, subject, itemId);
  if (kind === "trainer" && itemId === "multiplication") return paths.trainer(findTrainer("multiplication"));
  return paths.subject(group, subject);
}

/** Old pathnames such as `/class/6/history`, without the hash. New paths return null. */
export function mapLegacyPath(pathname: string): string | null {
  const path = pathname.replace(/\/$/, "") || "/";
  if (path === "/class" || path.startsWith("/class/") || path === "/me" || path === "/admin") {
    return mapLegacyHash(`#${path}`);
  }
  return null;
}

/** Where to send the browser, or null when the address is already a new one. */
export function legacyTarget(pathname: string, hash: string, base = "/"): string | null {
  const fromHash = mapLegacyHash(hash);
  if (fromHash) return fromHash;
  const root = base.endsWith("/") ? base.slice(0, -1) : base;
  const bare = root && pathname.startsWith(root) ? pathname.slice(root.length) || "/" : pathname;
  return mapLegacyPath(bare);
}
