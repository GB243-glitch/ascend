import type { DomainCode } from "@/lib/supabase/database.types";

export type Rating = { domain_code: DomainCode; rating: number };

/**
 * Scores are explainable on purpose: a domain score is the latest evening
 * rating (1 to 10) times ten, and the global score is their average.
 */
export function domainScores(ratings: readonly Rating[]): Partial<Record<DomainCode, number>> {
  const scores: Partial<Record<DomainCode, number>> = {};
  for (const r of ratings) scores[r.domain_code] = r.rating * 10;
  return scores;
}

export function globalScore(scores: Partial<Record<DomainCode, number>>): number | null {
  const values = Object.values(scores).filter((v): v is number => typeof v === "number");
  if (values.length === 0) return null;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

/** Average rating (1 to 10) of one review, rounded to one decimal. */
export function averageRating(ratings: readonly Rating[]): number | null {
  if (ratings.length === 0) return null;
  return Math.round((ratings.reduce((a, r) => a + r.rating, 0) / ratings.length) * 10) / 10;
}

/** Share of today's items that are done, 0 to 100. Null when there is nothing planned. */
export function completionRate(done: number, total: number): number | null {
  if (total <= 0) return null;
  return Math.round((Math.min(done, total) / total) * 100);
}
