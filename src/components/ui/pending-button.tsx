"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/cn";

/** Submit button for small inline forms: disabled and dimmed while the action runs. */
export function PendingButton({ className, children, ...props }: ComponentProps<"button">) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending || undefined} className={cn(pending && "opacity-60", className)} {...props}>
      {children}
    </button>
  );
}
