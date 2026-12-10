export const MOODS = [
  { value: 1, label: "Difficile" },
  { value: 2, label: "Moyen" },
  { value: 3, label: "Correct" },
  { value: 4, label: "Bien" },
  { value: 5, label: "Excellent" },
] as const;

export function moodLabel(value: number | null): string | null {
  return MOODS.find((m) => m.value === value)?.label ?? null;
}
