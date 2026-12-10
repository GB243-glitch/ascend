"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireContext } from "@/lib/data/context";
import { isDeletionConfirmed, parseProfile, parseReminders } from "@/lib/validation";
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

export async function updateReminders(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseReminders(form);
  if (!parsed.ok) return { error: parsed.error };
  const { supabase, userId } = await requireContext();
  const { error } = await supabase.from("user_settings").update(parsed.data).eq("user_id", userId);
  if (error) return { error: "Impossible d'enregistrer vos rappels. Réessayez." };
  revalidatePath("/", "layout");
  return { success: "Rappels enregistrés." };
}

/** Deletes the account and every piece of data attached to it. */
export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  if (!isDeletionConfirmed(form)) return { error: "Tapez SUPPRIMER pour confirmer." };
  const { supabase } = await requireContext();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { error: "La suppression a échoué. Réessayez dans un instant." };
  await supabase.auth.signOut();
  redirect("/connexion?compte=supprime");
}
