"use server";

import { revalidatePath } from "next/cache";
import { requireContext } from "@/lib/data/context";
import { parseAnnualPlan, parseVision } from "@/lib/validation";
import type { FormState } from "./form-state";

const SAVE_FAILED = "L'enregistrement a échoué. Réessayez dans un instant.";

/** Each save keeps the previous wording: a new version is added, nothing is overwritten. */
export async function saveVision(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseVision(form);
  if (!parsed.ok) return { error: parsed.error };
  const { supabase, userId } = await requireContext();
  const { data: latest } = await supabase
    .from("life_visions")
    .select("version")
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase
    .from("life_visions")
    .insert({ ...parsed.data, user_id: userId, version: (latest?.version ?? 0) + 1 });
  if (error) return { error: SAVE_FAILED };
  revalidatePath("/", "layout");
  return { success: "Vision enregistrée." };
}

export async function saveAnnualPlan(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseAnnualPlan(form);
  if (!parsed.ok) return { error: parsed.error };
  const { supabase, userId, today } = await requireContext();
  const year = Number(today.slice(0, 4));
  const { error } = await supabase
    .from("annual_plans")
    .upsert({ ...parsed.data, user_id: userId, year }, { onConflict: "user_id,year" });
  if (error) return { error: SAVE_FAILED };
  revalidatePath("/", "layout");
  return { success: `Plan ${year} enregistré.` };
}
