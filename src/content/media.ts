import { assetUrl } from "../core/site";
import type { Group, Subject } from "./catalog";

/** Resolves an `image` value from content.json to a public URL, or "" when it is unsafe or empty. */
export function mediaUrl(group: Group, subject: Subject, value?: string | null): string {
  if (!value) return "";
  const v = String(value).trim();
  if (!v || /javascript:/i.test(v) || v.includes("..")) return "";
  if (/^https?:/i.test(v)) return v;
  return assetUrl(`data/${group.id}/${subject.id}/${v.replace(/^\.?\//, "")}`);
}
