import "server-only";
import type { AppContext } from "./context";
import { addDays, weekdayOf } from "@/lib/dates";
import { averageRating } from "@/lib/scores";
import type { AnnualPlanRow, DomainCode, LifeVisionRow, MetricEntryRow, MetricRow, ActionRow, DomainRatingRow, GoalRow, HabitRow, JournalEntryRow, ReviewAnswerRow, ReviewRow } from "@/lib/supabase/database.types";

/** Read helpers. Each query is scoped by RLS; failures surface as empty lists. */

export async function getGoals({ supabase }: AppContext): Promise<GoalRow[]> {
  const { data } = await supabase.from("goals").select("*").order("created_at", { ascending: false });
  return data ?? [];
}

export async function getActiveGoals({ supabase }: AppContext): Promise<Pick<GoalRow, "id" | "title" | "domain_code">[]> {
  const { data } = await supabase.from("goals").select("id, title, domain_code").eq("status", "active").order("title");
  return data ?? [];
}

export type DayActions = { today: ActionRow[]; overdue: ActionRow[] };

/** Today's actions, plus earlier ones still open so nothing is silently dropped. */
export async function getDayActions({ supabase, today }: AppContext): Promise<DayActions> {
  const [todayRes, overdueRes] = await Promise.all([
    supabase.from("actions").select("*").eq("planned_on", today).order("priority").order("created_at"),
    supabase
      .from("actions")
      .select("*")
      .lt("planned_on", today)
      .gte("planned_on", addDays(today, -14))
      .is("done_at", null)
      .order("planned_on")
      .limit(20),
  ]);
  return { today: todayRes.data ?? [], overdue: overdueRes.data ?? [] };
}

export async function getUpcomingActions({ supabase, today }: AppContext): Promise<ActionRow[]> {
  const { data } = await supabase.from("actions").select("*").gt("planned_on", today).order("planned_on").limit(30);
  return data ?? [];
}

export type HabitWithStatus = HabitRow & { doneToday: boolean };

/** Active habits expected today, with whether they are checked. */
export async function getTodayHabits({ supabase, today }: AppContext): Promise<HabitWithStatus[]> {
  const [habitsRes, logsRes] = await Promise.all([
    supabase.from("habits").select("*").eq("active", true).contains("weekdays", [weekdayOf(today)]).order("created_at"),
    supabase.from("habit_logs").select("habit_id").eq("logged_on", today).eq("done", true),
  ]);
  const done = new Set((logsRes.data ?? []).map((l) => l.habit_id));
  return (habitsRes.data ?? []).map((h) => ({ ...h, doneToday: done.has(h.id) }));
}

export async function getActiveHabits({ supabase }: AppContext): Promise<HabitRow[]> {
  const { data } = await supabase.from("habits").select("*").eq("active", true).order("created_at");
  return data ?? [];
}

export async function getJournalEntries({ supabase }: AppContext, limit = 30): Promise<JournalEntryRow[]> {
  const { data } = await supabase.from("journal_entries").select("*").order("entry_on", { ascending: false }).limit(limit);
  return data ?? [];
}

export async function getJournalEntry({ supabase, today }: AppContext): Promise<JournalEntryRow | null> {
  const { data } = await supabase.from("journal_entries").select("*").eq("entry_on", today).maybeSingle();
  return data;
}

export type DailyReview = ReviewRow & { ratings: DomainRatingRow[]; answers: ReviewAnswerRow[] };

async function withDetails({ supabase }: AppContext, reviews: ReviewRow[]): Promise<DailyReview[]> {
  if (reviews.length === 0) return [];
  const ids = reviews.map((r) => r.id);
  const [ratingsRes, answersRes] = await Promise.all([
    supabase.from("domain_ratings").select("*").in("review_id", ids),
    supabase.from("review_answers").select("*").in("review_id", ids),
  ]);
  return reviews.map((r) => ({
    ...r,
    ratings: (ratingsRes.data ?? []).filter((x) => x.review_id === r.id),
    answers: (answersRes.data ?? []).filter((x) => x.review_id === r.id),
  }));
}

