import { clampPercent } from "./progress-bar";

const RADIUS = 56;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type ScoreRingProps = {
  /** 0 to 100, or null when there is not enough data to compute a score. */
  score: number | null;
  caption?: string;
  size?: number;
};

export function ScoreRing({ score, caption = "score global", size = 140 }: ScoreRingProps) {
  const value = score === null ? 0 : clampPercent(score);
  const label = score === null ? `${caption} : pas encore de données` : `${caption} : ${Math.round(value)} sur 100`;
  return (
    <svg width={size} height={size} viewBox="0 0 132 132" role="img" aria-label={label}>
      <circle cx="66" cy="66" r={RADIUS} fill="none" className="stroke-border" strokeWidth="10" />
      {score !== null && (
        <circle
          cx="66"
          cy="66"
          r={RADIUS}
          fill="none"
          className="stroke-primary transition-[stroke-dasharray] duration-[600ms] ease-standard"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${(value / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
          transform="rotate(-90 66 66)"
        />
      )}
      <text x="66" y="72" textAnchor="middle" className="fill-text font-display text-[34px] font-semibold">
        {score === null ? "–" : Math.round(value)}
      </text>
      <text x="66" y="94" textAnchor="middle" className="fill-text-muted text-[11px]">
        {caption}
      </text>
    </svg>
  );
}
