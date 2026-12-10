import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { ActionForm } from "@/components/ui/action-form";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { DomainSelect, Field, inputClass, textareaClass } from "@/components/ui/field";
import { PendingButton } from "@/components/ui/pending-button";
import { createGoal, setGoalStatus } from "@/lib/actions/planning";
import { requireOnboardedContext } from "@/lib/data/context";
import { getGoals } from "@/lib/data/queries";
import { formatDayShort } from "@/lib/dates";
import { findDomain } from "@/lib/navigation";
import type { GoalRow, GoalStatus } from "@/lib/supabase/database.types";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Objectifs" };

const HORIZON_LABELS = { year: "Annuel", quarter: "Trimestriel", month: "Mensuel" } as const;

const STATUS_BADGES = {
  active: { tone: "info", label: "En cours" },
  paused: { tone: "warning", label: "En pause" },
  completed: { tone: "success", label: "Atteint" },
  abandoned: { tone: "neutral", label: "Abandonné" },
} as const;

const linkButton = "h-11 rounded-md px-3 text-sm font-medium text-link hover:bg-elevated";

function StatusButton({ id, status, label }: { id: string; status: GoalStatus; label: string }) {
  return (
    <form action={setGoalStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <PendingButton className={linkButton}>{label}</PendingButton>
    </form>
  );
}

function GoalCard({ goal }: { goal: GoalRow }) {
  const domain = findDomain(goal.domain_code);
  const badge = STATUS_BADGES[goal.status];
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <p className={cn("text-[15px] font-semibold", goal.status === "abandoned" && "text-text-muted")}>{goal.title}</p>
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-text-muted">
            <span aria-hidden="true" className={cn("size-2 rounded-full", domain?.dotClass)} />
            {domain?.label} · {HORIZON_LABELS[goal.horizon]}
            {goal.due_on && <> · échéance {formatDayShort(goal.due_on)}</>}
          </p>
        </div>
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </div>
      {goal.success_criterion && <p className="text-sm text-text-muted">Réussi si : {goal.success_criterion}</p>}
      <div className="-ml-3 flex flex-wrap">
        {goal.status === "active" && (
          <>
            <StatusButton id={goal.id} status="completed" label="Marquer atteint" />
            <StatusButton id={goal.id} status="paused" label="Mettre en pause" />
          </>
        )}
        {goal.status === "paused" && <StatusButton id={goal.id} status="active" label="Reprendre" />}
        {(goal.status === "active" || goal.status === "paused") && <StatusButton id={goal.id} status="abandoned" label="Abandonner" />}
        {(goal.status === "completed" || goal.status === "abandoned") && <StatusButton id={goal.id} status="active" label="Rouvrir" />}
      </div>
    </li>
  );
}

async function GoalList() {
  const goals = await getGoals(await requireOnboardedContext());
  if (goals.length === 0) {
    return (
      <Card>
        <EmptyState
          title="Pas encore d'objectif"
          description="Commencez par un seul objectif clair, par exemple « Courir 10 km d'ici mars »."
        />
      </Card>
    );
  }
  const groups: { title: string; items: GoalRow[] }[] = [
    { title: "En cours", items: goals.filter((g) => g.status === "active") },
    { title: "En pause", items: goals.filter((g) => g.status === "paused") },
    { title: "Terminés", items: goals.filter((g) => g.status === "completed" || g.status === "abandoned") },
  ];
  return (
    <>
      {groups
        .filter((g) => g.items.length > 0)
        .map((group) => (
          <section key={group.title} className="flex flex-col gap-3">
            <h2 className="font-display text-lg font-semibold">
              {group.title} <span className="text-text-muted">({group.items.length})</span>
            </h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {group.items.map((goal) => (
                <GoalCard key={goal.id} goal={goal} />
              ))}
            </ul>
          </section>
        ))}
    </>
  );
}

export default function GoalsPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <h1 className="font-display text-3xl font-semibold">Objectifs</h1>
      <Card className="flex flex-col gap-4">
        <CardTitle>Nouvel objectif</CardTitle>
        <ActionForm action={createGoal} submitLabel="Créer l'objectif">
          <Field label="Titre">
            <input name="title" required maxLength={160} placeholder="Courir 10 km" className={inputClass} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Domaine">
              <DomainSelect />
            </Field>
            <Field label="Horizon">
              <select name="horizon" defaultValue="quarter" className={inputClass}>
                <option value="year">Annuel</option>
                <option value="quarter">Trimestriel</option>
                <option value="month">Mensuel</option>
              </select>
            </Field>
            <Field label="Échéance (facultatif)">
              <input name="due_on" type="date" className={inputClass} />
            </Field>
          </div>
          <Field label="Comment saurez-vous que c'est réussi ? (facultatif)">
            <textarea name="success_criterion" maxLength={500} placeholder="J'ai couru 10 km sans m'arrêter." className={textareaClass} />
          </Field>
        </ActionForm>
      </Card>
      <Suspense fallback={<div className="h-40" aria-busy="true" />}>
        <GoalList />
      </Suspense>
    </div>
  );
}
