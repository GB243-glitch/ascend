import { describe, expect, it } from "vitest";
import { LEARNING_SHEETS, findSheet } from "@/lib/learning";
import { DOMAINS } from "@/lib/navigation";
import { isDeletionConfirmed, parseReminders } from "@/lib/validation";
import { nowTimeIn, WEEKDAY_NAMES } from "@/lib/dates";

function form(entries: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.append(k, v);
  return f;
}

describe("Learning Center", () => {
  it("a des identifiants uniques et valides pour la base", () => {
    const slugs = LEARNING_SHEETS.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]{1,80}$/);
  });

  it("couvre chaque domaine avec au moins une fiche", () => {
    for (const d of DOMAINS) expect(LEARNING_SHEETS.some((s) => s.domain === d.code)).toBe(true);
  });

  it("propose des habitudes valides", () => {
    for (const s of LEARNING_SHEETS) {
      expect(s.habit.title.length).toBeGreaterThan(0);
      expect(s.habit.title.length).toBeLessThanOrEqual(120);
      expect(s.habit.weekdays.length).toBeGreaterThan(0);
      for (const d of s.habit.weekdays) expect(d >= 0 && d <= 6 && Number.isInteger(d)).toBe(true);
      expect(s.sections.length).toBeGreaterThan(0);
    }
  });

  it("retrouve une fiche par son identifiant", () => {
    expect(findSheet(LEARNING_SHEETS[0].slug)?.title).toBe(LEARNING_SHEETS[0].title);
    expect(findSheet("inconnue")).toBeUndefined();
  });
});

describe("rappels", () => {
  it("accepte une heure et un jour valides", () => {
    expect(parseReminders(form({ evening_review_at: "21:30", weekly_review_day: "0" }))).toEqual({
      ok: true,
      data: { evening_review_at: "21:30", weekly_review_day: 0 },
    });
  });

  it("refuse une heure ou un jour invalides", () => {
    expect(parseReminders(form({ evening_review_at: "25:00", weekly_review_day: "1" })).ok).toBe(false);
    expect(parseReminders(form({ evening_review_at: "21:00", weekly_review_day: "7" })).ok).toBe(false);
    expect(parseReminders(form({ evening_review_at: "21:00", weekly_review_day: "" })).ok).toBe(false);
  });

  it("donne l'heure locale du fuseau", () => {
    const now = new Date("2026-12-10T20:15:00Z");
    expect(nowTimeIn("Africa/Lagos", now)).toBe("21:15");
    expect(nowTimeIn("Pas/UnFuseau", now)).toMatch(/^\d{2}:\d{2}$/);
    expect(WEEKDAY_NAMES).toHaveLength(7);
  });
});

describe("suppression du compte", () => {
  it("exige le mot SUPPRIMER", () => {
    expect(isDeletionConfirmed(form({ confirmation: "SUPPRIMER" }))).toBe(true);
    expect(isDeletionConfirmed(form({ confirmation: " supprimer " }))).toBe(true);
    expect(isDeletionConfirmed(form({ confirmation: "oui" }))).toBe(false);
    expect(isDeletionConfirmed(form({}))).toBe(false);
  });
});
