import { z } from "zod";
import type { DomainCode } from "@/lib/supabase/database.types";

export const DOMAIN_CODES = ["physical", "intellectual", "relational", "spiritual", "financial"] as const satisfies readonly DomainCode[];

/** What the coach must answer. Validated by the API (structured outputs), then cleaned below. */
export const CoachReplySchema = z.object({
  summary: z.string().describe("Deux à quatre phrases, au vouvoiement, sur ce que montrent les données."),
  recommendations: z
    .array(
      z.object({
        domain: z.enum(DOMAIN_CODES),
        title: z.string().describe("Titre court de la proposition."),
        rationale: z.string().describe("Pourquoi, en une ou deux phrases, en citant les données."),
        kind: z.enum(["habit", "action"]),
        item_title: z.string().describe("Nom de l'habitude ou de l'action à créer, court et concret."),
        weekdays: z.array(z.number().int()).describe("Pour une habitude : jours de 0 (dimanche) à 6 (samedi). Vide pour une action."),
        due_in_days: z.number().int().describe("Pour une action : dans combien de jours la faire (0 à 14). 0 pour une habitude."),
      }),
    )
    .describe("Une à trois propositions."),
});

export type CoachReply = z.infer<typeof CoachReplySchema>;

export type CleanRecommendation = {
  domain_code: DomainCode;
  title: string;
  rationale: string;
  kind: "habit" | "action";
  item_title: string;
  weekdays: number[] | null;
  due_in_days: number | null;
};

function clip(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
}

/**
 * Keeps only what the database accepts and what the user allowed:
 * at most three proposals, in consented domains, with valid days or delays.
 */
export function cleanReply(reply: CoachReply, allowed: readonly DomainCode[]): { summary: string; recommendations: CleanRecommendation[] } {
  const recommendations: CleanRecommendation[] = [];
  for (const r of reply.recommendations) {
    if (recommendations.length >= 3) break;
    if (!allowed.includes(r.domain)) continue;
    const title = clip(r.title, 120);
    const rationale = clip(r.rationale, 600);
    const itemTitle = clip(r.item_title, 120);
    if (!title || !rationale || !itemTitle) continue;
    if (r.kind === "habit") {
      const days = [...new Set(r.weekdays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b);
      recommendations.push({ domain_code: r.domain, title, rationale, kind: "habit", item_title: itemTitle, weekdays: days.length ? days : [0, 1, 2, 3, 4, 5, 6], due_in_days: null });
    } else {
      const due = Math.min(30, Math.max(0, Math.round(r.due_in_days)));
      recommendations.push({ domain_code: r.domain, title, rationale, kind: "action", item_title: itemTitle, weekdays: null, due_in_days: due });
    }
  }
  return { summary: clip(reply.summary, 1500), recommendations };
}