export async function getTodayReview(ctx: AppContext): Promise<DailyReview | null> {
  const { data } = await ctx.supabase
    .from("reviews")
    .select("*")
    .eq("period", "day")
    .eq("period_start", ctx.today)
    .eq("status", "submitted")
    .maybeSingle();
  const [review] = await withDetails(ctx, data ? [data] : []);
  return review ?? null;
}

/** Submitted evening reviews of the last `days` days, newest first. */
export async function getRecentReviews(ctx: AppContext, days = 7): Promise<DailyReview[]> {
  const { data } = await ctx.supabase
    .from("reviews")
    .select("*")
    .eq("period", "day")
    .eq("status", "submitted")
    .gt("period_start", addDays(ctx.today, -days))
    .lte("period_start", ctx.today)
    .order("period_start", { ascending: false });
  return withDetails(ctx, data ?? []);
}

export type MetricWithEntries = MetricRow & {
  entries: MetricEntryRow[];
};

export type DomainPageData = {
  goals: GoalRow[];
  habits: HabitWithStatus[];
  metrics: MetricWithEntries[];
  /** This domain's evening ratings, oldest first, over the last 30 days. */
  ratings: { day: string; rating: number }[];
};

export async function getDomainPageData(ctx: AppContext, domain: DomainCode): Promise<DomainPageData> {
  const { supabase, today } = ctx;
  const since = addDays(today, -30);
  const [goalsRes, habits, metricsRes, reviewsRes] = await Promise.all([
    supabase.from("goals").select("*").eq("domain_code", domain).in("status", ["active", "paused"]).order("created_at"),
    getTodayHabits(ctx),
    supabase.from("metrics").select("*").eq("domain_code", domain).eq("active", true).order("created_at"),
    supabase.from("reviews").select("id, period_start").eq("period", "day").eq("status", "submitted").gt("period_start", since).order("period_start"),
  ]);
  const metrics = metricsRes.data ?? [];
  const reviews = reviewsRes.data ?? [];
  const [entriesRes, ratingsRes] = await Promise.all([
    metrics.length
      ? supabase.from("metric_entries").select("*").in("metric_id", metrics.map((m) => m.id)).gt("recorded_on", since).order("recorded_on")
      : Promise.resolve({ data: [] as MetricEntryRow[] }),
    reviews.length
      ? supabase.from("domain_ratings").select("review_id, rating").eq("domain_code", domain).in("review_id", reviews.map((r) => r.id))
      : Promise.resolve({ data: [] as { review_id: string; rating: number }[] }),
  ]);
  const entries = entriesRes.data ?? [];
  const ratingByReview = new Map((ratingsRes.data ?? []).map((r) => [r.review_id, r.rating]));
  return {
    goals: goalsRes.data ?? [],
    habits: habits.filter((h) => h.domain_code === domain),
    metrics: metrics.map((m) => ({ ...m, entries: entries.filter((e) => e.metric_id === m.id) })),
    ratings: reviews.flatMap((r) => {
      const rating = ratingByReview.get(r.id);
      return rating === undefined ? [] : [{ day: r.period_start, rating }];
    }),
  };
}

export type PeriodStats = {
  /** Days in the period up to today. */
  elapsedDays: number;
  eveningReviews: number;
  /** Average evening rating per domain over the period (1 to 10). */
  domainAverages: Partial<Record<DomainCode, number>>;
  actionsPlanned: number;
  actionsDone: number;
  habitChecks: number;
  habitExpected: number;
  goalsCompleted: Pick<GoalRow, "id" | "title" | "domain_code" | "completed_at">[];
  metricChanges: { id: string; name: string; unit: string | null; direction: MetricRow["direction"]; first: number; last: number }[];
};

function daysBetween(start: string, end: string): string[] {
  const days: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
  return days;
}

