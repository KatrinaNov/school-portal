import type { SubjectIcon } from "../../content/catalog";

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
  return (
    <span className="subject-badge" data-kind={icon} aria-hidden="true">
      {GLYPH[icon]}
    </span>
  );
}
