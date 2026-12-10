import type { ReactNode } from "react";
import { PendingButton } from "./pending-button";
import { cn } from "@/lib/cn";

type CheckItemProps = {
  id: string;
  done: boolean;
  label: string;
  action: (form: FormData) => Promise<void>;
  meta?: ReactNode;
  dotClass?: string;
};

/** A row with a check button. The whole state is written in words for screen readers. */
export function CheckItem({ id, done, label, action, meta, dotClass }: CheckItemProps) {
  return (
    <li className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2.5">
      <form action={action}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="done" value={done ? "false" : "true"} />
        <PendingButton
          aria-label={done ? `Marquer « ${label} » comme non fait` : `Marquer « ${label} » comme fait`}
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-md border-2 transition-colors duration-100",
            done ? "border-primary-600 bg-primary-600 text-white" : "border-border-strong text-transparent hover:border-primary",
          )}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
            <path d="m5 12 5 5 9-10" />
          </svg>
        </PendingButton>
      </form>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className={cn("text-[15px]", done && "text-text-muted line-through")}>{label}</span>
        {meta && <span className="flex items-center gap-1.5 text-xs text-text-muted">{meta}</span>}
      </div>
      {dotClass && <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", dotClass)} />}
    </li>
  );
}
