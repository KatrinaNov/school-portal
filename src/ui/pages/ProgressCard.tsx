import type { ProgressSnapshot } from "../../services/trainers/progress";
import { SwordIcon } from "./SwordIcon";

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

export function ProgressCard({ progress }: { progress: ProgressSnapshot }) {
  return (
    <section className="progress-card" aria-label="Прогресс">
      <h2 className="progress-card-title">Прогресс</h2>
      <div className="progress-card-row">
        <SwordIcon tier={progress.rank.sword} title={progress.rank.title} />
        <LevelRing level={progress.level} progress={progress.progress} />
        <div className="progress-card-meta">
          <div className="progress-card-xp">
            {progress.xpIntoLevel} / {progress.xpForNext}
          </div>
          <div className="progress-card-rank">
            Лига: <strong>{progress.rank.name}</strong>
          </div>
        </div>
      </div>
      <p className="progress-card-text">
        {progress.rank.title} становится сильнее, когда вы учитесь. Заработайте ещё{" "}
        <strong>{progress.xpToNext}</strong> очков опыта, чтобы перейти на следующий уровень.
      </p>
    </section>
  );
}