/** Figures behind a long review, all computed from what the user recorded. */
export async function getPeriodStats(ctx: AppContext, start: string, end: string): Promise<PeriodStats> {
  const { supabase, today } = ctx;
  const until = end < today ? end : today;
  const days = until >= start ? daysBetween(start, until) : [];
  const [reviewsRes, actionsRes, habitsRes, logsRes, goalsRes, metricsRes] = await Promise.all([
    supabase.from("reviews").select("id").eq("period", "day").eq("status", "submitted").gte("period_start", start).lte("period_start", end),
    supabase.from("actions").select("done_at").gte("planned_on", start).lte("planned_on", end),
    supabase.from("habits").select("id, weekdays, created_at, active"),
    supabase.from("habit_logs").select("habit_id").eq("done", true).gte("logged_on", start).lte("logged_on", end),
    supabase
      .from("goals")
      .select("id, title, domain_code, completed_at")
      .eq("status", "completed")
      .gte("completed_at", `${start}T00:00:00Z`)
      .lte("completed_at", `${end}T23:59:59Z`)
      .order("completed_at"),
    supabase.from("metrics").select("id, name, unit, direction").eq("active", true),
  ]);
  const reviewIds = (reviewsRes.data ?? []).map((r) => r.id);
  const metrics = metricsRes.data ?? [];
  const [ratingsRes, entriesRes] = await Promise.all([
    reviewIds.length
      ? supabase.from("domain_ratings").select("domain_code, rating").in("review_id", reviewIds)
      : Promise.resolve({ data: [] as { domain_code: DomainCode; rating: number }[] }),
    metrics.length
      ? supabase.from("metric_entries").select("metric_id, value, recorded_on").gte("recorded_on", start).lte("recorded_on", end).order("recorded_on")
      : Promise.resolve({ data: [] as { metric_id: string; value: number; recorded_on: string }[] }),
  ]);

  const sums = new Map<DomainCode, { total: number; count: number }>();
  for (const r of ratingsRes.data ?? []) {
    const s = sums.get(r.domain_code) ?? { total: 0, count: 0 };
    sums.set(r.domain_code, { total: s.total + r.rating, count: s.count + 1 });
  }
  const domainAverages: Partial<Record<DomainCode, number>> = {};
  for (const [code, s] of sums) domainAverages[code] = Math.round((s.total / s.count) * 10) / 10;

  // A habit is expected on each of its weekdays, from the day it was created.
  let habitExpected = 0;
  for (const h of habitsRes.data ?? []) {
    if (!h.active) continue;
    const from = h.created_at.slice(0, 10);
    habitExpected += days.filter((d) => d >= from && h.weekdays.includes(weekdayOf(d))).length;
  }

  const entries = entriesRes.data ?? [];
  const metricChanges = metrics.flatMap((m) => {
    const own = entries.filter((e) => e.metric_id === m.id);
    if (own.length === 0) return [];
    return [{ id: m.id, name: m.name, unit: m.unit, direction: m.direction, first: own[0].value, last: own[own.length - 1].value }];
  });

  const actions = actionsRes.data ?? [];
  return {
    elapsedDays: days.length,
    eveningReviews: reviewIds.length,
    domainAverages,
    actionsPlanned: actions.length,
    actionsDone: actions.filter((a) => a.done_at).length,
    habitChecks: (logsRes.data ?? []).length,
    habitExpected,
    goalsCompleted: goalsRes.data ?? [],
    metricChanges,
  };
}

/** A submitted long review for these bounds, if any. */
export async function getPeriodReview(ctx: AppContext, period: ReviewRow["period"], start: string): Promise<DailyReview | null> {
  const { data } = await ctx.supabase
    .from("reviews")
    .select("*")
    .eq("period", period)
    .eq("period_start", start)
    .eq("status", "submitted")
    .maybeSingle();
  const [review] = await withDetails(ctx, data ? [data] : []);
  return review ?? null;
}

