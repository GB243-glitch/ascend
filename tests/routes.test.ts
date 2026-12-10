import { describe, expect, it } from "vitest";
import { isPublicPath, safeNextPath } from "@/lib/routes";
import { isActivePath, DOMAINS, REVIEWS } from "@/lib/navigation";
import { SECTIONS } from "@/lib/sections";

describe("routes publiques", () => {
  it("laisse passer la connexion et le retour d'e-mail", () => {
    expect(isPublicPath("/connexion")).toBe(true);
    expect(isPublicPath("/auth/callback")).toBe(true);
  });

  it("protège le reste de l'application", () => {
    expect(isPublicPath("/dashboard")).toBe(false);
    expect(isPublicPath("/connexion-piege")).toBe(false);
    expect(isPublicPath("/")).toBe(false);
  });
});

describe("redirection après connexion", () => {
  it("n'accepte que des chemins internes", () => {
    expect(safeNextPath("/objectifs")).toBe("/objectifs");
    expect(safeNextPath("https://exemple.com")).toBe("/dashboard");
    expect(safeNextPath("//exemple.com")).toBe("/dashboard");
    expect(safeNextPath("/\\exemple.com")).toBe("/dashboard");
    expect(safeNextPath(null)).toBe("/dashboard");
  });
});

describe("navigation", () => {
  it("marque l'entrée active et ses sous-pages", () => {
    expect(isActivePath("/revues/quotidienne", "/revues/quotidienne")).toBe(true);
    expect(isActivePath("/physique/objectif", "/physique")).toBe(true);
    expect(isActivePath("/physiques", "/physique")).toBe(false);
  });

  it("couvre les 5 domaines et les 5 revues du cahier", () => {
    expect(DOMAINS.map((d) => d.code)).toEqual(["physical", "intellectual", "relational", "spiritual", "financial"]);
    expect(REVIEWS).toHaveLength(5);
  });

  it("a une page pour chaque domaine et des slugs uniques", () => {
    const slugs = SECTIONS.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const d of DOMAINS) expect(slugs).toContain(d.href.slice(1));
  });
});
