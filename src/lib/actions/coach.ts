"use server";

import { revalidatePath } from "next/cache";
import { requireOnboardedContext } from "@/lib/data/context";
import type { FormState } from "./form-state";
import { DOMAIN_CODES, cleanReply } from "@/lib/coach/recommendations";
import { buildSnapshot } from "@/lib/coach/snapshot";
import { getCoachDomains, loadSnapshotInput } from "@/lib/coach/data";
import { COACH_MODEL, CoachError, askCoach, isCoachConfigured } from "@/lib/coach/claude";
import type { DomainCode } from "@/lib/supabase/database.types";

/** Grants or withdraws, domain by domain, the coach's right to read the user's data. */
export async function saveCoachConsent(_: FormState, form: FormData): Promise<FormState> {
  const wanted = new Set(form.getAll("domains").map(String));
  const ctx = await requireOnboardedContext();
  const current = await getCoachDomains(ctx);
  const toRevoke = current.filter((d) => !wanted.has(d));
  const toGrant = DOMAIN_CODES.filter((d) => wanted.has(d) && !current.includes(d));

  if (toRevoke.length) {
    const { error } = await ctx.supabase
      .from("consents")
      .update({ revoked_at: new Date().toISOString() })
      .eq("scope", "ai_read")
      .is("revoked_at", null)
      .in("domain_code", toRevoke);
    if (error) return { error: "Impossible d'enregistrer vos choix. Réessayez." };
  }
  if (toGrant.length) {
    const { error } = await ctx.supabase
      .from("consents")
      .insert(toGrant.map((domain_code) => ({ user_id: ctx.userId, domain_code, scope: "ai_read" as const })));
    if (error) return { error: "Impossible d'enregistrer vos choix. Réessayez." };
  }
  revalidatePath("/coach");
  return { success: wanted.size ? "Autorisations enregistrées." : "Le coach ne lit plus aucune de vos données." };
}

const STALE_PENDING_MS = 3 * 60 * 1000;

/** Runs today's analysis: one per day, only on the consented domains. */
export async function runCoachAnalysis(): Promise<FormState> {
  if (!isCoachConfigured()) return { error: "Le coach n'est pas encore activé sur ce serveur." };
  const ctx = await requireOnboardedContext();
  const { supabase, userId, today } = ctx;
  const domains: DomainCode[] = await getCoachDomains(ctx);
  if (!domains.length) return { error: "Autorisez d'abord le coach à lire au moins un domaine." };

  // Reserve today's slot first: two clicks never start two paid analyses.
  let { data: slot, error } = await supabase
    .from("coach_analyses")
    .insert({ user_id: userId, analysis_date: today, domains })
    .select("id")
    .single();
  if (error?.code === "23505") {
    const { data: existing } = await supabase.from("coach_analyses").select("id, status, created_at").eq("analysis_date", today).maybeSingle();
    const stale = existing?.status === "pending" && Date.now() - Date.parse(existing.created_at) > STALE_PENDING_MS;
    if (!stale) {
      return { error: existing?.status === "pending" ? "Une analyse est déjà en cours." : "Vous avez déjà votre analyse du jour. Revenez demain." };
    }
    await supabase.from("coach_analyses").delete().eq("id", existing.id);
    ({ data: slot, error } = await supabase.from("coach_analyses").insert({ user_id: userId, analysis_date: today, domains }).select("id").single());
  }
  if (error || !slot) return { error: "Impossible de lancer l'analyse. Réessayez." };

  try {
    const snapshot = buildSnapshot(await loadSnapshotInput(ctx, domains));
    const reply = cleanReply(await askCoach(snapshot), domains);
    if (reply.recommendations.length) {
      const { error: recError } = await supabase
        .from("coach_recommendations")
        .insert(reply.recommendations.map((r) => ({ ...r, user_id: userId, analysis_id: slot.id })));
      if (recError) throw new CoachError("Impossible d'enregistrer les propositions. Réessayez.");
    }
    const { error: doneError } = await supabase
      .from("coach_analyses")
      .update({ status: "ready", summary: reply.summary, model: COACH_MODEL })
      .eq("id", slot.id);
    if (doneError) throw new CoachError("Impossible d'enregistrer l'analyse. Réessayez.");
  } catch (e) {
    await supabase.from("coach_analyses").delete().eq("id", slot.id);
    return { error: e instanceof CoachError ? e.message : "L'analyse a échoué. Réessayez plus tard." };
  }
  revalidatePath("/", "layout");
  return { success: "Votre analyse est prête." };
}

export async function acceptRecommendation(form: FormData): Promise<void> {
  const id = String(form.get("id") ?? "");
  const { supabase, today } = await requireOnboardedContext();
  await supabase.rpc("accept_coach_recommendation", { p_id: id, p_today: today });
  revalidatePath("/", "layout");
}

export async function dismissRecommendation(form: FormData): Promise<void> {
  const id = String(form.get("id") ?? "");
  const { supabase } = await requireOnboardedContext();
  await supabase
    .from("coach_recommendations")
    .update({ status: "dismissed", decided_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "proposed");
  revalidatePath("/coach");
}
