import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { ActionForm } from "@/components/ui/action-form";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, inputClass, textareaClass } from "@/components/ui/field";
import { saveAnnualPlan, saveVision } from "@/lib/actions/journey";
import { requireOnboardedContext } from "@/lib/data/context";
import { getJourneyData, type TimelineEvent } from "@/lib/data/queries";
import { formatDayShort } from "@/lib/dates";
import { DOMAINS, findDomain } from "@/lib/navigation";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "My Journey" };

const KIND_BADGES = {
  vision: { tone: "info", label: "Vision" },
  plan: { tone: "info", label: "Plan" },
  goal: { tone: "success", label: "Objectif" },
  review: { tone: "neutral", label: "Revue" },
} as const;

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

function monthLabel(date: string): string {
  const [y, m] = date.split("-").map(Number);
  const name = MONTHS[m - 1];
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${y}`;
}

function Timeline({ events }: { events: TimelineEvent[] }) {
  if (events.length === 0) {
    return (
      <Card>
        <EmptyState
          title="Votre frise commence ici"
          description="Votre vision, votre plan de l'année, vos objectifs atteints et vos revues longues viendront s'y ajouter."
        />
      </Card>
    );
  }
  const groups: { month: string; items: TimelineEvent[] }[] = [];
  for (const e of events) {
    const month = monthLabel(e.date);
    const last = groups[groups.length - 1];
    if (last?.month === month) last.items.push(e);
    else groups.push({ month, items: [e] });
  }
  return (
    <div className="flex flex-col gap-6">
      {groups.map((g) => (
        <section key={g.month} className="flex flex-col gap-3">
          <h3 className="text-[13px] font-semibold tracking-[0.08em] text-text-subtle">{g.month.toUpperCase()}</h3>
          <ol className="flex flex-col border-l-2 border-border-strong">
            {g.items.map((e, i) => {
              const badge = KIND_BADGES[e.kind];
              const domain = e.domain ? findDomain(e.domain) : undefined;
              return (
                <li key={`${e.date}-${i}`} className="relative flex flex-col gap-1 pb-4 pl-5">
                  <span
                    aria-hidden="true"
                    className={cn("absolute -left-[7px] top-1.5 size-3 rounded-full border-2 border-bg", domain?.dotClass ?? "bg-primary")}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-text-muted">{formatDayShort(e.date)}</span>
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                  </div>
                  <p className="text-[15px]">{e.title}</p>
                  {e.detail && <p className="text-sm text-text-muted">{e.detail}</p>}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}

async function Journey() {
  const ctx = await requireOnboardedContext();
  const { vision, visionCount, plan, timeline } = await getJourneyData(ctx);
  const year = ctx.today.slice(0, 4);
  return (
    <>
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <CardTitle>Ma vision de vie</CardTitle>
          {vision && (
            <span className="text-xs text-text-muted">
              Version {vision.version} · {formatDayShort(vision.created_at.slice(0, 10))}
            </span>
          )}
        </div>
        {vision ? (
          <>
            <p className="whitespace-pre-line text-[15px] leading-relaxed">{vision.statement}</p>
            {vision.core_values.length > 0 && (
              <ul className="flex flex-wrap gap-2" aria-label="Mes valeurs">
                {vision.core_values.map((v) => (
                  <li key={v}>
                    <Badge>{v}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="text-sm text-text-muted">
            Où voulez-vous être dans 5 ou 10 ans ? Quelle personne voulez-vous devenir ? Quelques phrases suffisent ; vous pourrez les revoir à tout moment.
          </p>
        )}
        <details className="group" open={!vision}>
          <summary className="flex h-11 w-max cursor-pointer items-center rounded-md px-3 text-sm font-medium text-link hover:bg-elevated">
            {vision ? "Revoir ma vision" : "Écrire ma vision"}
          </summary>
          <ActionForm action={saveVision} submitLabel="Enregistrer cette version" className="pt-3">
            <Field label="Ma vision">
              <textarea name="statement" required maxLength={4000} defaultValue={vision?.statement ?? ""} className={`${textareaClass} min-h-36`} />
            </Field>
            <Field label="Mes valeurs (séparées par des virgules)" hint={visionCount > 0 ? "L'ancienne version reste dans votre frise." : undefined}>
              <input name="core_values" defaultValue={vision?.core_values.join(", ") ?? ""} placeholder="Famille, santé, intégrité" className={inputClass} />
            </Field>
          </ActionForm>
        </details>
      </Card>

      <Card className="flex flex-col gap-4">
        <CardTitle>Mon plan {year}</CardTitle>
        {plan?.theme && <p className="font-display text-xl font-semibold">« {plan.theme} »</p>}
        {plan && Object.keys(plan.intentions).length > 0 && (
          <ul className="flex flex-col gap-2">
            {DOMAINS.filter((d) => plan.intentions[d.code]).map((d) => (
              <li key={d.code} className="flex items-start gap-2 text-[15px]">
                <span aria-hidden="true" className={cn("mt-2 size-2 shrink-0 rounded-full", d.dotClass)} />
                <span>
                  <span className="text-text-muted">{d.label} : </span>
                  {plan.intentions[d.code]}
                </span>
              </li>
            ))}
          </ul>
        )}
        <details open={!plan}>
          <summary className="flex h-11 w-max cursor-pointer items-center rounded-md px-3 text-sm font-medium text-link hover:bg-elevated">
            {plan ? "Modifier mon plan" : "Poser mon plan de l'année"}
          </summary>
          <ActionForm action={saveAnnualPlan} submitLabel="Enregistrer le plan" className="pt-3">
            <Field label="Le thème de mon année">
              <input name="theme" maxLength={120} defaultValue={plan?.theme ?? ""} placeholder="L'année de la régularité" className={inputClass} />
            </Field>
            {DOMAINS.map((d) => (
              <Field key={d.code} label={`Intention ${d.label.toLowerCase()}`}>
                <input name={`intention_${d.code}`} maxLength={300} defaultValue={plan?.intentions[d.code] ?? ""} className={inputClass} />
              </Field>
            ))}
          </ActionForm>
        </details>
      </Card>

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-lg font-semibold">Ma frise</h2>
        <Timeline events={timeline} />
      </section>
    </>
  );
}

export default function JourneyPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="font-display text-3xl font-semibold">My Journey</h1>
      <Suspense fallback={<div className="h-96" aria-busy="true" />}>
        <Journey />
      </Suspense>
    </div>
  );
}
