import type { DomainCode, GoalHorizon, MetricDirection } from "@/lib/supabase/database.types";
import { isIsoDate, isValidTimezone } from "@/lib/dates";

/** Form parsing shared by the server actions. Every message is shown to the user as is. */

export type Parsed<T> = { ok: true; data: T } | { ok: false; error: string };

export const DOMAIN_CODES: readonly DomainCode[] = ["physical", "intellectual", "relational", "spiritual", "financial"];
export const HORIZONS: readonly GoalHorizon[] = ["year", "quarter", "month"];

export const REVIEW_QUESTIONS = [
  { key: "wins", label: "Qu'est-ce qui s'est bien passé aujourd'hui ?" },
  { key: "improve", label: "Qu'est-ce que je ferais autrement ?" },
  { key: "tomorrow", label: "Quelle est ma priorité pour demain ?" },
] as const;

function text(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function optionalText(form: FormData, name: string): string | null {
  return text(form, name) || null;
}

function isDomain(value: string): value is DomainCode {
  return (DOMAIN_CODES as readonly string[]).includes(value);
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function parseId(form: FormData, name = "id"): string | null {
  const value = text(form, name);
  return isUuid(value) ? value : null;
}

export type ProfileInput = { display_name: string; timezone: string };

export function parseProfile(form: FormData): Parsed<ProfileInput> {
  const display_name = text(form, "display_name");
  const timezone = text(form, "timezone");
  if (!display_name) return { ok: false, error: "Indiquez votre prénom." };
  if (display_name.length > 80) return { ok: false, error: "Le prénom est trop long (80 caractères au plus)." };
  if (!isValidTimezone(timezone)) return { ok: false, error: "Choisissez un fuseau horaire valide." };
  return { ok: true, data: { display_name, timezone } };
}

export type GoalInput = {
  title: string;
  domain_code: DomainCode;
  horizon: GoalHorizon;
  success_criterion: string | null;
  due_on: string | null;
};

export function parseGoal(form: FormData): Parsed<GoalInput> {
  const title = text(form, "title");
  const domain = text(form, "domain_code");
  const horizon = text(form, "horizon");
  const due = text(form, "due_on");
  const success_criterion = optionalText(form, "success_criterion");
  if (!title) return { ok: false, error: "Donnez un titre à l'objectif." };
  if (title.length > 160) return { ok: false, error: "Le titre est trop long (160 caractères au plus)." };
  if (!isDomain(domain)) return { ok: false, error: "Choisissez un domaine." };
  if (!(HORIZONS as readonly string[]).includes(horizon)) return { ok: false, error: "Choisissez un horizon." };
  if (due && !isIsoDate(due)) return { ok: false, error: "La date d'échéance n'est pas valide." };
  if (success_criterion && success_criterion.length > 500) return { ok: false, error: "Le critère de réussite est trop long." };
  return {
    ok: true,
    data: { title, domain_code: domain, horizon: horizon as GoalHorizon, success_criterion, due_on: due || null },
  };
}

export type ActionInput = {
  title: string;
  domain_code: DomainCode;
  goal_id: string | null;
  planned_on: string;
  priority: number;
};

export function parseAction(form: FormData, today: string): Parsed<ActionInput> {
  const title = text(form, "title");
  const domain = text(form, "domain_code");
  const goal = text(form, "goal_id");
  const planned_on = text(form, "planned_on") || today;
  const priority = Number(text(form, "priority") || "2");
  if (!title) return { ok: false, error: "Décrivez l'action." };
  if (title.length > 160) return { ok: false, error: "L'action est trop longue (160 caractères au plus)." };
  if (!isDomain(domain)) return { ok: false, error: "Choisissez un domaine." };
  if (goal && !isUuid(goal)) return { ok: false, error: "Objectif inconnu." };
  if (!isIsoDate(planned_on)) return { ok: false, error: "La date n'est pas valide." };
  if (![1, 2, 3].includes(priority)) return { ok: false, error: "Choisissez une priorité." };
  return { ok: true, data: { title, domain_code: domain, goal_id: goal || null, planned_on, priority } };
}

export type HabitInput = { title: string; domain_code: DomainCode; weekdays: number[] };

export function parseHabit(form: FormData): Parsed<HabitInput> {
  const title = text(form, "title");
  const domain = text(form, "domain_code");
  const weekdays = [...new Set(form.getAll("weekdays").map((v) => Number(v)))]
    .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
    .sort((a, b) => a - b);
  if (!title) return { ok: false, error: "Nommez l'habitude." };
  if (title.length > 120) return { ok: false, error: "Le nom est trop long (120 caractères au plus)." };
  if (!isDomain(domain)) return { ok: false, error: "Choisissez un domaine." };
  if (weekdays.length === 0) return { ok: false, error: "Choisissez au moins un jour." };
  return { ok: true, data: { title, domain_code: domain, weekdays } };
}

export type JournalInput = { mood: number | null; gratitude: string | null; body: string | null };

export function parseJournal(form: FormData): Parsed<JournalInput> {
  const moodText = text(form, "mood");
  const mood = moodText ? Number(moodText) : null;
  const gratitude = optionalText(form, "gratitude");
  const body = optionalText(form, "body");
  if (mood !== null && !(Number.isInteger(mood) && mood >= 1 && mood <= 5)) return { ok: false, error: "Choisissez une humeur." };
  if (mood === null && !gratitude && !body) return { ok: false, error: "Écrivez quelques mots ou choisissez une humeur." };
  if (gratitude && gratitude.length > 1000) return { ok: false, error: "La gratitude est trop longue (1 000 caractères au plus)." };
  if (body && body.length > 20000) return { ok: false, error: "Le texte est trop long." };
  return { ok: true, data: { mood, gratitude, body } };
}

export type ReviewInput = { ratings: Partial<Record<DomainCode, number>>; answers: Record<string, string> };

export function parseReview(form: FormData, questions: readonly { key: string }[] = REVIEW_QUESTIONS): Parsed<ReviewInput> {
  const ratings: Partial<Record<DomainCode, number>> = {};
  for (const code of DOMAIN_CODES) {
    const raw = text(form, `rating_${code}`);
    if (!raw) continue;
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 1 || value > 10) return { ok: false, error: "Chaque note va de 1 à 10." };
    ratings[code] = value;
  }
  if (Object.keys(ratings).length === 0) return { ok: false, error: "Notez au moins un domaine." };
  const answers: Record<string, string> = {};
  for (const q of questions) {
    const value = text(form, q.key);
    if (value.length > 5000) return { ok: false, error: "Une réponse est trop longue." };
    if (value) answers[q.key] = value;
  }
  return { ok: true, data: { ratings, answers } };
}

const DIRECTIONS: readonly MetricDirection[] = ["up", "down", "neutral"];

/** Accepts "72,4" as well as "72.4", as French keyboards type a comma. */
export function parseDecimal(raw: string): number | null {
  const cleaned = raw.replace(/\s/g, "").replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) && Math.abs(value) < 1e12 ? value : null;
}

