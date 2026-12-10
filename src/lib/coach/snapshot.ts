import type { DomainCode } from "@/lib/supabase/database.types";
import { addDays, weekdayOf } from "@/lib/dates";

/** Raw rows the coach may read, already limited to consented domains. */
export type SnapshotInput = {
  today: string;
  domains: readonly DomainCode[];
  goals: { domain_code: DomainCode; title: string; horizon: string; due_on: string | null; success_criterion: string | null }[];
  habits: { id: string; domain_code: DomainCode; title: string; weekdays: number[]; created_at: string }[];
  habitLogs: { habit_id: string; logged_on: string; done: boolean }[];
  actions: { domain_code: DomainCode; planned_on: string; done_at: string | null }[];
  metrics: { id: string; domain_code: DomainCode; name: string; unit: string | null; direction: string; target_value: number | null }[];
  metricEntries: { metric_id: string; recorded_on: string; value: number }[];
  ratings: { domain_code: DomainCode; rating: number; period_start: string }[];
  dailyReviewDays: string[];
};

const round = (n: number) => Math.round(n * 10) / 10;
const avg = (values: number[]) => (values.length ? round(values.reduce((a, b) => a + b, 0) / values.length) : null);

/**
 * A compact, factual summary of the last weeks, per consented domain.
 * No names, no e-mail, no journal text: only what the coach needs to propose next steps.
 */
export function buildSnapshot(input: SnapshotInput) {
  const { today } = input;
  const from14 = addDays(today, -13);
  const from30 = addDays(today, -29);
  const mid30 = addDays(today, -14);

  const domains = input.domains.map((domain) => {
    const habits = input.habits
      .filter((h) => h.domain_code === domain)
      .map((h) => {
        const start = h.created_at.slice(0, 10) > from14 ? h.created_at.slice(0, 10) : from14;
        let planned = 0;
        for (let d = start; d <= today; d = addDays(d, 1)) if (h.weekdays.includes(weekdayOf(d))) planned++;
        const done = input.habitLogs.filter((l) => l.habit_id === h.id && l.done && l.logged_on >= from14).length;
        return { titre: h.title, jours: h.weekdays, faites_14_jours: done, prevues_14_jours: planned };
      });

    const actions = input.actions.filter((a) => a.domain_code === domain);
    const recent = actions.filter((a) => a.planned_on >= from14 && a.planned_on <= today);
    const overdue = actions.filter((a) => a.planned_on < today && !a.done_at).length;

    const metrics = input.metrics
      .filter((m) => m.domain_code === domain)
      .map((m) => ({
        nom: m.name,
        unite: m.unit,
        sens_souhaite: m.direction === "down" ? "baisser" : m.direction === "up" ? "monter" : "stable",
        cible: m.target_value,
        dernieres_valeurs: input.metricEntries
          .filter((e) => e.metric_id === m.id)
          .sort((a, b) => a.recorded_on.localeCompare(b.recorded_on))
          .slice(-6)
          .map((e) => ({ date: e.recorded_on, valeur: e.value })),
      }));

    const ratings = input.ratings.filter((r) => r.domain_code === domain && r.period_start >= from30);
    return {
      domaine: domain,
      objectifs_actifs: input.goals
        .filter((g) => g.domain_code === domain)
        .map((g) => ({ titre: g.title, horizon: g.horizon, echeance: g.due_on, critere: g.success_criterion })),
      habitudes: habits,
      actions_14_jours: { prevues: recent.length, faites: recent.filter((a) => a.done_at).length, en_retard: overdue },
      mesures: metrics,
      notes_revues_30_jours: {
        moyenne_sur_10: avg(ratings.map((r) => r.rating)),
        moyenne_15_premiers_jours: avg(ratings.filter((r) => r.period_start < mid30).map((r) => r.rating)),
        moyenne_15_derniers_jours: avg(ratings.filter((r) => r.period_start >= mid30).map((r) => r.rating)),
        nombre: ratings.length,
      },
    };
  });

  return {
    date_du_jour: today,
    revues_du_soir_14_derniers_jours: input.dailyReviewDays.filter((d) => d >= from14).length,
    domaines: domains,
  };
}

export type CoachSnapshot = ReturnType<typeof buildSnapshot>;