export async function getPastReviews(ctx: AppContext, period: ReviewRow["period"], limit = 6): Promise<DailyReview[]> {
  const { data } = await ctx.supabase
    .from("reviews")
    .select("*")
    .eq("period", period)
    .eq("status", "submitted")
    .order("period_start", { ascending: false })
    .limit(limit);
  return withDetails(ctx, data ?? []);
}

export type TimelineEvent = { date: string; kind: "vision" | "goal" | "review" | "plan"; title: string; detail?: string; domain?: DomainCode };

export type JourneyData = {
  vision: LifeVisionRow | null;
  visionCount: number;
  plan: AnnualPlanRow | null;
  timeline: TimelineEvent[];
};

const REVIEW_TITLES = { week: "Revue de la semaine", month: "Revue du mois", quarter: "Revue du trimestre", year: "Revue de l'année" } as const;

export async function getJourneyData(ctx: AppContext): Promise<JourneyData> {
  const { supabase, today } = ctx;
  const year = Number(today.slice(0, 4));
  const [visionsRes, planRes, plansRes, goalsRes, reviewsRes] = await Promise.all([
    supabase.from("life_visions").select("*").order("version", { ascending: false }),
    supabase.from("annual_plans").select("*").eq("year", year).maybeSingle(),
    supabase.from("annual_plans").select("year, theme, created_at"),
    supabase.from("goals").select("id, title, domain_code, completed_at").eq("status", "completed").order("completed_at", { ascending: false }).limit(50),
    supabase.from("reviews").select("id, period, period_start, period_end, submitted_at").neq("period", "day").eq("status", "submitted").limit(50),
  ]);
  const visions = visionsRes.data ?? [];
  const reviews = reviewsRes.data ?? [];
  const ratingsRes = reviews.length
    ? await supabase.from("domain_ratings").select("review_id, domain_code, rating").in("review_id", reviews.map((r) => r.id))
    : { data: [] as { review_id: string; domain_code: DomainCode; rating: number }[] };

  const timeline: TimelineEvent[] = [
    ...visions.map((v) => ({
      date: v.created_at.slice(0, 10),
      kind: "vision" as const,
      title: v.version === 1 ? "Première vision de vie écrite" : `Vision de vie revue (version ${v.version})`,
    })),
    ...(plansRes.data ?? []).map((p) => ({
      date: p.created_at.slice(0, 10),
      kind: "plan" as const,
      title: `Plan ${p.year} posé`,
      detail: p.theme ?? undefined,
    })),
    ...(goalsRes.data ?? []).flatMap((g) =>
      g.completed_at ? [{ date: g.completed_at.slice(0, 10), kind: "goal" as const, title: `Objectif atteint : ${g.title}`, domain: g.domain_code }] : [],
    ),
    ...reviews.map((r) => {
      const ratings = (ratingsRes.data ?? []).filter((x) => x.review_id === r.id);
      const avg = averageRating(ratings);
      return {
        date: (r.submitted_at ?? r.period_end).slice(0, 10),
        kind: "review" as const,
        title: REVIEW_TITLES[r.period as keyof typeof REVIEW_TITLES] ?? "Revue",
        detail: avg === null ? undefined : `Moyenne ${avg.toLocaleString("fr-FR")} / 10`,
      };
    }),
  ].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  return { vision: visions[0] ?? null, visionCount: visions.length, plan: planRes.data, timeline };
}

export async function getReadSheets({ supabase }: AppContext): Promise<Set<string>> {
  const { data } = await supabase.from("learning_progress").select("item_slug");
  return new Set((data ?? []).map((r) => r.item_slug));
}

export async function getActiveHabitTitles({ supabase }: AppContext): Promise<Set<string>> {
  const { data } = await supabase.from("habits").select("title").eq("active", true);
  return new Set((data ?? []).map((r) => r.title));
}

export async function getSettings({ supabase, userId }: AppContext): Promise<import("@/lib/supabase/database.types").UserSettingsRow | null> {
  const { data } = await supabase.from("user_settings").select("*").eq("user_id", userId).maybeSingle();
  return data;
}
