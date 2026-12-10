import { DOMAINS } from "./navigation";

export type Section = {
  slug: string;
  title: string;
  description: string;
  /** Roadmap increment that delivers the real screen (see docs/architecture.md). */
  increment: "G1" | "G2" | "G3" | "G4" | "H";
};

const domainSections: Section[] = DOMAINS.map((d) => ({
  slug: d.href.slice(1),
  title: d.label,
  description: `Objectifs, habitudes et mesures du domaine ${d.label.toLowerCase()}.`,
  increment: "G2",
}));

export const SECTIONS: readonly Section[] = [
  ...domainSections,
  { slug: "apprentissage", title: "Learning Center", description: "Contenus et parcours pédagogiques par domaine.", increment: "G4" },
  { slug: "coach", title: "AI Coach", description: "Analyses et propositions du coach, toujours soumises à votre validation.", increment: "H" },
];

export function findSection(slug: string): Section | undefined {
  return SECTIONS.find((s) => s.slug === slug);
}
