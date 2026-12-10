"use client";

import { useActionState } from "react";
import { runCoachAnalysis } from "@/lib/actions/coach";
import { Button } from "@/components/ui/button";

/** Starts today's analysis and keeps the user informed while Claude thinks. */
export function RunAnalysisForm({ disabled }: { disabled: boolean }) {
  const [state, action, pending] = useActionState(runCoachAnalysis, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" loading={pending} disabled={disabled}>
          Lancer l&apos;analyse du jour
        </Button>
        <p aria-live="polite" className="text-sm">
          {pending && <span className="text-text-muted">Le coach lit vos données et réfléchit, cela prend environ une minute…</span>}
          {!pending && state.error && <span className="text-error">{state.error}</span>}
          {!pending && state.success && <span className="text-success">{state.success}</span>}
        </p>
      </div>
    </form>
  );
}
