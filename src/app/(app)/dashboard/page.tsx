import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { CheckItem } from "@/components/ui/check-item";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress-bar";
import { ScoreRing } from "@/components/ui/score-ring";
import { ButtonLink } from "@/components/ui/button";
import { toggleAction, toggleHabit } from "@/lib/actions/planning";
import { requireOnboardedContext } from "@/lib/data/context";
import { getDayActions, getPeriodReview, getRecentReviews, getSettings, getTodayHabits } from "@/lib/data/queries";
import { periodBounds } from "@/lib/periods";
import Link from "next/link";
import { addDays, formatDayLong, formatDayShort, nowTimeIn, weekdayOf } from "@/lib/dates";
import { DOMAINS, findDomain } from "@/lib/navigation";
import { averageRating, completionRate, domainScores, globalScore } from "@/lib/scores";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Dashboard" };

async function Dashboard() {
  const ctx = await requireOnboardedContext();
  const week = periodBounds("week", ctx.today);
  const [actions, habits, reviews, settings, weeklyReview] = await Promise.all([
    getDayActions(ctx),
    getTodayHabits(ctx),
    getRecentReviews(ctx, 7),
    getSettings(ctx),
    getPeriodReview(ctx, "week", week.start),
  ]);

  const latest = reviews[0] ?? null;
  const reviewedToday = latest?.period_start === ctx.today;
  const scores = domainScores(latest?.ratings ?? []);
  const score = globalScore(scores);
  const actionsDone = actions.today.filter((a) => a.done_at).length;
  const habitsDone = habits.filter((h) => h.doneToday).length;
  const dayRate = completionRate(actionsDone + habitsDone, actions.today.length + habits.length);
  const lastDays = Array.from({ length: 7 }, (_, i) => addDays(ctx.today, i - 6)).map((day) => ({
    day,
    average: averageRating(reviews.find((r) => r.period_start === day)?.ratings ?? []),
  }));
  const name = ctx.profile?.display_name;
  const eveningAt = settings?.evening_review_at.slice(0, 5) ?? "21:00";
  const reminders: { href: string; text: string }[] = [];
  if (!reviewedToday && nowTimeIn(ctx.profile?.timezone ?? "") >= eveningAt) {
    reminders.push({ href: "/revues/quotidienne", text: "C'est l'heure de votre revue du soir : cinq minutes pour faire le point." });
  }
  if (settings && weekdayOf(ctx.today) === settings.weekly_review_day && !weeklyReview) {
    reminders.push({ href: "/revues/hebdomadaire", text: "C'est le jour de votre revue de la semaine." });
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="text-[13px] text-text-muted">{formatDayLong(ctx.today)}</p>
          <h1 className="font-display text-3xl font-semibold">{name ? `Bonjour ${name}` : "Votre journée"}</h1>
        </div>
        {reviewedToday ? (
          <ButtonLink href="/revues/quotidienne" variant="secondary">
            Revue du soir faite · voir
          </ButtonLink>
        ) : (
          <ButtonLink href="/revues/quotidienne">Commencer la revue du soir</ButtonLink>
        )}
      </div>

      {reminders.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label="Rappels">
          {reminders.map((r) => (
            <li key={r.href}>
              <Link
                href={r.href}
                className="flex items-center justify-between gap-3 rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-[15px] hover:bg-primary/15"
              >
                <span>{r.text}</span>
                <span aria-hidden="true" className="text-link">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="flex flex-col gap-4 lg:col-span-5">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <ScoreRing score={score} />
            <ul className="flex w-full flex-1 flex-col gap-2.5">
              {DOMAINS.map((d) => {
                const value = scores[d.code];
                return (
                  <li key={d.code} className="grid grid-cols-[96px_1fr_28px] items-center gap-2.5 text-[13px]">
                    <span className="flex items-center gap-2 text-text-muted">
                      <span aria-hidden="true" className={cn("size-2 rounded-full", d.dotClass)} />
                      {d.label}
                    </span>
                    <ProgressBar
                      value={value ?? 0}
                      label={value === undefined ? `Score ${d.label} : pas encore de données` : `Score ${d.label} : ${value} sur 100`}
                      fillClassName={d.dotClass}
                      className="h-1.5"
                    />
                    <span className="text-right tabular-nums text-text-subtle">{value ?? "–"}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="text-xs text-text-muted">
            {latest
              ? `D'après votre revue du ${formatDayShort(latest.period_start)} : chaque note sur 10 est ramenée sur 100, le score global en est la moyenne.`
              : "Le score apparaît après votre première revue du soir."}
          </p>
        </Card>

        <Card className="flex flex-col gap-4 lg:col-span-7">
          <div className="flex items-baseline justify-between gap-2">
            <CardTitle>Actions du jour</CardTitle>
            {actions.today.length > 0 && (
              <span className="text-sm text-text-muted">
                {actionsDone} / {actions.today.length} faites
              </span>
            )}
          </div>
          {actions.today.length === 0 && actions.overdue.length === 0 ? (
            <EmptyState
              title="Aucune action pour aujourd'hui"
              description="Ajoutez deux ou trois actions concrètes qui font avancer vos objectifs."
              action={
                <ButtonLink href="/saisie" variant="secondary">
                  Ajouter une action
                </ButtonLink>
              }
            />
          ) : (
            <>
              <ul className="flex flex-col gap-2">
                {actions.today.map((a) => (
                  <CheckItem
                    key={a.id}
                    id={a.id}
                    done={Boolean(a.done_at)}
                    label={a.title}
                    action={toggleAction}
                    dotClass={findDomain(a.domain_code)?.dotClass}
                    meta={a.priority === 1 ? "Priorité haute" : undefined}
                  />
                ))}
              </ul>
              {actions.overdue.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className="text-[13px] font-medium text-warning">En retard</p>
                  <ul className="flex flex-col gap-2">
                    {actions.overdue.map((a) => (
                      <CheckItem
                        key={a.id}
                        id={a.id}
                        done={false}
                        label={a.title}
                        action={toggleAction}
                        dotClass={findDomain(a.domain_code)?.dotClass}
                        meta={`Prévue le ${formatDayShort(a.planned_on)}`}
                      />
                    ))}
                  </ul>
                </div>
              )}
              <ButtonLink href="/saisie" variant="ghost" className="w-max px-3">
                Ajouter une action
              </ButtonLink>
            </>
          )}
        </Card>

        <Card className="flex flex-col gap-4 lg:col-span-7">
          <div className="flex items-baseline justify-between gap-2">
            <CardTitle>7 derniers jours</CardTitle>
            {dayRate !== null && <span className="text-sm text-text-muted">Aujourd&apos;hui : {dayRate} % fait</span>}
          </div>
          {reviews.length === 0 ? (
            <EmptyState
              title="Pas encore d'historique"
              description="Chaque revue du soir ajoute un point ici. Une semaine suffit pour voir une tendance."
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {lastDays.map(({ day, average }) => (
                <li key={day} className="grid grid-cols-[64px_1fr_40px] items-center gap-3 text-[13px]">
                  <span className="text-text-muted">{formatDayShort(day)}</span>
                  <ProgressBar
                    value={(average ?? 0) * 10}
                    label={average === null ? `${formatDayShort(day)} : pas de revue` : `${formatDayShort(day)} : moyenne ${average} sur 10`}
                    className="h-2"
                  />
                  <span className="text-right tabular-nums text-text-subtle">{average === null ? "–" : average.toLocaleString("fr-FR")}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="flex flex-col gap-4 lg:col-span-5">
          <div className="flex items-baseline justify-between gap-2">
            <CardTitle>Habitudes du jour</CardTitle>
            {habits.length > 0 && (
              <span className="text-sm text-text-muted">
                {habitsDone} / {habits.length}
              </span>
            )}
          </div>
          {habits.length === 0 ? (
            <EmptyState
              title="Aucune habitude prévue aujourd'hui"
              description="Commencez par deux ou trois habitudes simples."
              action={
                <ButtonLink href="/saisie" variant="secondary">
                  Ajouter une habitude
                </ButtonLink>
              }
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {habits.map((h) => (
                <CheckItem key={h.id} id={h.id} done={h.doneToday} label={h.title} action={toggleHabit} dotClass={findDomain(h.domain_code)?.dotClass} />
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

export default function DashboardPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <Suspense fallback={<div className="h-[600px]" aria-busy="true" />}>
        <Dashboard />
      </Suspense>
    </div>
  );
}
