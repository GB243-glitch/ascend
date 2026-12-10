import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { ActionForm } from "@/components/ui/action-form";
import { ButtonLink } from "@/components/ui/button";
import { PrintButton } from "@/components/ui/print-button";
import { ReviewAnswers, ReviewFields, ReviewRatings } from "@/components/forms/review-fields";
import { submitDailyReview } from "@/lib/actions/review";
import { requireOnboardedContext } from "@/lib/data/context";
import { getDayActions, getTodayHabits, getTodayReview, type DailyReview } from "@/lib/data/queries";
import { formatDayLong } from "@/lib/dates";
import { averageRating } from "@/lib/scores";
import { REVIEW_QUESTIONS } from "@/lib/validation";

export const metadata: Metadata = { title: "Revue du soir" };

function Summary({ review }: { review: DailyReview }) {
  const average = averageRating(review.ratings);
  return (
    <>
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <CardTitle>Revue enregistrée</CardTitle>
          {average !== null && <p className="text-sm text-text-muted">Moyenne : {average.toLocaleString("fr-FR")} / 10</p>}
        </div>
        <ReviewRatings review={review} />
      </Card>
      {review.answers.length > 0 && (
        <Card className="flex flex-col gap-4">
          <ReviewAnswers review={review} questions={REVIEW_QUESTIONS} />
        </Card>
      )}
      <p className="text-sm text-text-muted">La revue de ce soir est close. Rendez-vous demain soir.</p>
      <div className="flex flex-wrap gap-3 print:hidden">
        <ButtonLink href="/dashboard" variant="secondary" className="w-max">
          Retour au dashboard
        </ButtonLink>
        <PrintButton />
      </div>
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
          <ReviewFields title="Comment s'est passée la journée, domaine par domaine ?" questions={REVIEW_QUESTIONS} />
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
