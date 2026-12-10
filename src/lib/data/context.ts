import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/lib/supabase/database.types";
import { todayIn } from "@/lib/dates";

export type AppContext = {
  supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>;
  userId: string;
  email: string | null;
  profile: ProfileRow | null;
  /** Today's date in the user's time zone. */
  today: string;
};

/**
 * Signed-in context for pages and server actions. Sends signed-out visitors
 * to the sign-in page. Row Level Security still guards every query.
 */
export const requireContext = cache(async function requireContext(): Promise<AppContext> {
  const supabase = await createClient();
  if (!supabase) redirect("/connexion");
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/connexion");

  const { data: profile } = await supabase.from("profiles").select("*").eq("user_id", claims.sub).maybeSingle();
  return {
    supabase,
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    profile,
    today: todayIn(profile?.timezone ?? ""),
  };
});

/** Same as requireContext, and sends users who have not finished onboarding to /bienvenue. */
export async function requireOnboardedContext(): Promise<AppContext> {
  const ctx = await requireContext();
  if (!ctx.profile?.onboarded_at) redirect("/bienvenue");
  return ctx;
}
