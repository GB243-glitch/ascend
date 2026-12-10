import "server-only";
import type { AppContext } from "@/lib/data/context";
import type { CoachAnalysisRow, CoachRecommendationRow, DomainCode } from "@/lib/supabase/database.types";
import { addDays } from "@/lib/dates";
import type { SnapshotInput } from "./snapshot";
import { DOMAIN_CODES } from "./recommendations";

/** Domains the user lets the coach read (active ai_read consents). */
export async function getCoachDomains({ supabase }: AppContext): Promise<DomainCode[]> {
  const { data } = await supabase.from("consents").select("domain_code").eq("scope", "ai_read").is("revoked_at", null);
  const granted = new Set((data ?? []).map((c) => c.domain_code));
  return DOMAIN_CODES.filter((d) => granted.has(d));
}

export type AnalysisWithRecommendations = CoachAnalysisRow & { recommendations: CoachRecommendationRow[] };

export async function getCoachHistory({ supabase }: AppContext): Promise<AnalysisWithRecommendations[]> {
  const { data: analyses } = await supabase
    .from("coach_analyses")
    .select("*")
    .eq("status", "ready")
    .order("analysis_date", { ascending: false })
    .limit(6);
  if (!analyses?.length) return [];
  const { data: recs } = await supabase
    .from("coach_recommendations")
    .select("*")
    .in("analysis_id", analyses.map((a) => a.id))
    .order("created_at", { ascending: true });
  return analyses.map((a) => ({ ...a, recommendations: (recs ?? []).filter((r) => r.analysis_id === a.id) }));
}

/** Reads the last 30 days of the consented domains only. */
export async function loadSnapshotInput(ctx: AppContext, domains: DomainCode[]): Promise<SnapshotInput> {
  const { supabase, today } = ctx;
  const from30 = addDays(today, -29);
  const [goals, habits, actions, metrics, reviews] = await Promise.all([
    supabase.from("goals").select("domain_code, title, horizon, due_on, success_criterion").eq("status", "active").in("domain_code", domains).limit(30),
    supabase.from("habits").select("id, domain_code, title, weekdays, created_at").eq("active", true).in("domain_code", domains).limit(40),
    supabase.from("actions").select("domain_code, planned_on, done_at").in("domain_code", domains).gte("planned_on", from30).lte("planned_on", today).limit(500),
    supabase.from("metrics").select("id, domain_code, name, unit, direction, target_value").eq("active", true).in("domain_code", domains).limit(30),
    supabase.from("reviews").select("id, period_start").eq("period", "day").eq("status", "submitted").gte("period_start", from30),
  ]);

  const habitIds = (habits.data ?? []).map((h) => h.id);
  const metricIds = (metrics.data ?? []).map((m) => m.id);
  const reviewIds = (reviews.data ?? []).map((r) => r.id);
  const [logs, entries, ratings] = await Promise.all([
    habitIds.length
      ? supabase.from("habit_logs").select("habit_id, logged_on, done").in("habit_id", habitIds).gte("logged_on", addDays(today, -13))
      : Promise.resolve({ data: [] }),
    metricIds.length
      ? supabase.from("metric_entries").select("metric_id, recorded_on, value").in("metric_id", metricIds).gte("recorded_on", addDays(today, -89))
      : Promise.resolve({ data: [] }),
    reviewIds.length
      ? supabase.from("domain_ratings").select("domain_code, rating, review_id").in("review_id", reviewIds).in("domain_code", domains)
      : Promise.resolve({ data: [] }),
  ]);

  const reviewDay = new Map((reviews.data ?? []).map((r) => [r.id, r.period_start]));
  return {
    today,
    domains,
    goals: goals.data ?? [],
    habits: habits.data ?? [],
    habitLogs: logs.data ?? [],
    actions: actions.data ?? [],
    metrics: (metrics.data ?? []).map((m) => ({ ...m, target_value: m.target_value === null ? null : Number(m.target_value) })),
    metricEntries: (entries.data ?? []).map((e) => ({ ...e, value: Number(e.value) })),
    ratings: (ratings.data ?? []).map((r) => ({ domain_code: r.domain_code, rating: r.rating, period_start: reviewDay.get(r.review_id) ?? today })),
    dailyReviewDays: (reviews.data ?? []).map((r) => r.period_start),
  };
}
