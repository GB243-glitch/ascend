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
  { slug: "parcours", title: "My Journey", description: "Votre vision de vie, votre plan annuel et la frise de vos étapes marquantes.", increment: "G3" },
  { slug: "objectifs", title: "Objectifs", description: "Vos objectifs annuels, trimestriels et mensuels, avec leurs jalons.", increment: "G1" },
  { slug: "saisie", title: "Saisie rapide", description: "Cocher une habitude, noter une action ou une mesure en quelques secondes.", increment: "G1" },
  ...domainSections,
  { slug: "apprentissage", title: "Learning Center", description: "Contenus et parcours pédagogiques par domaine.", increment: "G4" },
  { slug: "coach", title: "AI Coach", description: "Analyses et propositions du coach, toujours soumises à votre validation.", increment: "H" },
];

export function findSection(slug: string): Section | undefined {
  return SECTIONS.find((s) => s.slug === slug);
}
