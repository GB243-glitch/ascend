"use server";

import { revalidatePath } from "next/cache";
import { requireContext } from "@/lib/data/context";
import { parseJournal } from "@/lib/validation";
import type { FormState } from "./form-state";

/** Saves today's journal entry; writing again the same day updates it. */
export async function saveJournalEntry(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseJournal(form);
  if (!parsed.ok) return { error: parsed.error };
  const { supabase, userId, today } = await requireContext();
  const { error } = await supabase
    .from("journal_entries")
    .upsert({ ...parsed.data, user_id: userId, entry_on: today }, { onConflict: "user_id,entry_on" });
  if (error) return { error: "L'enregistrement a échoué. Réessayez dans un instant." };
  revalidatePath("/", "layout");
  return { success: "Journal enregistré." };
}
