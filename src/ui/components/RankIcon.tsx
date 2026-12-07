import type { PlanetId } from "../../services/trainers/progress";

const FILLS: Record<PlanetId, string> = {
  moon: "#C5CDD8",
  mars: "#C2410C",
  jupiter: "#E09A3E",
  saturn: "#E8C56B",
  neptune: "#3B6FD8",
  galaxy: "#6D4BD3",
};

export function RankIcon({ planet, title, className = "rank-icon" }: { planet: PlanetId; title: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 56 56" role="img" aria-label={title}>
      <circle cx="28" cy="28" r="16" fill={FILLS[planet]} />
      {planet === "moon" ? <circle cx="22" cy="24" r="3" fill="#8E99A8" /> : null}
      {planet === "jupiter" ? <ellipse cx="28" cy="30" rx="16" ry="2.5" fill="#F3D7A1" opacity="0.85" /> : null}
      {planet === "saturn" ? (
        <ellipse cx="28" cy="28" rx="24" ry="7" fill="none" stroke="#E8C56B" strokeWidth="3" transform="rotate(-20 28 28)" />
      ) : null}
      {planet === "galaxy" ? (
        <ellipse cx="28" cy="28" rx="22" ry="8" fill="none" stroke="#B9A6F2" strokeWidth="2" transform="rotate(-28 28 28)" />
      ) : null}
    </svg>
  );
}
