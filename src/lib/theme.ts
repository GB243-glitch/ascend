export const THEME_STORAGE_KEY = "ascend-theme";

export type ThemePreference = "system" | "dark" | "light";

const PREFERENCES: readonly ThemePreference[] = ["system", "dark", "light"];

export function parseThemePreference(value: unknown): ThemePreference {
  return PREFERENCES.includes(value as ThemePreference)
    ? (value as ThemePreference)
    : "system";
}

/** Sets or clears data-theme on <html>. "system" lets the CSS media query decide. */
export function applyThemePreference(root: HTMLElement, preference: ThemePreference): void {
  if (preference === "system") {
    root.removeAttribute("data-theme");
  } else {
    root.setAttribute("data-theme", preference);
  }
}

/**
 * Inline script run before first paint, so a stored theme never flashes.
 * Kept dependency-free and tiny on purpose.
 */
export const themeBootScript = `(function(){try{var p=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(p==="dark"||p==="light"){document.documentElement.setAttribute("data-theme",p)}}catch(e){}})();`;
