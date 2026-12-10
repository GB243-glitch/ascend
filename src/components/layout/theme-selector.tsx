"use client";

import { useSyncExternalStore } from "react";
import { THEME_STORAGE_KEY, applyThemePreference, parseThemePreference, type ThemePreference } from "@/lib/theme";
import { cn } from "@/lib/cn";

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "Système" },
  { value: "dark", label: "Sombre" },
  { value: "light", label: "Clair" },
];

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readPreference(): ThemePreference {
  try {
    return parseThemePreference(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

export function setThemePreference(preference: ThemePreference) {
  try {
    if (preference === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Storage may be unavailable (private mode); the theme still applies for this visit.
  }
  applyThemePreference(document.documentElement, preference);
  listeners.forEach((l) => l());
}

export function ThemeSelector() {
  const current = useSyncExternalStore(subscribe, readPreference, () => "system" as ThemePreference);
  return (
    <div role="radiogroup" aria-label="Thème" className="flex w-max gap-1 rounded-lg border border-border bg-surface p-1">
      {OPTIONS.map((o) => {
        const checked = current === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={() => setThemePreference(o.value)}
            className={cn(
              "h-9 rounded-md px-3.5 text-sm transition-colors duration-150",
              checked ? "bg-elevated font-semibold text-text shadow-card" : "text-text-muted hover:text-text",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
