"use server";

import { revalidatePath } from "next/cache";
import { requireContext } from "@/lib/data/context";
import { parseAction, parseGoal, parseHabit, parseId } from "@/lib/validation";
import type { GoalStatus } from "@/lib/supabase/database.types";
import type { FormState } from "./form-state";

const SAVE_FAILED = "L'enregistrement a échoué. Réessayez dans un instant.";

function refresh() {
  revalidatePath("/", "layout");
}

// --- Objectifs ---------------------------------------------------------------

export async function createGoal(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseGoal(form);
  if (!parsed.ok) return { error: parsed.error };
  const { supabase, userId } = await requireContext();
  const { error } = await supabase.from("goals").insert({ ...parsed.data, user_id: userId });
  if (error) return { error: SAVE_FAILED };
  refresh();
  return { success: "Objectif créé." };
}

const STATUSES: readonly GoalStatus[] = ["active", "paused", "completed", "abandoned"];

export async function setGoalStatus(form: FormData): Promise<void> {
  const id = parseId(form);
  const status = form.get("status") as GoalStatus;
  if (!id || !STATUSES.includes(status)) return;
  const { supabase } = await requireContext();
  await supabase
    .from("goals")
    .update({ status, completed_at: status === "completed" ? new Date().toISOString() : null })
    .eq("id", id);
  refresh();
}

// --- Actions -----------------------------------------------------------------

export async function createAction(_: FormState, form: FormData): Promise<FormState> {
  const { supabase, userId, today } = await requireContext();
  const parsed = parseAction(form, today);
  if (!parsed.ok) return { error: parsed.error };
  const { error } = await supabase.from("actions").insert({ ...parsed.data, user_id: userId });
  if (error) return { error: SAVE_FAILED };
  refresh();
  return { success: parsed.data.planned_on === today ? "Action ajoutée à aujourd'hui." : "Action planifiée." };
}

export async function toggleAction(form: FormData): Promise<void> {
  const id = parseId(form);
  if (!id) return;
  const done = form.get("done") === "true";
  const { supabase } = await requireContext();
  await supabase.from("actions").update({ done_at: done ? new Date().toISOString() : null }).eq("id", id);
  refresh();
}

export async function deleteAction(form: FormData): Promise<void> {
  const id = parseId(form);
  if (!id) return;
  const { supabase } = await requireContext();
  await supabase.from("actions").delete().eq("id", id);
  refresh();
}

// --- Habitudes ---------------------------------------------------------------

export async function createHabit(_: FormState, form: FormData): Promise<FormState> {
  const parsed = parseHabit(form);
  if (!parsed.ok) return { error: parsed.error };
  const { supabase, userId } = await requireContext();
  const { error } = await supabase.from("habits").insert({ ...parsed.data, user_id: userId });
  if (error) return { error: SAVE_FAILED };
  refresh();
  return { success: "Habitude ajoutée." };
}

/** Checks or unchecks a habit for today. */
export async function toggleHabit(form: FormData): Promise<void> {
  const id = parseId(form);
  if (!id) return;
  const done = form.get("done") === "true";
  const { supabase, userId, today } = await requireContext();
  if (done) {
    await supabase
      .from("habit_logs")
      .upsert({ user_id: userId, habit_id: id, logged_on: today, done: true }, { onConflict: "habit_id,logged_on" });
  } else {
    await supabase.from("habit_logs").delete().eq("habit_id", id).eq("logged_on", today);
  }
  refresh();
}

export async function archiveHabit(form: FormData): Promise<void> {
  const id = parseId(form);
  if (!id) return;
  const { supabase } = await requireContext();
  await supabase.from("habits").update({ active: false }).eq("id", id);
  refresh();
}
