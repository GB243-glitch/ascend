import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PendingButton } from "@/components/ui/pending-button";
import { addSheetHabit, setSheetRead } from "@/lib/actions/learning";
import { requireOnboardedContext } from "@/lib/data/context";
import { getActiveHabitTitles, getReadSheets } from "@/lib/data/queries";
import { WEEKDAY_LABELS } from "@/lib/dates";
import { LEARNING_SHEETS, findSheet, type LearningSheet } from "@/lib/learning";
import { findDomain } from "@/lib/navigation";
import { cn } from "@/lib/cn";

export function generateStaticParams() {
  return LEARNING_SHEETS.map((s) => ({ fiche: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/apprentissage/[fiche]">): Promise<Metadata> {
  return { title: findSheet((await params).fiche)?.title };
}

function habitDays(weekdays: number[]): string {
  return weekdays.length === 7 ? "tous les jours" : weekdays.map((d) => WEEKDAY_LABELS[d].toLowerCase()).join(", ");
}

async function Actions({ sheet }: { sheet: LearningSheet }) {
  const ctx = await requireOnboardedContext();
  const [read, habits] = await Promise.all([getReadSheets(ctx), getActiveHabitTitles(ctx)]);
  const isRead = read.has(sheet.slug);
  const hasHabit = habits.has(sheet.habit.title);
  return (
    <Card className="flex flex-col gap-4">
      <CardTitle>À essayer</CardTitle>
      <p className="text-[15px]">
        « {sheet.habit.title} », {habitDays(sheet.habit.weekdays)}.
      </p>
      <div className="flex flex-wrap gap-3">
        {hasHabit ? (
          <Badge tone="success">Habitude ajoutée</Badge>
        ) : (
          <form action={addSheetHabit}>
            <input type="hidden" name="slug" value={sheet.slug} />
            <PendingButton className={buttonClasses("primary")}>Ajouter à mes habitudes</PendingButton>
          </form>
        )}
        <form action={setSheetRead}>
          <input type="hidden" name="slug" value={sheet.slug} />
          <input type="hidden" name="read" value={isRead ? "false" : "true"} />
          <PendingButton className={buttonClasses("secondary")}>{isRead ? "Marquer comme non lue" : "Marquer comme lue"}</PendingButton>
        </form>
      </div>
    </Card>
  );
}

export default async function SheetPage({ params }: PageProps<"/apprentissage/[fiche]">) {
  const sheet = findSheet((await params).fiche);
  if (!sheet) notFound();
  const domain = findDomain(sheet.domain);
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-6">
      <Link href="/apprentissage" className="w-max text-sm text-link hover:underline">
        ← Learning Center
      </Link>
      <header className="flex flex-col gap-2">
        <p className="flex items-center gap-2 text-[13px] text-text-muted">
          <span aria-hidden="true" className={cn("size-2 rounded-full", domain?.dotClass)} />
          {domain?.label} · {sheet.minutes} min de lecture
        </p>
        <h1 className="font-display text-3xl font-semibold">{sheet.title}</h1>
        <p className="text-lg text-text-muted">{sheet.summary}</p>
      </header>
      {sheet.sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-semibold">{section.heading}</h2>
          {section.paragraphs?.map((p) => (
            <p key={p} className="text-[16px] leading-relaxed">
              {p}
            </p>
          ))}
          {section.bullets && (
            <ul className="flex list-disc flex-col gap-1.5 pl-5 text-[16px] leading-relaxed marker:text-primary">
              {section.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
      <Suspense fallback={<div className="h-40" aria-busy="true" />}>
        <Actions sheet={sheet} />
      </Suspense>
    </article>
  );
}
