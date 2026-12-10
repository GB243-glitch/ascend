import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { ActionForm } from "@/components/ui/action-form";
import { DomainSelect, Field, inputClass } from "@/components/ui/field";
import { PendingButton } from "@/components/ui/pending-button";
import { archiveHabit, createAction, createHabit, deleteAction } from "@/lib/actions/planning";
import { requireOnboardedContext } from "@/lib/data/context";
import { getActiveGoals, getActiveHabits, getUpcomingActions } from "@/lib/data/queries";
import { WEEKDAY_LABELS, formatDayShort } from "@/lib/dates";
import { findDomain } from "@/lib/navigation";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Saisie rapide" };

/** Monday first, as people read a week. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
const smallLink = "h-11 rounded-md px-3 text-sm font-medium text-link hover:bg-elevated";

async function NewActionForm() {
  const ctx = await requireOnboardedContext();
  const goals = await getActiveGoals(ctx);
  return (
    <ActionForm action={createAction} submitLabel="Ajouter l'action">
      <Field label="Action">
        <input name="title" required maxLength={160} placeholder="Réserver 30 min pour lire" className={inputClass} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Domaine">
          <DomainSelect />
        </Field>
        <Field label="Objectif lié (facultatif)">
          <select name="goal_id" defaultValue="" className={inputClass}>
            <option value="">Aucun</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Jour">
          <input name="planned_on" type="date" required defaultValue={ctx.today} className={inputClass} />
        </Field>
        <Field label="Priorité">
          <select name="priority" defaultValue="2" className={inputClass}>
            <option value="1">Haute</option>
            <option value="2">Normale</option>
            <option value="3">Basse</option>
          </select>
        </Field>
      </div>
    </ActionForm>
  );
}

function NewHabitForm() {
  return (
    <ActionForm action={createHabit} submitLabel="Ajouter l'habitude">
      <Field label="Habitude">
        <input name="title" required maxLength={120} placeholder="Marcher 8 000 pas" className={inputClass} />
      </Field>
      <Field label="Domaine">
        <DomainSelect />
      </Field>
      <fieldset className="flex flex-col gap-2">
        <legend className="pb-1.5 text-[13px] font-medium">Jours</legend>
        <div className="flex flex-wrap gap-2">
          {WEEK_ORDER.map((d) => (
            <label key={d} className="relative">
              <input type="checkbox" name="weekdays" value={d} defaultChecked className="peer sr-only" />
              <span className="grid h-11 min-w-12 cursor-pointer place-items-center rounded-md border border-border-strong px-2 text-sm text-text-muted peer-checked:border-primary-600 peer-checked:bg-primary-600 peer-checked:font-semibold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-primary">
                {WEEKDAY_LABELS[d]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </ActionForm>
  );
}

async function Lists() {
  const ctx = await requireOnboardedContext();
  const [upcoming, habits] = await Promise.all([getUpcomingActions(ctx), getActiveHabits(ctx)]);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="flex flex-col gap-3">
        <CardTitle>Actions à venir</CardTitle>
        {upcoming.length === 0 ? (
          <p className="text-sm text-text-muted">Rien de planifié après aujourd&apos;hui.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {upcoming.map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-1.5">
                <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", findDomain(a.domain_code)?.dotClass)} />
                <span className="flex-1 text-[15px]">{a.title}</span>
                <span className="text-xs text-text-muted">{formatDayShort(a.planned_on)}</span>
                <form action={deleteAction}>
                  <input type="hidden" name="id" value={a.id} />
                  <PendingButton className={smallLink} aria-label={`Supprimer « ${a.title} »`}>
                    Supprimer
                  </PendingButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card className="flex flex-col gap-3">
        <CardTitle>Mes habitudes</CardTitle>
        {habits.length === 0 ? (
          <p className="text-sm text-text-muted">Aucune habitude pour l&apos;instant.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {habits.map((h) => (
              <li key={h.id} className="flex items-center gap-3 py-1.5">
                <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", findDomain(h.domain_code)?.dotClass)} />
                <span className="flex flex-1 flex-col">
                  <span className="text-[15px]">{h.title}</span>
                  <span className="text-xs text-text-muted">
                    {h.weekdays.length === 7 ? "Tous les jours" : WEEK_ORDER.filter((d) => h.weekdays.includes(d)).map((d) => WEEKDAY_LABELS[d]).join(", ")}
                  </span>
                </span>
                <form action={archiveHabit}>
                  <input type="hidden" name="id" value={h.id} />
                  <PendingButton className={smallLink} aria-label={`Arrêter « ${h.title} »`}>
                    Arrêter
                  </PendingButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function QuickEntryPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <h1 className="font-display text-3xl font-semibold">Saisie rapide</h1>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <CardTitle>Nouvelle action</CardTitle>
          <Suspense fallback={<div className="h-72" aria-busy="true" />}>
            <NewActionForm />
          </Suspense>
        </Card>
        <Card className="flex flex-col gap-4">
          <CardTitle>Nouvelle habitude</CardTitle>
          <NewHabitForm />
        </Card>
      </div>
      <Suspense fallback={<div className="h-40" aria-busy="true" />}>
        <Lists />
      </Suspense>
    </div>
  );
}
