import { describe, expect, it } from "vitest";
import { periodBounds, periodLabel, previousBounds } from "@/lib/periods";
import { parseAnnualPlan, parseReview, parseVision } from "@/lib/validation";
import { PERIOD_QUESTIONS } from "@/lib/periods";

function form(entries: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.append(k, v);
  return f;
}

describe("périodes", () => {
  it("calcule la semaine du lundi au dimanche", () => {
    expect(periodBounds("week", "2026-12-10")).toEqual({ start: "2026-12-07", end: "2026-12-13" });
    expect(periodBounds("week", "2026-12-13")).toEqual({ start: "2026-12-07", end: "2026-12-13" });
    expect(periodBounds("week", "2026-12-07")).toEqual({ start: "2026-12-07", end: "2026-12-13" });
  });

  it("calcule mois, trimestre et année", () => {
    expect(periodBounds("month", "2028-02-15")).toEqual({ start: "2028-02-01", end: "2028-02-29" });
    expect(periodBounds("quarter", "2026-12-10")).toEqual({ start: "2026-10-01", end: "2026-12-31" });
    expect(periodBounds("quarter", "2026-02-01")).toEqual({ start: "2026-01-01", end: "2026-03-31" });
    expect(periodBounds("year", "2026-12-10")).toEqual({ start: "2026-01-01", end: "2026-12-31" });
  });

  it("trouve la période précédente, y compris à cheval sur deux années", () => {
    expect(previousBounds("week", "2027-01-04")).toEqual({ start: "2026-12-28", end: "2027-01-03" });
    expect(previousBounds("month", "2027-01-01")).toEqual({ start: "2026-12-01", end: "2026-12-31" });
    expect(previousBounds("quarter", "2027-01-01")).toEqual({ start: "2026-10-01", end: "2026-12-31" });
  });

  it("nomme les périodes en français", () => {
    expect(periodLabel("week", { start: "2026-12-07", end: "2026-12-13" })).toBe("Semaine du 7 au 13 décembre");
    expect(periodLabel("week", { start: "2026-11-30", end: "2026-12-06" })).toBe("Semaine du 30 novembre au 6 décembre");
    expect(periodLabel("month", { start: "2026-12-01", end: "2026-12-31" })).toBe("Décembre 2026");
    expect(periodLabel("quarter", { start: "2026-01-01", end: "2026-03-31" })).toBe("1er trimestre 2026");
    expect(periodLabel("quarter", { start: "2026-10-01", end: "2026-12-31" })).toBe("4e trimestre 2026");
  });
});

describe("revues longues, vision et plan", () => {
  it("lit les questions propres à la période", () => {
    const parsed = parseReview(form({ rating_physical: "6", next: "Courir", wins: "" }), PERIOD_QUESTIONS.week);
    expect(parsed).toEqual({ ok: true, data: { ratings: { physical: 6 }, answers: { next: "Courir" } } });
  });

  it("valide la vision et dédoublonne les valeurs", () => {
    expect(parseVision(form({ statement: "Vivre en bonne santé", core_values: "Famille, santé; famille\nSanté" }))).toEqual({
      ok: true,
      data: { statement: "Vivre en bonne santé", core_values: ["Famille", "santé"] },
    });
    expect(parseVision(form({ statement: "", core_values: "" })).ok).toBe(false);
  });

  it("valide le plan de l'année", () => {
    expect(parseAnnualPlan(form({ theme: "Régularité", intention_physical: "Semi-marathon", intention_financial: "" }))).toEqual({
      ok: true,
      data: { theme: "Régularité", intentions: { physical: "Semi-marathon" } },
    });
    expect(parseAnnualPlan(form({ theme: "" })).ok).toBe(false);
  });
});