export type MetricInput = {
  domain_code: DomainCode;
  name: string;
  unit: string | null;
  direction: MetricDirection;
  target_value: number | null;
};

export function parseMetric(form: FormData): Parsed<MetricInput> {
  const domain = text(form, "domain_code");
  const name = text(form, "name");
  const unit = optionalText(form, "unit");
  const direction = text(form, "direction") || "up";
  const targetRaw = text(form, "target_value");
  const target_value = targetRaw ? parseDecimal(targetRaw) : null;
  if (!isDomain(domain)) return { ok: false, error: "Domaine inconnu." };
  if (!name) return { ok: false, error: "Nommez la mesure." };
  if (name.length > 80) return { ok: false, error: "Le nom est trop long (80 caractères au plus)." };
  if (unit && unit.length > 24) return { ok: false, error: "L'unité est trop longue (24 caractères au plus)." };
  if (!(DIRECTIONS as readonly string[]).includes(direction)) return { ok: false, error: "Choisissez un sens." };
  if (targetRaw && target_value === null) return { ok: false, error: "La cible doit être un nombre." };
  return { ok: true, data: { domain_code: domain, name, unit, direction: direction as MetricDirection, target_value } };
}

export type MetricEntryInput = { metric_id: string; value: number; recorded_on: string };

export function parseMetricEntry(form: FormData, today: string): Parsed<MetricEntryInput> {
  const metric_id = parseId(form, "metric_id");
  const value = parseDecimal(text(form, "value"));
  const recorded_on = text(form, "recorded_on") || today;
  if (!metric_id) return { ok: false, error: "Mesure inconnue." };
  if (value === null) return { ok: false, error: "Saisissez un nombre, par exemple 72,5." };
  if (!isIsoDate(recorded_on) || recorded_on > today) return { ok: false, error: "Choisissez aujourd'hui ou un jour passé." };
  return { ok: true, data: { metric_id, value, recorded_on } };
}

export type VisionInput = { statement: string; core_values: string[] };

export function parseVision(form: FormData): Parsed<VisionInput> {
  const statement = text(form, "statement");
  const seen = new Set<string>();
  const core_values = text(form, "core_values")
    .split(/[,;\n]/)
    .map((v) => v.trim())
    .filter((v) => v && !seen.has(v.toLowerCase()) && seen.add(v.toLowerCase()));
  if (!statement) return { ok: false, error: "Décrivez votre vision en quelques phrases." };
  if (statement.length > 4000) return { ok: false, error: "La vision est trop longue (4 000 caractères au plus)." };
  if (core_values.length > 10) return { ok: false, error: "Gardez au plus 10 valeurs." };
  if (core_values.some((v) => v.length > 40)) return { ok: false, error: "Chaque valeur tient en 40 caractères au plus." };
  return { ok: true, data: { statement, core_values } };
}

export type AnnualPlanInput = { theme: string | null; intentions: Partial<Record<DomainCode, string>> };

export function parseAnnualPlan(form: FormData): Parsed<AnnualPlanInput> {
  const theme = optionalText(form, "theme");
  if (theme && theme.length > 120) return { ok: false, error: "Le thème est trop long (120 caractères au plus)." };
  const intentions: Partial<Record<DomainCode, string>> = {};
  for (const code of DOMAIN_CODES) {
    const value = text(form, `intention_${code}`);
    if (value.length > 300) return { ok: false, error: "Une intention est trop longue (300 caractères au plus)." };
    if (value) intentions[code] = value;
  }
  if (!theme && Object.keys(intentions).length === 0) return { ok: false, error: "Donnez un thème ou au moins une intention." };
  return { ok: true, data: { theme, intentions } };
}

export type RemindersInput = { evening_review_at: string; weekly_review_day: number };

export function parseReminders(form: FormData): Parsed<RemindersInput> {
  const time = text(form, "evening_review_at");
  const dayText = text(form, "weekly_review_day");
  const day = /^[0-6]$/.test(dayText) ? Number(dayText) : NaN;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return { ok: false, error: "Choisissez une heure valide." };
  if (!Number.isInteger(day) || day < 0 || day > 6) return { ok: false, error: "Choisissez un jour." };
  return { ok: true, data: { evening_review_at: time, weekly_review_day: day } };
}

/** Typed confirmation for irreversible actions. */
export function isDeletionConfirmed(form: FormData): boolean {
  return text(form, "confirmation").toUpperCase() === "SUPPRIMER";
}
