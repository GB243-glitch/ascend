"use server";

import { revalidatePath } from "next/cache";
import { requireContext } from "@/lib/data/context";
import { parseReview } from "@/lib/validation";
import type { FormState } from "./form-state";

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
