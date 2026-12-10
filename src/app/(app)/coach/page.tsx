import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { ActionForm } from "@/components/ui/action-form";
import { PendingButton } from "@/components/ui/pending-button";
import { EmptyState } from "@/components/ui/empty-state";
import { acceptRecommendation, dismissRecommendation, saveCoachConsent } from "@/lib/actions/coach";
import { requireOnboardedContext } from "@/lib/data/context";
import { getCoachDomains, getCoachHistory, type AnalysisWithRecommendations } from "@/lib/coach/data";
import { isCoachConfigured } from "@/lib/coach/claude";
import { DOMAINS, findDomain } from "@/lib/navigation";
import { WEEKDAY_LABELS, addDays, formatDayLong, formatDayShort } from "@/lib/dates";
import type { CoachRecommendationRow } from "@/lib/supabase/database.types";
import { RunAnalysisForm } from "./run-form";

export const metadata: Metadata = { title: "AI Coach" };

/** An analysis can take up to a minute: give the server action room. */
export const maxDuration = 120;

function describeItem(r: CoachRecommendationRow, analysisDate: string): string {
  if (r.kind === "habit") {
    const days = r.weekdays ?? [];
    return `Habitude « ${r.item_title} », ${days.length === 7 ? "tous les jours" : days.map((d) => WEEKDAY_LABELS[d].toLowerCase()).join(", ")}`;
  }
  const due = r.due_in_days ?? 0;
  return `Action « ${r.item_title} », ${due === 0 ? "aujourd'hui" : `vers le ${formatDayShort(addDays(analysisDate, due))}`}`;
}

function Recommendation({ r, analysisDate }: { r: CoachRecommendationRow; analysisDate: string }) {
  const domain = findDomain(r.domain_code);
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wide ${domain?.textClass ?? ""}`}>
          <span className={`size-2 rounded-full ${domain?.dotClass ?? ""}`} aria-hidden="true" />
          {domain?.label}
        </span>
        {r.status === "accepted" && <Badge tone="success">Acceptée</Badge>}
        {r.status === "dismissed" && <Badge tone="neutral">Ignorée</Badge>}
      </div>
      <p className="text-[17px] font-semibold">{r.title}</p>
      <p className="text-sm leading-relaxed text-text-muted">{r.rationale}</p>
      <p className="text-sm">{describeItem(r, analysisDate)}</p>
      {r.status === "proposed" && (
        <div className="flex flex-wrap gap-3">
          <form action={acceptRecommendation}>
            <input type="hidden" name="id" value={r.id} />
            <PendingButton className={buttonClasses("primary")}>Accepter</PendingButton>
          </form>
          <form action={dismissRecommendation}>
            <input type="hidden" name="id" value={r.id} />
            <PendingButton className={buttonClasses("ghost")}>Ignorer</PendingButton>
          </form>
        </div>
      )}
    </li>
  );
}

function AnalysisCard({ analysis }: { analysis: AnalysisWithRecommendations }) {
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <CardTitle>Analyse du {formatDayLong(analysis.analysis_date)}</CardTitle>
        <p className="text-xs text-text-subtle">Domaines lus : {analysis.domains.map((d) => findDomain(d)?.label).join(", ")}</p>
      </div>
      <p className="text-[15px] leading-relaxed">{analysis.summary}</p>
      {analysis.recommendations.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {analysis.recommendations.map((r) => (
            <Recommendation key={r.id} r={r} analysisDate={analysis.analysis_date} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-text-muted">Pas de proposition cette fois.</p>
      )}
    </Card>
  );
}

async function Coach() {
  const ctx = await requireOnboardedContext();
  const configured = isCoachConfigured();
  const [domains, history] = await Promise.all([getCoachDomains(ctx), getCoachHistory(ctx)]);
  const latest = history[0];
  const doneToday = latest?.analysis_date === ctx.today;

  return (
    <>
      {!configured && (
        <p role="status" className="rounded-md border border-warning/40 bg-warning/10 p-4 text-sm text-warning">
          Le coach n&apos;est pas encore activé : la clé de l&apos;API Claude n&apos;est pas configurée sur le serveur.
        </p>
      )}

      <Card className="flex flex-col gap-4">
        <CardTitle>Ce que le coach peut lire</CardTitle>
        <p className="text-sm leading-relaxed text-text-muted">
          Pour chaque domaine coché, le coach reçoit un résumé chiffré de vos 30 derniers jours : objectifs actifs, habitudes et leur régularité, actions, mesures et notes de vos revues.
          Il ne reçoit jamais votre journal, votre prénom ni votre e-mail. Vous pouvez retirer une autorisation à tout moment.
        </p>
        <ActionForm action={saveCoachConsent} submitLabel="Enregistrer" submitVariant="secondary">
          <fieldset className="flex flex-wrap gap-2">
            <legend className="sr-only">Domaines autorisés</legend>
            {DOMAINS.map((d) => (
              <label key={d.code} className="relative">
                <input type="checkbox" name="domains" value={d.code} defaultChecked={domains.includes(d.code)} className="peer sr-only" />
                <span className="flex h-11 cursor-pointer items-center gap-2 rounded-md border border-border-strong px-3.5 text-sm text-text-muted peer-checked:border-primary-600 peer-checked:bg-primary-600/15 peer-checked:font-semibold peer-checked:text-text peer-focus-visible:outline-2 peer-focus-visible:outline-primary">
                  <span className={`size-2 rounded-full ${d.dotClass}`} aria-hidden="true" />
                  {d.label}
                </span>
              </label>
            ))}
          </fieldset>
        </ActionForm>
      </Card>

      {!doneToday && (
        <Card className="flex flex-col gap-4">
          <CardTitle>Analyse du jour</CardTitle>
          <p className="text-sm leading-relaxed text-text-muted">
            Une analyse par jour. Le coach propose jusqu&apos;à trois petits pas ; rien n&apos;est ajouté à vos habitudes ou actions sans votre accord.
          </p>
          {domains.length === 0 && <p className="text-sm text-warning">Cochez au moins un domaine ci-dessus pour lancer une analyse.</p>}
          <RunAnalysisForm disabled={!configured || domains.length === 0} />
        </Card>
      )}

      {latest ? (
        <AnalysisCard analysis={latest} />
      ) : (
        <Card>
          <EmptyState title="Pas encore d'analyse" description="Autorisez un ou plusieurs domaines, puis lancez votre première analyse." />
        </Card>
      )}

      {history.length > 1 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-lg font-semibold">Analyses précédentes</h2>
          {history.slice(1).map((a) => (
            <details key={a.id} className="rounded-lg border border-border bg-card p-5">
              <summary className="cursor-pointer font-semibold">{formatDayLong(a.analysis_date)}</summary>
              <div className="mt-4">
                <AnalysisCard analysis={a} />
              </div>
            </details>
          ))}
        </section>
      )}
    </>
  );
}

export default function CoachPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-3xl font-semibold">AI Coach</h1>
        <p className="text-text-muted">Des propositions fondées sur vos données. C&apos;est vous qui décidez.</p>
      </div>
      <Suspense fallback={<div className="h-96" aria-busy="true" />}>
        <Coach />
      </Suspense>
    </div>
  );
}
