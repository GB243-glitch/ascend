import { cn } from "@/lib/cn";

export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

type ProgressBarProps = {
  value: number;
  label: string;
  /** Tailwind background class for the fill, e.g. a domain colour. */
  fillClassName?: string;
  className?: string;
};

export function ProgressBar({ value, label, fillClassName = "bg-primary", className }: ProgressBarProps) {
  const pct = clampPercent(value);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-border", className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-500 ease-standard", fillClassName)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
