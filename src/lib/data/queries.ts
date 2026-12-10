import "server-only";
import type { AppContext } from "./context";
import { addDays, weekdayOf } from "@/lib/dates";
import type { ActionRow, DomainRatingRow, GoalRow, HabitRow, JournalEntryRow, ReviewAnswerRow, ReviewRow } from "@/lib/supabase/database.types";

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
