import type { ProgressSnapshot } from "../../services/trainers/progress";
import { RankIcon } from "../components/RankIcon";
import { PlanetArt } from "../components/Sky";

function LevelRing({ level, progress }: { level: number; progress: number }) {
  const size = 56;
  const stroke = 5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.max(0, Math.min(1, progress)));

  return (
    <div className="progress-ring" aria-hidden="true">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          className="progress-ring-track"
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          fill="none"
        />
        <circle
          className="progress-ring-value"
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="progress-ring-level">{level}</span>
    </div>
  );
}

function formatXp(n: number): string {
  return n.toLocaleString("ru-RU");
}

export function ProgressCard({ progress }: { progress: ProgressSnapshot }) {
  const goalLabel = progress.isMaxRank
    ? "Ты долетел до другой галактики."
    : `До «${progress.nextRank?.title}» осталось ещё ${formatXp(progress.xpToNext)} опыта.`;

  return (
    <section className="progress-card" aria-label="Прогресс">
      <PlanetArt className="progress-planet" />
      <h2 className="progress-card-title">Прогресс</h2>
      <div className="progress-card-row">
        <RankIcon planet={progress.rank.planet} title={progress.rank.title} />
        <LevelRing level={progress.level} progress={progress.progress} />
        <div className="progress-card-meta">
          <div className="progress-card-xp">
            {progress.isMaxRank
              ? formatXp(progress.totalXp)
              : `${formatXp(progress.xpIntoLevel)} / ${formatXp(progress.xpForNext)}`}
          </div>
          <div className="progress-card-rank">
            Ранг: <strong>{progress.rank.name}</strong>
          </div>
        </div>
      </div>
      <p className="progress-card-text">{goalLabel}</p>
    </section>
  );
}
