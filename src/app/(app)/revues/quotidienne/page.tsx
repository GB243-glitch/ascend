import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { ActionForm } from "@/components/ui/action-form";
import { ProgressBar } from "@/components/ui/progress-bar";
import { ButtonLink } from "@/components/ui/button";
import { Field, textareaClass } from "@/components/ui/field";
import { submitDailyReview } from "@/lib/actions/review";
import { requireOnboardedContext } from "@/lib/data/context";
import { getDayActions, getTodayHabits, getTodayReview, type DailyReview } from "@/lib/data/queries";
import { formatDayLong } from "@/lib/dates";
import { DOMAINS } from "@/lib/navigation";
import { averageRating } from "@/lib/scores";
import { REVIEW_QUESTIONS } from "@/lib/validation";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Revue du soir" };

const RATINGS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function Summary({ review }: { review: DailyReview }) {
  const average = averageRating(review.ratings);
  return (
    <>
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <CardTitle>Revue enregistrée</CardTitle>
          {average !== null && <p className="text-sm text-text-muted">Moyenne : {average.toLocaleString("fr-FR")} / 10</p>}
        </div>
        <ul className="flex flex-col gap-2.5">
          {DOMAINS.map((d) => {
            const rating = review.ratings.find((r) => r.domain_code === d.code)?.rating;
            return (
              <li key={d.code} className="grid grid-cols-[110px_1fr_44px] items-center gap-3 text-sm">
                <span className="flex items-center gap-2 text-text-muted">
                  <span aria-hidden="true" className={cn("size-2 rounded-full", d.dotClass)} />
                  {d.label}
                </span>
                <ProgressBar value={(rating ?? 0) * 10} label={rating ? `${d.label} : ${rating} sur 10` : `${d.label} : non noté`} fillClassName={d.dotClass} />
                <span className="text-right tabular-nums">{rating ?? "–"}</span>
              </li>
            );
          })}
        </ul>
      </Card>
      {review.answers.length > 0 && (
        <Card className="flex flex-col gap-4">
          {REVIEW_QUESTIONS.map((q) => {
            const answer = review.answers.find((a) => a.question_key === q.key)?.answer;
            if (!answer) return null;
            return (
              <div key={q.key} className="flex flex-col gap-1">
                <p className="text-[13px] font-medium text-text-muted">{q.label}</p>
                <p className="whitespace-pre-line text-[15px]">{answer}</p>
              </div>
            );
          })}
        </Card>
      )}
      <p className="text-sm text-text-muted">La revue de ce soir est close. Rendez-vous demain soir.</p>
      <ButtonLink href="/dashboard" variant="secondary" className="w-max">
        Retour au dashboard
      </ButtonLink>
    </>
  );
}

async function Review() {
  const ctx = await requireOnboardedContext();
  const [review, actions, habits] = await Promise.all([getTodayReview(ctx), getDayActions(ctx), getTodayHabits(ctx)]);
  if (review) return <Summary review={review} />;

  const actionsDone = actions.today.filter((a) => a.done_at).length;
  const habitsDone = habits.filter((h) => h.doneToday).length;
  return (
    <>
      <Card className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <p>
          <span className="font-semibold">
            {actionsDone} / {actions.today.length}
          </span>{" "}
          <span className="text-text-muted">actions faites</span>
        </p>
        <p>
          <span className="font-semibold">
            {habitsDone} / {habits.length}
          </span>{" "}
          <span className="text-text-muted">habitudes cochées</span>
        </p>
      </Card>
      <Card>
        <ActionForm action={submitDailyReview} submitLabel="Enregistrer ma revue">
          <div className="flex flex-col gap-1">
            <CardTitle>Comment s&apos;est passée la journée, domaine par domaine ?</CardTitle>
            <p className="text-sm text-text-muted">1 = très difficile, 10 = excellent. Vous pouvez laisser un domaine sans note.</p>
          </div>
          {DOMAINS.map((d) => (
            <fieldset key={d.code} className="flex flex-col gap-2">
              <legend className="flex items-center gap-2 pb-1.5 text-[13px] font-medium">
                <span aria-hidden="true" className={cn("size-2 rounded-full", d.dotClass)} />
                {d.label}
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {RATINGS.map((n) => (
                  <label key={n}>
                    <input type="radio" name={`rating_${d.code}`} value={n} className="peer sr-only" aria-label={`${d.label} : ${n} sur 10`} />
                    <span
                      aria-hidden="true"
                      className="grid size-11 cursor-pointer place-items-center rounded-md border border-border-strong text-sm tabular-nums text-text-muted peer-checked:border-primary-600 peer-checked:bg-primary-600 peer-checked:font-semibold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-primary"
                    >
                      {n}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          {REVIEW_QUESTIONS.map((q) => (
            <Field key={q.key} label={q.label}>
              <textarea name={q.key} maxLength={5000} className={textareaClass} />
            </Field>
          ))}
          <p className="text-sm text-text-muted">Une fois enregistrée, la revue ne se modifie plus : elle garde la trace de votre journée telle qu&apos;elle était.</p>
        </ActionForm>
      </Card>
    </>
  );
}

async function Title() {
  const { today } = await requireOnboardedContext();
  return <p className="text-[13px] text-text-muted">{formatDayLong(today)}</p>;
}

export default function DailyReviewPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <Suspense fallback={<p className="h-5" />}>
          <Title />
        </Suspense>
        <h1 className="font-display text-3xl font-semibold">Revue du soir</h1>
      </div>
      <Suspense fallback={<div className="h-96" aria-busy="true" />}>
        <Review />
      </Suspense>
    </div>
  );
}
