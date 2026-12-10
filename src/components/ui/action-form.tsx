"use client";

import { useActionState, type ReactNode } from "react";
import type { FormState } from "@/lib/actions/form-state";
import { Button, type ButtonVariant } from "./button";
import { cn } from "@/lib/cn";

type ActionFormProps = {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  submitLabel: string;
  children: ReactNode;
  className?: string;
  submitVariant?: ButtonVariant;
};

/** A form bound to a server action, with its pending state and result message. */
export function ActionForm({ action, submitLabel, children, className, submitVariant = "primary" }: ActionFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className={cn("flex flex-col gap-4", className)}>
      {children}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" variant={submitVariant} loading={pending}>
          {submitLabel}
        </Button>
        <p aria-live="polite" className="text-sm">
          {state.error && <span className="text-error">{state.error}</span>}
          {state.success && <span className="text-success">{state.success}</span>}
        </p>
      </div>
    </form>
  );
}
