import { Card, CardTitle } from "@/components/ui/card";
import { ActionForm } from "@/components/ui/action-form";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { CheckItem } from "@/components/ui/check-item";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, inputClass } from "@/components/ui/field";
import { PendingButton } from "@/components/ui/pending-button";
import { ScoreRing } from "@/components/ui/score-ring";
import { Sparkline } from "@/components/ui/sparkline";
import { addSuggestedMetric, archiveMetric, createMetric, recordMetric } from "@/lib/actions/metrics";
import { toggleHabit } from "@/lib/actions/planning";
import { requireOnboardedContext } from "@/lib/data/context";
import { getDomainPageData, type MetricWithEntries } from "@/lib/data/queries";
import { formatDayShort } from "@/lib/dates";
import { METRIC_PRESETS } from "@/lib/metric-presets";
import type { Domain } from "@/lib/navigation";
import { metricTrend } from "@/lib/scores";
import { cn } from "@/lib/cn";

const HORIZON_LABELS = { year: "Annuel", quarter: "Trimestriel", month: "Mensuel" } as const;

const TREND_BADGES = {
  progress: { tone: "success", label: "En progrès" },
  decline: { tone: "warning", label: "En recul" },
  stable: { tone: "neutral", label: "Stable" },
} as const;

function formatValue(value: number, unit: string | null): string {
  const text = value.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
  return unit ? `${text} ${unit}` : text;
}

function MetricCard({ metric, domain, today }: { metric: MetricWithEntries; domain: Domain; today: string }) {
  const values = metric.entries.map((e) => e.value);
  const last = metric.entries[metric.entries.length - 1];
  const { delta, trend } = metricTrend(values, metric.direction);
  const badge = trend === "unknown" ? null : TREND_BADGES[trend];
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <p className="text-[15px] font-semibold">{metric.name}</p>
          <p className="text-xs text-text-muted">
            {last ? `Dernier relevé : ${formatValue(last.value, metric.unit)}, le ${formatDayShort(last.recorded_on)}` : "Aucun relevé pour l'instant"}
            {metric.target_value !== null && ` · cible ${formatValue(metric.target_value, metric.unit)}`}
          </p>
        </div>
        {badge && <Badge tone={badge.tone}>{badge.label}</Badge>}
      </div>
      {values.length > 0 && (
        <Sparkline
          values={values}
          strokeClassName={domain.strokeClass}
          fillClassName={domain.fillClass}
          label={
            delta === null
              ? `${metric.name} : un seul relevé sur 30 jours`
              : `${metric.name} sur 30 jours : de ${formatValue(values[0], metric.unit)} à ${formatValue(values[values.length - 1], metric.unit)}`
          }
        />
      )}
      <ActionForm action={recordMetric} submitLabel="Noter" className="gap-3">
        <input type="hidden" name="metric_id" value={metric.id} />
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <Field label={`Valeur${metric.unit ? ` (${metric.unit})` : ""}`}>
            <input name="value" inputMode="decimal" required placeholder="0" className={inputClass} />
          </Field>
          <Field label="Jour">
            <input name="recorded_on" type="date" required defaultValue={today} max={today} className={inputClass} />
          </Field>
        </div>
      </ActionForm>
      <form action={archiveMetric} className="-ml-3">
        <input type="hidden" name="id" value={metric.id} />
        <PendingButton className="h-11 rounded-md px-3 text-sm font-medium text-text-muted hover:bg-elevated hover:text-text">
          Ne plus suivre cette mesure
        </PendingButton>
      </form>
    </li>
  );
}

