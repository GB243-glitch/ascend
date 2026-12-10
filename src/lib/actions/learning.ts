"use server";

import { revalidatePath } from "next/cache";
import { requireContext } from "@/lib/data/context";
import { findSheet } from "@/lib/learning";

export async function setSheetRead(form: FormData): Promise<void> {
  const sheet = findSheet(String(form.get("slug") ?? ""));
  if (!sheet) return;
  const read = form.get("read") === "true";
  const { supabase, userId } = await requireContext();
  if (read) {
    await supabase
      .from("learning_progress")
      .upsert({ user_id: userId, item_slug: sheet.slug }, { onConflict: "user_id,item_slug", ignoreDuplicates: true });
  } else {
    await supabase.from("learning_progress").delete().eq("item_slug", sheet.slug);
  }
  revalidatePath("/", "layout");
}

/** Adds the habit a sheet suggests; the sheet decides the wording and days. */
export async function addSheetHabit(form: FormData): Promise<void> {
  const sheet = findSheet(String(form.get("slug") ?? ""));
  if (!sheet) return;
  const { supabase, userId } = await requireContext();
  const { data: existing } = await supabase.from("habits").select("id").eq("title", sheet.habit.title).eq("active", true).limit(1);
  if (!existing?.length) {
    await supabase.from("habits").insert({ user_id: userId, domain_code: sheet.domain, title: sheet.habit.title, weekdays: sheet.habit.weekdays });
  }
  revalidatePath("/", "layout");
}
