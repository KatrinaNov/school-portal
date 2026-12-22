import type { SubjectIcon } from "../../content/catalog";
import { assetUrl } from "../../core/site";

/** Subjects that have a 3D icon asset in public/media/redesign. */
const ICON_FILE: Partial<Record<SubjectIcon, string>> = {
  math: "subject-math",
  history: "subject-history",
  english: "subject-english",
  literature: "subject-literature",
  belarusian: "subject-belarusian",
  game: "subject-minecraft",
};

const GLYPH: Record<SubjectIcon, string> = {
  math: "×",
  algebra: "x²",
  geometry: "△",
  russian: "Аа",
  literature: "Лит",
  belarusian: "Ўў",
  english: "Ab",
  history: "XV",
  world: "Мир",
  physics: "F",
  game: "▦",
};

export function SubjectBadge({ icon }: { icon: SubjectIcon }) {
  const file = ICON_FILE[icon];
  if (file) {
    return (
      <span className="subject-badge subject-badge--art" data-kind={icon} aria-hidden="true">
        <img src={assetUrl(`media/redesign/${file}.webp`)} alt="" width={64} height={64} loading="lazy" decoding="async" />
      </span>
    );
  }
  return (
    <span className="subject-badge" data-kind={icon} aria-hidden="true">
      {GLYPH[icon]}
    </span>
  );
}
