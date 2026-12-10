import { describe, expect, it } from "vitest";
import { applyThemePreference, parseThemePreference, themeBootScript, THEME_STORAGE_KEY } from "@/lib/theme";

describe("thème", () => {
  it("accepte uniquement les préférences connues", () => {
    expect(parseThemePreference("dark")).toBe("dark");
    expect(parseThemePreference("light")).toBe("light");
    expect(parseThemePreference("bleu")).toBe("system");
    expect(parseThemePreference(null)).toBe("system");
  });

  it("pose ou retire data-theme sur la racine", () => {
    const root = document.createElement("html");
    applyThemePreference(root, "light");
    expect(root.getAttribute("data-theme")).toBe("light");
    applyThemePreference(root, "system");
    expect(root.hasAttribute("data-theme")).toBe(false);
  });

  it("le script de démarrage applique le thème enregistré avant l'affichage", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    document.documentElement.removeAttribute("data-theme");
    new Function(themeBootScript)();
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    localStorage.setItem(THEME_STORAGE_KEY, "<script>");
    document.documentElement.removeAttribute("data-theme");
    new Function(themeBootScript)();
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
  });
});