function NewMetricForm({ domain, existing }: { domain: Domain; existing: readonly string[] }) {
  const presets = METRIC_PRESETS[domain.code].filter((p) => !existing.includes(p.name));
  return (
    <div className="flex flex-col gap-4">
      {presets.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-[13px] font-medium">Suggestions</p>
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <form key={p.name} action={addSuggestedMetric}>
                <input type="hidden" name="domain_code" value={domain.code} />
                <input type="hidden" name="name" value={p.name} />
                <input type="hidden" name="unit" value={p.unit} />
                <input type="hidden" name="direction" value={p.direction} />
                <PendingButton className="h-11 rounded-md border border-border-strong px-3.5 text-sm hover:bg-elevated">
                  + {p.name}
                  {p.unit && <span className="text-text-muted"> ({p.unit})</span>}
                </PendingButton>
              </form>
            ))}
          </div>
        </div>
      )}
      <ActionForm action={createMetric} submitLabel="Ajouter la mesure">
        <input type="hidden" name="domain_code" value={domain.code} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nom">
            <input name="name" required maxLength={80} placeholder="Tour de taille" className={inputClass} />
          </Field>
          <Field label="Unité (facultatif)">
            <input name="unit" maxLength={24} placeholder="cm" className={inputClass} />
          </Field>
          <Field label="Le progrès, c'est quand la valeur…">
            <select name="direction" defaultValue="up" className={inputClass}>
              <option value="up">monte</option>
              <option value="down">baisse</option>
              <option value="neutral">je veux juste suivre</option>
            </select>
          </Field>
          <Field label="Cible (facultatif)">
            <input name="target_value" inputMode="decimal" placeholder="80" className={inputClass} />
          </Field>
        </div>
      </ActionForm>
    </div>
  );
}

export async function DomainPage({ domain }: { domain: Domain }) {
  const ctx = await requireOnboardedContext();
  const data = await getDomainPageData(ctx, domain.code);
  const lastRating = data.ratings[data.ratings.length - 1];
  const ratingValues = data.ratings.map((r) => r.rating);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className={cn("size-3 rounded-full", domain.dotClass)} />
        <h1 className="font-display text-3xl font-semibold">{domain.label}</h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="flex flex-col items-center gap-4 sm:flex-row lg:col-span-5 lg:flex-col lg:items-stretch">
          <div className="flex justify-center">
            <ScoreRing score={lastRating ? lastRating.rating * 10 : null} caption="score du domaine" />
          </div>
          <div className="flex w-full flex-col gap-2">
            {ratingValues.length > 1 && (
              <Sparkline
                values={ratingValues}
                strokeClassName={domain.strokeClass}
                fillClassName={domain.fillClass}
                label={`Notes du soir sur 30 jours, de ${ratingValues[0]} à ${ratingValues[ratingValues.length - 1]} sur 10`}
              />
            )}
            <p className="text-xs text-text-muted">
              {lastRating
                ? `Votre note du ${formatDayShort(lastRating.day)} (${lastRating.rating}/10), ramenée sur 100. La courbe montre vos notes des 30 derniers jours.`
                : "Le score apparaît quand vous notez ce domaine dans la revue du soir."}
            </p>
          </div>
        </Card>

        <div className="flex flex-col gap-5 lg:col-span-7">
          <Card className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-2">
              <CardTitle>Objectifs</CardTitle>
              <ButtonLink href="/objectifs" variant="ghost" className="px-3">
                Gérer
              </ButtonLink>
            </div>
            {data.goals.length === 0 ? (
              <p className="text-sm text-text-muted">Aucun objectif en cours dans ce domaine.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {data.goals.map((g) => (
                  <li key={g.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="text-[15px]">{g.title}</span>
                    <span className="shrink-0 text-xs text-text-muted">
                      {g.status === "paused" ? "En pause" : HORIZON_LABELS[g.horizon]}
                      {g.due_on && ` · ${formatDayShort(g.due_on)}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-2">
              <CardTitle>Habitudes du jour</CardTitle>
              <ButtonLink href="/saisie" variant="ghost" className="px-3">
                Ajouter
              </ButtonLink>
            </div>
            {data.habits.length === 0 ? (
              <p className="text-sm text-text-muted">Aucune habitude de ce domaine prévue aujourd&apos;hui.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {data.habits.map((h) => (
                  <CheckItem key={h.id} id={h.id} done={h.doneToday} label={h.title} action={toggleHabit} />
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-semibold">Mesures</h2>
        {data.metrics.length === 0 ? (
          <Card>
            <EmptyState
              title="Aucune mesure suivie"
              description="Choisissez une ou deux mesures simples à noter régulièrement. Leur courbe montre vos progrès dans le temps."
            />
          </Card>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {data.metrics.map((m) => (
              <MetricCard key={m.id} metric={m} domain={domain} today={ctx.today} />
            ))}
          </ul>
        )}
        <Card className="flex flex-col gap-4">
          <CardTitle>Suivre une nouvelle mesure</CardTitle>
          <NewMetricForm domain={domain} existing={data.metrics.map((m) => m.name)} />
        </Card>
      </section>
    </div>
  );
}
