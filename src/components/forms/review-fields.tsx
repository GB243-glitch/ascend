import { CardTitle } from "@/components/ui/card";
import { Field, textareaClass } from "@/components/ui/field";
import { ProgressBar } from "@/components/ui/progress-bar";
import type { DailyReview } from "@/lib/data/queries";
import { DOMAINS } from "@/lib/navigation";
import { cn } from "@/lib/cn";

const RATINGS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** Domain ratings (1 to 10) and open questions, shared by every review. */
export function ReviewFields({ title, questions }: { title: string; questions: readonly { key: string; label: string }[] }) {
  return (
    <>
      <div className="flex flex-col gap-1">
        <CardTitle>{title}</CardTitle>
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
      {questions.map((q) => (
        <Field key={q.key} label={q.label}>
          <textarea name={q.key} maxLength={5000} className={textareaClass} />
        </Field>
      ))}
      <p className="text-sm text-text-muted">Une fois enregistrée, la revue ne se modifie plus : elle garde la trace de la période telle qu&apos;elle était.</p>
    </>
  );
}

/** Ratings as bars, then the written answers. */
export function ReviewRatings({ review }: { review: DailyReview }) {
  return (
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
  );
}

export function ReviewAnswers({ review, questions }: { review: DailyReview; questions: readonly { key: string; label: string }[] }) {
  return (
    <>
      {questions.map((q) => {
        const answer = review.answers.find((a) => a.question_key === q.key)?.answer;
        if (!answer) return null;
        return (
          <div key={q.key} className="flex flex-col gap-1">
            <p className="text-[13px] font-medium text-text-muted">{q.label}</p>
            <p className="whitespace-pre-line text-[15px]">{answer}</p>
          </div>
        );
      })}
    </>
  );
}
