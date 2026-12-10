import { cn } from "@/lib/cn";

type SparklineProps = {
  values: readonly number[];
  label: string;
  /** Tailwind stroke class, e.g. a domain colour. */
  strokeClassName?: string;
  fillClassName?: string;
  className?: string;
};

const WIDTH = 240;
const HEIGHT = 56;
const PAD = 4;

/** Small trend line. The label carries the meaning; the drawing only reinforces it. */
export function Sparkline({ values, label, strokeClassName = "stroke-primary", fillClassName = "fill-primary", className }: SparklineProps) {
  if (values.length === 0) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const step = values.length > 1 ? (WIDTH - PAD * 2) / (values.length - 1) : 0;
  const points = values.map((v, i) => {
    const x = values.length > 1 ? PAD + i * step : WIDTH / 2;
    const y = max === min ? HEIGHT / 2 : PAD + (1 - (v - min) / span) * (HEIGHT - PAD * 2);
    return [Math.round(x * 10) / 10, Math.round(y * 10) / 10] as const;
  });
  const last = points[points.length - 1];
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label} className={cn("h-14 w-full", className)} preserveAspectRatio="none">
      {points.length > 1 && (
        <polyline
          points={points.map((p) => p.join(",")).join(" ")}
          fill="none"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className={strokeClassName}
        />
      )}
      <circle cx={last[0]} cy={last[1]} r="3.5" className={fillClassName} />
    </svg>
  );
}
