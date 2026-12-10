import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { requireOnboardedContext } from "@/lib/data/context";
import { getReadSheets } from "@/lib/data/queries";
import { LEARNING_SHEETS } from "@/lib/learning";
import { DOMAINS } from "@/lib/navigation";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Learning Center" };

async function Sheets() {
  const read = await getReadSheets(await requireOnboardedContext());
  const done = LEARNING_SHEETS.filter((s) => read.has(s.slug)).length;
  return (
    <>
      <Card className="flex flex-col gap-2">
        <p className="text-sm">
          <span className="font-semibold">
            {done} / {LEARNING_SHEETS.length}
          </span>{" "}
          <span className="text-text-muted">fiches lues</span>
        </p>
        <ProgressBar value={(done / LEARNING_SHEETS.length) * 100} label={`${done} fiches lues sur ${LEARNING_SHEETS.length}`} />
      </Card>
      {DOMAINS.map((d) => {
        const sheets = LEARNING_SHEETS.filter((s) => s.domain === d.code);
        if (sheets.length === 0) return null;
        return (
          <section key={d.code} className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <span aria-hidden="true" className={cn("size-2.5 rounded-full", d.dotClass)} />
              {d.label}
            </h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {sheets.map((s) => (
                <li key={s.slug}>
                  <Link
                    href={`/apprentissage/${s.slug}`}
                    className="flex h-full flex-col gap-2 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-border-strong hover:bg-elevated"
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-[15px] font-semibold">{s.title}</span>
                      {read.has(s.slug) ? <Badge tone="success">Lue</Badge> : <span className="shrink-0 text-xs text-text-muted">{s.minutes} min</span>}
                    </span>
                    <span className="text-sm text-text-muted">{s.summary}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}

export default function LearningPage() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-3xl font-semibold">Learning Center</h1>
        <p className="text-text-muted">Des fiches courtes et pratiques. Chacune se termine par une habitude à essayer.</p>
      </div>
      <Suspense fallback={<div className="h-96" aria-busy="true" />}>
        <Sheets />
      </Suspense>
    </div>
  );
}
