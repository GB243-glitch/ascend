import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { ActionForm } from "@/components/ui/action-form";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, textareaClass } from "@/components/ui/field";
import { saveJournalEntry } from "@/lib/actions/journal";
import { requireOnboardedContext } from "@/lib/data/context";
import { getJournalEntries } from "@/lib/data/queries";
import { formatDayLong } from "@/lib/dates";
import { MOODS, moodLabel } from "@/lib/mood";

export const metadata: Metadata = { title: "Journal" };

async function Journal() {
  const ctx = await requireOnboardedContext();
  const entries = await getJournalEntries(ctx);
  const todayEntry = entries.find((e) => e.entry_on === ctx.today) ?? null;
  const past = entries.filter((e) => e.entry_on !== ctx.today);
  return (
    <>
      <Card className="flex flex-col gap-4">
        <CardTitle>{formatDayLong(ctx.today)}</CardTitle>
        <ActionForm action={saveJournalEntry} submitLabel={todayEntry ? "Mettre à jour" : "Enregistrer"}>
          <fieldset className="flex flex-col gap-2">
            <legend className="pb-1.5 text-[13px] font-medium">Humeur du jour</legend>
            <div className="flex flex-wrap gap-2">
              {MOODS.map((m) => (
                <label key={m.value}>
                  <input type="radio" name="mood" value={m.value} defaultChecked={todayEntry?.mood === m.value} className="peer sr-only" />
                  <span className="grid h-11 cursor-pointer place-items-center rounded-md border border-border-strong px-3.5 text-sm text-text-muted peer-checked:border-primary-600 peer-checked:bg-primary-600 peer-checked:font-semibold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-primary">
                    {m.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="Je suis reconnaissant pour…">
            <textarea name="gratitude" maxLength={1000} defaultValue={todayEntry?.gratitude ?? ""} className={textareaClass} />
          </Field>
          <Field label="Notes libres">
            <textarea name="body" maxLength={20000} defaultValue={todayEntry?.body ?? ""} className={`${textareaClass} min-h-40`} />
          </Field>
        </ActionForm>
      </Card>
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-semibold">Jours précédents</h2>
        {past.length === 0 ? (
          <Card>
            <EmptyState title="Votre journal commence aujourd'hui" description="Vos entrées passées apparaîtront ici, du plus récent au plus ancien." />
          </Card>
        ) : (
          <ul className="flex flex-col gap-3">
            {past.map((e) => (
              <li key={e.id}>
                <Card className="flex flex-col gap-2 p-5">
                  <p className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-semibold">{formatDayLong(e.entry_on)}</span>
                    {e.mood && <span className="text-sm text-text-muted">Humeur : {moodLabel(e.mood)}</span>}
                  </p>
                  {e.gratitude && <p className="text-sm text-text-muted">Gratitude : {e.gratitude}</p>}
                  {e.body && <p className="whitespace-pre-line text-[15px] leading-relaxed">{e.body}</p>}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function JournalPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="font-display text-3xl font-semibold">Journal</h1>
      <Suspense fallback={<div className="h-96" aria-busy="true" />}>
        <Journal />
      </Suspense>
    </div>
  );
}
