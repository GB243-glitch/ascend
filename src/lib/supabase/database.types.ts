/**
 * Types of the tables the app reads and writes, kept in line with
 * supabase/migrations. Generated types from Supabase can replace this file
 * (`supabase gen types typescript`); this compact version narrows the
 * checked text columns to their allowed values.
 */

export type DomainCode = "physical" | "intellectual" | "relational" | "spiritual" | "financial";
export type GoalHorizon = "year" | "quarter" | "month";
export type GoalStatus = "active" | "paused" | "completed" | "abandoned";
export type ReviewPeriod = "day" | "week" | "month" | "quarter" | "year";

type Table<Row, Required extends keyof Row> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Omit<Row, Required>>;
  Update: Partial<Row>;
  Relationships: [];
};

export type ProfileRow = {
  user_id: string;
  display_name: string | null;
  birth_date: string | null;
  timezone: string;
  locale: "fr" | "en";
  onboarded_at: string | null;
  created_at: string;
  updated_at: string;
};

export type GoalRow = {
  id: string;
  user_id: string;
  domain_code: DomainCode;
  parent_goal_id: string | null;
  annual_plan_id: string | null;
  horizon: GoalHorizon;
  title: string;
  success_criterion: string | null;
  target_value: number | null;
  target_unit: string | null;
  due_on: string | null;
  status: GoalStatus;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ActionRow = {
  id: string;
  user_id: string;
  goal_id: string | null;
  domain_code: DomainCode;
  title: string;
  planned_on: string;
  priority: number;
  done_at: string | null;
  created_at: string;
  updated_at: string;
};

export type HabitRow = {
  id: string;
  user_id: string;
  domain_code: DomainCode;
  goal_id: string | null;
  title: string;
  weekdays: number[];
  target_value: number | null;
  target_unit: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type HabitLogRow = {
  id: string;
  user_id: string;
  habit_id: string;
  logged_on: string;
  done: boolean;
  value: number | null;
  created_at: string;
};

export type JournalEntryRow = {
  id: string;
  user_id: string;
  entry_on: string;
  mood: number | null;
  gratitude: string | null;
  body: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
};

export type ReviewRow = {
  id: string;
  user_id: string;
  period: ReviewPeriod;
  period_start: string;
  period_end: string;
  status: "draft" | "submitted";
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type DomainRatingRow = {
  id: string;
  user_id: string;
  review_id: string;
  domain_code: DomainCode;
  rating: number;
  comment: string | null;
  created_at: string;
};

export type ReviewAnswerRow = {
  id: string;
  user_id: string;
  review_id: string;
  question_key: string;
  domain_code: DomainCode | null;
  answer: string | null;
  created_at: string;
};

export type MetricDirection = "up" | "down" | "neutral";

export type MetricRow = {
  id: string;
  user_id: string;
  domain_code: DomainCode;
  name: string;
  unit: string | null;
  direction: MetricDirection;
  target_value: number | null;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type MetricEntryRow = {
  id: string;
  user_id: string;
  metric_id: string;
  recorded_on: string;
  value: number;
  note: string | null;
  created_at: string;
};

export type LifeVisionRow = {
  id: string;
  user_id: string;
  statement: string;
  core_values: string[];
  version: number;
  created_at: string;
};

export type AnnualPlanRow = {
  id: string;
  user_id: string;
  year: number;
  theme: string | null;
  /** Intention per domain, e.g. { physical: "Courir un semi-marathon" }. */
  intentions: Partial<Record<DomainCode, string>>;
  created_at: string;
  updated_at: string;
};

export type UserSettingsRow = {
  user_id: string;
  theme: "system" | "dark" | "light";
  companion_enabled: boolean;
  companion_variant: "none" | "female" | "male";
  reduced_motion: boolean;
  morning_ritual_at: string;
  evening_review_at: string;
  /** 0 = Sunday … 6 = Saturday. */
  weekly_review_day: number;
  created_at: string;
  updated_at: string;
};

export type LearningProgressRow = { id: string; user_id: string; item_slug: string; completed_at: string };

export type MilestoneRow = {
  id: string;
  user_id: string;
  goal_id: string;
  title: string;
  due_on: string | null;
  reached_at: string | null;
  position: number;
  created_at: string;
};

export type CoachAnalysisRow = {
  id: string;
  user_id: string;
  analysis_date: string;
  status: "pending" | "ready";
  summary: string | null;
  domains: DomainCode[];
  model: string | null;
  created_at: string;
};

export type CoachRecommendationRow = {
  id: string;
  user_id: string;
  analysis_id: string;
  domain_code: DomainCode;
  title: string;
  rationale: string;
  kind: "habit" | "action";
  item_title: string;
  weekdays: number[] | null;
  due_in_days: number | null;
  status: "proposed" | "accepted" | "dismissed";
  decided_at: string | null;
  created_at: string;
};

export type ConsentRow = {
  id: string;
  user_id: string;
  domain_code: DomainCode;
  scope: "ai_read" | "analytics";
  granted_at: string;
  revoked_at: string | null;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<ProfileRow, "user_id">;
      goals: Table<GoalRow, "user_id" | "domain_code" | "horizon" | "title">;
      actions: Table<ActionRow, "user_id" | "domain_code" | "title" | "planned_on">;
      habits: Table<HabitRow, "user_id" | "domain_code" | "title">;
      habit_logs: Table<HabitLogRow, "user_id" | "habit_id" | "logged_on">;
      journal_entries: Table<JournalEntryRow, "user_id" | "entry_on">;
      reviews: Table<ReviewRow, "user_id" | "period" | "period_start" | "period_end">;
      domain_ratings: Table<DomainRatingRow, "user_id" | "review_id" | "domain_code" | "rating">;
      review_answers: Table<ReviewAnswerRow, "user_id" | "review_id" | "question_key">;
      life_visions: Table<LifeVisionRow, "user_id" | "statement" | "version">;
      annual_plans: Table<AnnualPlanRow, "user_id" | "year">;
      user_settings: Table<UserSettingsRow, "user_id">;
      learning_progress: Table<LearningProgressRow, "user_id" | "item_slug">;
      milestones: Table<MilestoneRow, "user_id" | "goal_id" | "title">;
      consents: Table<ConsentRow, "user_id" | "domain_code" | "scope">;
      metrics: Table<MetricRow, "user_id" | "domain_code" | "name">;
      metric_entries: Table<MetricEntryRow, "user_id" | "metric_id" | "recorded_on" | "value">;
      coach_analyses: Table<CoachAnalysisRow, "user_id" | "analysis_date">;
      coach_recommendations: Table<
        CoachRecommendationRow,
        "user_id" | "analysis_id" | "domain_code" | "title" | "rationale" | "kind" | "item_title"
      >;
    };
    Views: { [_ in never]: never };
    Functions: {
      submit_daily_review: {
        Args: { p_day: string; p_ratings: Partial<Record<DomainCode, number>>; p_answers: Record<string, string> };
        Returns: string;
      };
      delete_my_account: { Args: Record<string, never>; Returns: undefined };
      accept_coach_recommendation: { Args: { p_id: string; p_today: string }; Returns: undefined };
      submit_period_review: {
        Args: {
          p_period: "week" | "month" | "quarter" | "year";
          p_start: string;
          p_end: string;
          p_ratings: Partial<Record<DomainCode, number>>;
          p_answers: Record<string, string>;
        };
        Returns: string;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
