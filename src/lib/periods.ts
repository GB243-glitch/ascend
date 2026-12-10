import { addDays, weekdayOf } from "@/lib/dates";
import type { ReviewPeriod as NavPeriod } from "@/lib/navigation";

/** Long reviews: a week, a month, a quarter or a year. Dates are "YYYY-MM-DD". */
export type LongPeriod = "week" | "month" | "quarter" | "year";

export type Bounds = { start: string; end: string };

export const PERIOD_BY_SLUG: Partial<Record<NavPeriod, LongPeriod>> = {
  hebdomadaire: "week",
  mensuelle: "month",
  trimestrielle: "quarter",
  annuelle: "year",
};

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

function parts(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m, d };
}

function iso(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function lastDayOfMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** The period that contains `day`. Weeks run Monday to Sunday. */
export function periodBounds(period: LongPeriod, day: string): Bounds {
  const { y, m } = parts(day);
  switch (period) {
    case "week": {
      const start = addDays(day, -((weekdayOf(day) + 6) % 7));
      return { start, end: addDays(start, 6) };
    }
    case "month":
      return { start: iso(y, m, 1), end: iso(y, m, lastDayOfMonth(y, m)) };
    case "quarter": {
      const first = Math.floor((m - 1) / 3) * 3 + 1;
      return { start: iso(y, first, 1), end: iso(y, first + 2, lastDayOfMonth(y, first + 2)) };
    }
    case "year":
      return { start: iso(y, 1, 1), end: iso(y, 12, 31) };
  }
}

/** The period just before the one starting on `start`. */
export function previousBounds(period: LongPeriod, start: string): Bounds {
  return periodBounds(period, addDays(start, -1));
}

export function periodLabel(period: LongPeriod, { start, end }: Bounds): string {
  const s = parts(start);
  const e = parts(end);
  switch (period) {
    case "week":
      return s.m === e.m
        ? `Semaine du ${s.d} au ${e.d} ${MONTHS[e.m - 1]}`
        : `Semaine du ${s.d} ${MONTHS[s.m - 1]} au ${e.d} ${MONTHS[e.m - 1]}`;
    case "month":
      return `${MONTHS[s.m - 1].charAt(0).toUpperCase()}${MONTHS[s.m - 1].slice(1)} ${s.y}`;
    case "quarter":
      return `${Math.floor((s.m - 1) / 3) + 1}${s.m === 1 ? "er" : "e"} trimestre ${s.y}`;
    case "year":
      return `Année ${s.y}`;
  }
}

export const PERIOD_NOUNS: Record<LongPeriod, { current: string; previous: string }> = {
  week: { current: "Cette semaine", previous: "La semaine dernière" },
  month: { current: "Ce mois-ci", previous: "Le mois dernier" },
  quarter: { current: "Ce trimestre", previous: "Le trimestre dernier" },
  year: { current: "Cette année", previous: "L'année dernière" },
};

export type Question = { key: string; label: string };

export const PERIOD_QUESTIONS: Record<LongPeriod, readonly Question[]> = {
  week: [
    { key: "wins", label: "Quelles ont été mes victoires de la semaine ?" },
    { key: "lessons", label: "Qu'est-ce que j'en retiens ?" },
    { key: "next", label: "Quelles sont mes trois priorités pour la semaine prochaine ?" },
  ],
  month: [
    { key: "wins", label: "De quoi suis-je fier ce mois-ci ?" },
    { key: "lessons", label: "Qu'est-ce qui n'a pas marché, et pourquoi ?" },
    { key: "next", label: "Sur quoi je me concentre le mois prochain ?" },
  ],
  quarter: [
    { key: "wins", label: "Quels objectifs ai-je fait avancer ce trimestre ?" },
    { key: "lessons", label: "Qu'est-ce que je change dans ma façon de faire ?" },
    { key: "next", label: "Quels sont mes objectifs du prochain trimestre ?" },
  ],
  year: [
    { key: "wins", label: "Quels sont les moments marquants de mon année ?" },
    { key: "lessons", label: "Qu'ai-je appris sur moi-même ?" },
    { key: "next", label: "Quel thème je donne à l'année prochaine ?" },
  ],
};
