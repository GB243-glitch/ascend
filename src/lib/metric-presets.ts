import type { DomainCode, MetricDirection } from "@/lib/supabase/database.types";

export type MetricPreset = { name: string; unit: string; direction: MetricDirection };

/** Suggestions shown on each domain page; the user can also name their own. */
export const METRIC_PRESETS: Record<DomainCode, readonly MetricPreset[]> = {
  physical: [
    { name: "Poids", unit: "kg", direction: "down" },
    { name: "Sommeil", unit: "h", direction: "up" },
    { name: "Pas", unit: "pas", direction: "up" },
    { name: "Sport", unit: "min", direction: "up" },
  ],
  intellectual: [
    { name: "Pages lues", unit: "pages", direction: "up" },
    { name: "Temps d'apprentissage", unit: "min", direction: "up" },
  ],
  relational: [
    { name: "Moments de qualité", unit: "moments", direction: "up" },
    { name: "Appels à des proches", unit: "appels", direction: "up" },
  ],
  spiritual: [
    { name: "Méditation ou prière", unit: "min", direction: "up" },
    { name: "Lecture inspirante", unit: "min", direction: "up" },
  ],
  financial: [
    { name: "Épargne", unit: "", direction: "up" },
    { name: "Dépenses", unit: "", direction: "down" },
  ],
};
