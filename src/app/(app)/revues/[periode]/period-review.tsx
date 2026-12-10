import Link from "next/link";
import { Card, CardTitle } from "@/components/ui/card";
import { ActionForm } from "@/components/ui/action-form";
import { PrintButton } from "@/components/ui/print-button";
import { ReviewAnswers, ReviewFields, ReviewRatings } from "@/components/forms/review-fields";
import { ProgressBar } from "@/components/ui/progress-bar";
import { submitPeriodReview } from "@/lib/actions/review";
import { requireOnboardedContext } from "@/lib/data/context";
import { getPastReviews, getPeriodReview, getPeriodStats, type PeriodStats } from "@/lib/data/queries";
import { formatDayShort } from "@/lib/dates";
import { DOMAINS, findDomain } from "@/lib/navigation";
import { PERIOD_NOUNS, PERIOD_QUESTIONS, periodBounds, periodLabel, previousBounds, type LongPeriod } from "@/lib/periods";
import { averageRating, completionRate, metricTrend } from "@/lib/scores";
import { cn } from "@/lib/cn";

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-display text-2xl font-semibold tabular-nums">{value}</span>
      <span className="text-xs text-text-muted">{label}</span>
    </div>
  );
}

function StatsCard({ stats }: { stats: PeriodStats }) {
  const actionRate = completionRate(stats.actionsDone, stats.actionsPlanned);
  const habitRate = completionRate(stats.habitChecks, stats.habitExpected);
  return (
    <Card className="flex flex-col gap-5">
      <CardTitle>Le bilan en chiffres</CardTitle>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat value={`${stats.eveningReviews} / ${stats.elapsedDays}`} label="revues du soir faites" />
        <Stat value={actionRate === null ? "–" : `${actionRate} %`} label={`actions faites (${stats.actionsDone} sur ${stats.actionsPlanned})`} />
        <Stat value={habitRate === null ? "–" : `${habitRate} %`} label="habitudes tenues" />
        <Stat value={String(stats.goalsCompleted.length)} label="objectifs atteints" />
      </div>

      <div className="flex flex-col gap-2.5">
        <p className="text-[13px] font-medium">Moyenne des notes du soir</p>
        {Object.keys(stats.domainAverages).length === 0 ? (
          <p className="text-sm text-text-muted">Aucune revue du soir sur cette période.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {DOMAINS.map((d) => {
              const avg = stats.domainAverages[d.code];
              return (
                <li key={d.code} className="grid grid-cols-[110px_1fr_44px] items-center gap-3 text-sm">
                  <span className="flex items-center gap-2 text-text-muted">
                    <span aria-hidden="true" className={cn("size-2 rounded-full", d.dotClass)} />
                    {d.label}
                  </span>
                  <ProgressBar value={(avg ?? 0) * 10} label={avg === undefined ? `${d.label} : pas de note` : `${d.label} : moyenne ${avg} sur 10`} fillClassName={d.dotClass} />
                  <span className="text-right tabular-nums">{avg === undefined ? "–" : avg.toLocaleString("fr-FR")}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {stats.goalsCompleted.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-[13px] font-medium">Objectifs atteints</p>
          <ul className="flex flex-col gap-1 text-sm">
            {stats.goalsCompleted.map((g) => (
              <li key={g.id} className="flex items-center gap-2">
                <span aria-hidden="true" className={cn("size-2 rounded-full", findDomain(g.domain_code)?.dotClass)} />
                {g.title}
              </li>
            ))}
          </ul>
        </div>
      )}

      {stats.metricChanges.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-[13px] font-medium">Mesures</p>
          <ul className="flex flex-col gap-1 text-sm">
            {stats.metricChanges.map((m) => {
              const { trend } = metricTrend([m.first, m.last], m.direction);
              const unit = m.unit ? ` ${m.unit}` : "";
              return (
                <li key={m.id}>
                  {m.name} : {m.first.toLocaleString("fr-FR")}
                  {unit} → {m.last.toLocaleString("fr-FR")}
                  {unit}
                  {trend === "progress" && <span className="text-success"> (en progrès)</span>}
                  {trend === "decline" && <span className="text-warning"> (en recul)</span>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}

export async function PeriodReview({ period, slug, previous }: { period: LongPeriod; slug: string; previous: boolean }) {
  const ctx = await requireOnboardedContext();
  const current = periodBounds(period, ctx.today);
  const bounds = previous ? previousBounds(period, current.start) : current;
  const questions = PERIOD_QUESTIONS[period];
  const [stats, review, past] = await Promise.all([
    getPeriodStats(ctx, bounds.start, bounds.end),
    getPeriodReview(ctx, period, bounds.start),
    getPastReviews(ctx, period),
  ]);
  const nouns = PERIOD_NOUNS[period];
  const others = past.filter((r) => r.period_start !== bounds.start);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px] font-semibold">{periodLabel(period, bounds)}</p>
        <nav aria-label="Choix de la période" className="print:hidden flex gap-1 rounded-lg border border-border bg-surface p-1 text-sm">
          <Link
            href={`/revues/${slug}`}
            aria-current={!previous ? "page" : undefined}
            className={cn("grid h-9 place-items-center rounded-md px-3.5", !previous ? "bg-elevated font-semibold" : "text-text-muted")}
          >
            {nouns.current}
          </Link>
          <Link
            href={`/revues/${slug}?precedente=1`}
            aria-current={previous ? "page" : undefined}
            className={cn("grid h-9 place-items-center rounded-md px-3.5", previous ? "bg-elevated font-semibold" : "text-text-muted")}
          >
            {nouns.previous}
          </Link>
        </nav>
      </div>

      <StatsCard stats={stats} />

      {review ? (
        <>
          <Card className="flex flex-col gap-4">
            <CardTitle>Vos notes pour la période</CardTitle>
            <ReviewRatings review={review} />
          </Card>
          {review.answers.length > 0 && (
            <Card className="flex flex-col gap-4">
              <ReviewAnswers review={review} questions={questions} />
            </Card>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-text-muted">Cette revue est enregistrée et close.</p>
            <PrintButton />
          </div>
        </>
      ) : (
        <Card>
          <ActionForm action={submitPeriodReview} submitLabel="Enregistrer ma revue">
            <input type="hidden" name="period" value={period} />
            <input type="hidden" name="which" value={previous ? "previous" : "current"} />
            <ReviewFields title="Votre regard sur la période, domaine par domaine" questions={questions} />
          </ActionForm>
        </Card>
      )}

      {others.length > 0 && (
        <section className="flex flex-col gap-3 print:hidden">
          <h2 className="font-display text-lg font-semibold">Revues précédentes</h2>
          <ul className="flex flex-col gap-2">
            {others.map((r) => {
              const avg = averageRating(r.ratings);
              const next = r.answers.find((a) => a.question_key === "next")?.answer;
              return (
                <li key={r.id}>
                  <Card className="flex flex-col gap-1 p-5">
                    <p className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold">{periodLabel(period, { start: r.period_start, end: r.period_end })}</span>
                      {avg !== null && <span className="text-sm text-text-muted">Moyenne {avg.toLocaleString("fr-FR")} / 10</span>}
                    </p>
                    {next && <p className="text-sm text-text-muted">Cap fixé : {next}</p>}
                    {r.submitted_at && <p className="text-xs text-text-subtle">Faite le {formatDayShort(r.submitted_at.slice(0, 10))}</p>}
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
