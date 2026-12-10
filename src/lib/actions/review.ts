"use server";

import { revalidatePath } from "next/cache";
import { requireContext } from "@/lib/data/context";
import { parseReview } from "@/lib/validation";
import type { FormState } from "./form-state";
import { PERIOD_QUESTIONS, periodBounds, previousBounds } from "@/lib/periods";

export async function submitDailyReview(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseReview(form);
  if (!parsed.ok) return { error: parsed.error };
  const { supabase, today } = await requireContext();
  const { error } = await supabase.rpc("submit_daily_review", {
    p_day: today,
    p_ratings: parsed.data.ratings,
    p_answers: parsed.data.answers,
  });
  if (error) {
    return {
      error: error.message.includes("soumise")
        ? "La revue de ce soir est déjà enregistrée."
        : "La revue n'a pas pu être enregistrée. Réessayez dans un instant.",
    };
  }
  revalidatePath("/", "layout");
  return { success: "Revue enregistrée. Bonne soirée !" };
}

/**
 * Long review (week to year). Bounds are computed on the server from the
 * user's today, so a crafted form cannot target another period.
 */
export async function submitPeriodReview(_: FormState, form: FormData): Promise<FormState> {
  const period = form.get("period");
  if (period !== "week" && period !== "month" && period !== "quarter" && period !== "year") return { error: "Période inconnue." };
  const parsed = parseReview(form, PERIOD_QUESTIONS[period]);
  if (!parsed.ok) return { error: parsed.error };
  const { supabase, today } = await requireContext();
  const current = periodBounds(period, today);
  const bounds = form.get("which") === "previous" ? previousBounds(period, current.start) : current;
  const { error } = await supabase.rpc("submit_period_review", {
    p_period: period,
    p_start: bounds.start,
    p_end: bounds.end,
    p_ratings: parsed.data.ratings,
    p_answers: parsed.data.answers,
  });
  if (error) {
    return {
      error: error.message.includes("soumise")
        ? "Cette revue est déjà enregistrée."
        : "La revue n'a pas pu être enregistrée. Réessayez dans un instant.",
    };
  }
  revalidatePath("/", "layout");
  return { success: "Revue enregistrée." };
}
