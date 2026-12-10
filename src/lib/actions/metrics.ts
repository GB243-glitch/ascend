"use server";

import { revalidatePath } from "next/cache";
import { requireContext } from "@/lib/data/context";
import { parseId, parseMetric, parseMetricEntry } from "@/lib/validation";
import type { FormState } from "./form-state";

const SAVE_FAILED = "L'enregistrement a échoué. Réessayez dans un instant.";

export async function createMetric(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseMetric(form);
  if (!parsed.ok) return { error: parsed.error };
  const { supabase, userId } = await requireContext();
  const { error } = await supabase.from("metrics").insert({ ...parsed.data, user_id: userId });
  if (error) return { error: SAVE_FAILED };
  revalidatePath("/", "layout");
  return { success: `Mesure « ${parsed.data.name} » ajoutée.` };
}

/** One-click creation from a suggestion button. */
export async function addSuggestedMetric(form: FormData): Promise<void> {
  await createMetric({}, form);
}

/** Records a value; a second value the same day replaces the first. */
export async function recordMetric(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, userId, today } = await requireContext();
  const parsed = parseMetricEntry(form, today);
  if (!parsed.ok) return { error: parsed.error };
  const { error } = await supabase
    .from("metric_entries")
    .upsert({ ...parsed.data, user_id: userId }, { onConflict: "metric_id,recorded_on" });
  if (error) return { error: SAVE_FAILED };
  revalidatePath("/", "layout");
  return { success: "Noté." };
}

export async function archiveMetric(form: FormData): Promise<void> {
  const id = parseId(form);
  if (!id) return;
  const { supabase } = await requireContext();
  await supabase.from("metrics").update({ active: false }).eq("id", id);
  revalidatePath("/", "layout");
}
