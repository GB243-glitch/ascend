export type DomainCode = "physical" | "intellectual" | "relational" | "spiritual" | "financial";

export type Domain = {
  code: DomainCode;
  label: string;
  navLabel: string;
  href: string;
  /** Tailwind classes using the domain tokens from globals.css. */
  dotClass: string;
  textClass: string;
  strokeClass: string;
  fillClass: string;
};

export const DOMAINS: readonly Domain[] = [
  { code: "physical", label: "Physique", navLabel: "Physical", href: "/physique", dotClass: "bg-physical", textClass: "text-physical-fg", strokeClass: "stroke-physical", fillClass: "fill-physical" },
  { code: "intellectual", label: "Intellectuel", navLabel: "Intellectual", href: "/intellectuel", dotClass: "bg-intellectual", textClass: "text-intellectual-fg", strokeClass: "stroke-intellectual", fillClass: "fill-intellectual" },
  { code: "relational", label: "Relationnel", navLabel: "Relationships", href: "/relations", dotClass: "bg-relational", textClass: "text-relational-fg", strokeClass: "stroke-relational", fillClass: "fill-relational" },
  { code: "spiritual", label: "Spirituel", navLabel: "Spiritual", href: "/spirituel", dotClass: "bg-spiritual", textClass: "text-spiritual-fg", strokeClass: "stroke-spiritual", fillClass: "fill-spiritual" },
  { code: "financial", label: "Financier", navLabel: "Financial", href: "/finances", dotClass: "bg-financial", textClass: "text-financial-fg", strokeClass: "stroke-financial", fillClass: "fill-financial" },
];

export type ReviewPeriod = "quotidienne" | "hebdomadaire" | "mensuelle" | "trimestrielle" | "annuelle";

export const REVIEWS: readonly { period: ReviewPeriod; navLabel: string; title: string; href: string }[] = [
  { period: "quotidienne", navLabel: "Daily Review", title: "Revue quotidienne", href: "/revues/quotidienne" },
  { period: "hebdomadaire", navLabel: "Weekly Review", title: "Revue hebdomadaire", href: "/revues/hebdomadaire" },
  { period: "mensuelle", navLabel: "Monthly Review", title: "Revue mensuelle", href: "/revues/mensuelle" },
  { period: "trimestrielle", navLabel: "Quarterly Review", title: "Revue trimestrielle", href: "/revues/trimestrielle" },
  { period: "annuelle", navLabel: "Annual Review", title: "Revue annuelle", href: "/revues/annuelle" },
];

export type NavItem = { href: string; label: string };

export const PRIMARY_NAV: readonly NavItem[] = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/objectifs", label: "Goals" },
  { href: "/saisie", label: "Quick Entry" },
  { href: "/journal", label: "Journal" },
  { href: "/parcours", label: "My Journey" },
];

export const SECONDARY_NAV: readonly NavItem[] = [
  { href: "/apprentissage", label: "Learning Center" },
  { href: "/coach", label: "AI Coach" },
  { href: "/reglages", label: "Settings" },
];

/** Mobile bottom bar: five entries, the centre one is quick entry. */
export const MOBILE_NAV: readonly (NavItem & { icon: "home" | "target" | "plus" | "chart" | "book" })[] = [
  { href: "/dashboard", label: "Aujourd'hui", icon: "home" },
  { href: "/objectifs", label: "Objectifs", icon: "target" },
  { href: "/saisie", label: "Saisir", icon: "plus" },
  { href: "/revues/quotidienne", label: "Revues", icon: "chart" },
  { href: "/journal", label: "Journal", icon: "book" },
];

/** True when the current path is the item or one of its sub-pages. */
export function isActivePath(current: string, href: string): boolean {
  return current === href || current.startsWith(`${href}/`);
}

export function findDomain(code: string): Domain | undefined {
  return DOMAINS.find((d) => d.code === code);
}
