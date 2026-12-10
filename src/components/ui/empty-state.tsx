import type { ReactNode } from "react";

type EmptyStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong px-6 py-10 text-center">
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-primary" aria-hidden="true">
        <path d="M3 20h18M6 16l4-5 3 3 5-7" />
      </svg>
      <p className="text-[15px] font-semibold">{title}</p>
      <p className="max-w-sm text-sm leading-relaxed text-text-muted">{description}</p>
      {action}
    </div>
  );
}
