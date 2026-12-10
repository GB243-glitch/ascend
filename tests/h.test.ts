import { describe, expect, it } from "vitest";
import { CoachReplySchema, cleanReply, type CoachReply } from "@/lib/coach/recommendations";
import { buildSnapshot, type SnapshotInput } from "@/lib/coach/snapshot";

const base = { title: "Titre", rationale: "Parce que.", item_title: "Faire ceci" };

describe("propositions du coach", () => {
  it("garde au plus trois propositions, dans les domaines autorisés", () => {
    const reply: CoachReply = {
      summary: "  Une   bonne semaine.  ",
      recommendations: [
        { ...base, domain: "physical", kind: "habit", weekdays: [5, 1, 1, 9], due_in_days: 0 },
        { ...base, domain: "financial", kind: "action", weekdays: [], due_in_days: 3 },
        { ...base, domain: "relational", kind: "action", weekdays: [], due_in_days: 99 },
        { ...base, domain: "spiritual", kind: "action", weekdays: [], due_in_days: 1 },
        { ...base, domain: "physical", kind: "action", weekdays: [], due_in_days: -2 },
      ],
    };
    const clean = cleanReply(reply, ["physical", "relational", "spiritual"]);
    expect(clean.summary).toBe("Une bonne semaine.");
    expect(clean.recommendations).toHaveLength(3);
    expect(clean.recommendations.map((r) => r.domain_code)).toEqual(["physical", "relational", "spiritual"]);
    expect(clean.recommendations[0]).toMatchObject({ kind: "habit", weekdays: [1, 5], due_in_days: null });
    expect(clean.recommendations[1]).toMatchObject({ kind: "action", weekdays: null, due_in_days: 30 });
  });

  it("donne tous les jours à une habitude sans jour valide et coupe les textes trop longs", () => {
    const clean = cleanReply(
      { summary: "ok", recommendations: [{ ...base, title: "x".repeat(300), domain: "physical", kind: "habit", weekdays: [], due_in_days: 0 }] },
      ["physical"],
    );
    expect(clean.recommendations[0].weekdays).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(clean.recommendations[0].title.length).toBeLessThanOrEqual(120);
  });

  it("rejette une réponse hors schéma", () => {
    expect(CoachReplySchema.safeParse({ summary: "ok", recommendations: [{ domain: "autre" }] }).success).toBe(false);
  });
});

describe("résumé envoyé au coach", () => {
  const input: SnapshotInput = {
    today: "2026-12-10",
    domains: ["physical"],
    goals: [{ domain_code: "physical", title: "Courir 5 km", horizon: "month", due_on: null, success_criterion: null }],
    habits: [{ id: "h1", domain_code: "physical", title: "Marcher", weekdays: [0, 1, 2, 3, 4, 5, 6], created_at: "2026-12-08T10:00:00Z" }],
    habitLogs: [
      { habit_id: "h1", logged_on: "2026-12-08", done: true },
      { habit_id: "h1", logged_on: "2026-12-09", done: true },
    ],
    actions: [
      { domain_code: "physical", planned_on: "2026-12-09", done_at: null },
      { domain_code: "physical", planned_on: "2026-12-10", done_at: "2026-12-10T08:00:00Z" },
    ],
    metrics: [],
    metricEntries: [],
    ratings: [
      { domain_code: "physical", rating: 4, period_start: "2026-11-20" },
      { domain_code: "physical", rating: 8, period_start: "2026-12-09" },
    ],
    dailyReviewDays: ["2026-11-20", "2026-12-09"],
  };

  it("calcule la régularité, les actions et l'évolution des notes", () => {
    const s = buildSnapshot(input);
    const physical = s.domaines[0];
    expect(physical.habitudes[0]).toMatchObject({ faites_14_jours: 2, prevues_14_jours: 3 });
    expect(physical.actions_14_jours).toEqual({ prevues: 2, faites: 1, en_retard: 1 });
    expect(physical.notes_revues_30_jours).toMatchObject({ moyenne_sur_10: 6, moyenne_15_premiers_jours: 4, moyenne_15_derniers_jours: 8 });
    expect(s.revues_du_soir_14_derniers_jours).toBe(1);
  });

  it("ne contient ni nom, ni e-mail, ni journal", () => {
    const text = JSON.stringify(buildSnapshot(input));
    expect(text).not.toMatch(/@|journal|email|prenom/i);
  });
});
