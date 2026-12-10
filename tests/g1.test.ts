import { describe, expect, it } from "vitest";
import { addDays, formatDayLong, isIsoDate, isValidTimezone, todayIn, weekdayOf } from "@/lib/dates";
import { averageRating, completionRate, domainScores, globalScore } from "@/lib/scores";
import { parseAction, parseGoal, parseHabit, parseJournal, parseProfile, parseReview } from "@/lib/validation";

function form(entries: Record<string, string | string[]>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) for (const item of [v].flat()) f.append(k, item);
  return f;
}

describe("dates", () => {
  it("calcule le jour dans le fuseau de l'utilisateur", () => {
    const lateEvening = new Date("2026-12-10T23:30:00Z");
    expect(todayIn("Africa/Lagos", lateEvening)).toBe("2026-12-11");
    expect(todayIn("America/New_York", lateEvening)).toBe("2026-12-10");
    expect(todayIn("Pas/Un_Fuseau", lateEvening)).toBe("2026-12-11");
  });

  it("valide les dates et les fuseaux", () => {
    expect(isIsoDate("2026-02-28")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("10/12/2026")).toBe(false);
    expect(isValidTimezone("Europe/Paris")).toBe(true);
    expect(isValidTimezone("")).toBe(false);
  });

  it("additionne les jours et donne le jour de la semaine", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(weekdayOf("2026-12-10")).toBe(4);
    expect(formatDayLong("2026-12-10")).toBe("Jeudi 10 décembre");
  });
});

describe("scores", () => {
  it("ramène les notes sur 100 et fait la moyenne", () => {
    const scores = domainScores([
      { domain_code: "physical", rating: 7 },
      { domain_code: "financial", rating: 4 },
    ]);
    expect(scores).toEqual({ physical: 70, financial: 40 });
    expect(globalScore(scores)).toBe(55);
    expect(globalScore({})).toBeNull();
  });

  it("calcule la moyenne d'une revue et le taux du jour", () => {
    expect(averageRating([{ domain_code: "physical", rating: 7 }, { domain_code: "spiritual", rating: 8 }])).toBe(7.5);
    expect(averageRating([])).toBeNull();
    expect(completionRate(2, 3)).toBe(67);
    expect(completionRate(0, 0)).toBeNull();
  });
});

describe("formulaires", () => {
  it("valide le profil", () => {
    expect(parseProfile(form({ display_name: " Awa ", timezone: "Africa/Lagos" }))).toEqual({
      ok: true,
      data: { display_name: "Awa", timezone: "Africa/Lagos" },
    });
    expect(parseProfile(form({ display_name: "", timezone: "Africa/Lagos" })).ok).toBe(false);
    expect(parseProfile(form({ display_name: "Awa", timezone: "Mars/Base" })).ok).toBe(false);
  });

  it("valide un objectif", () => {
    const ok = parseGoal(form({ title: "Courir 10 km", domain_code: "physical", horizon: "quarter", due_on: "" }));
    expect(ok).toEqual({
      ok: true,
      data: { title: "Courir 10 km", domain_code: "physical", horizon: "quarter", success_criterion: null, due_on: null },
    });
    expect(parseGoal(form({ title: "X", domain_code: "cuisine", horizon: "quarter" })).ok).toBe(false);
    expect(parseGoal(form({ title: "X", domain_code: "physical", horizon: "decade" })).ok).toBe(false);
    expect(parseGoal(form({ title: "X", domain_code: "physical", horizon: "month", due_on: "2026-13-01" })).ok).toBe(false);
  });

  it("valide une action, avec aujourd'hui par défaut", () => {
    const parsed = parseAction(form({ title: "Lire", domain_code: "intellectual", goal_id: "" }), "2026-12-10");
    expect(parsed).toEqual({
      ok: true,
      data: { title: "Lire", domain_code: "intellectual", goal_id: null, planned_on: "2026-12-10", priority: 2 },
    });
    expect(parseAction(form({ title: "Lire", domain_code: "intellectual", goal_id: "pas-un-id" }), "2026-12-10").ok).toBe(false);
    expect(parseAction(form({ title: "Lire", domain_code: "intellectual", priority: "7" }), "2026-12-10").ok).toBe(false);
  });

  it("valide une habitude et ses jours", () => {
    expect(parseHabit(form({ title: "Marcher", domain_code: "physical", weekdays: ["1", "3", "3", "9"] }))).toEqual({
      ok: true,
      data: { title: "Marcher", domain_code: "physical", weekdays: [1, 3] },
    });
    expect(parseHabit(form({ title: "Marcher", domain_code: "physical" })).ok).toBe(false);
  });

  it("valide le journal", () => {
    expect(parseJournal(form({ mood: "4", gratitude: "", body: "" }))).toEqual({ ok: true, data: { mood: 4, gratitude: null, body: null } });
    expect(parseJournal(form({ mood: "", gratitude: "", body: "" })).ok).toBe(false);
    expect(parseJournal(form({ mood: "8" })).ok).toBe(false);
  });

  it("valide la revue du soir", () => {
    const parsed = parseReview(form({ rating_physical: "7", rating_financial: "", wins: "Sport fait", improve: " " }));
    expect(parsed).toEqual({ ok: true, data: { ratings: { physical: 7 }, answers: { wins: "Sport fait" } } });
    expect(parseReview(form({ wins: "Rien noté" })).ok).toBe(false);
    expect(parseReview(form({ rating_physical: "11" })).ok).toBe(false);
  });
});
