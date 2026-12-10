"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireContext } from "@/lib/data/context";
import { parseProfile } from "@/lib/validation";
import type { FormState } from "./form-state";

export async function completeOnboarding(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseProfile(form);
  if (!parsed.ok) return { error: parsed.error };
  const { supabase, userId, profile } = await requireContext();
  const { error } = await supabase
    .from("profiles")
    .update({ ...parsed.data, onboarded_at: profile?.onboarded_at ?? new Date().toISOString() })
    .eq("user_id", userId);
  if (error) return { error: "Impossible d'enregistrer votre profil. Réessayez." };
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseProfile(form);
  if (!parsed.ok) return { error: parsed.error };
  const { supabase, userId } = await requireContext();
  const { error } = await supabase.from("profiles").update(parsed.data).eq("user_id", userId);
  if (error) return { error: "Impossible d'enregistrer votre profil. Réessayez." };
  revalidatePath("/", "layout");
  return { success: "Profil enregistré." };
}
