import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/dates";

const TABLES = [
  "profiles",
  "user_settings",
  "life_visions",
  "annual_plans",
  "goals",
  "milestones",
  "actions",
  "habits",
  "habit_logs",
  "metrics",
  "metric_entries",
  "journal_entries",
  "reviews",
  "domain_ratings",
  "review_answers",
  "learning_progress",
  "consents",
] as const;

/**
 * Downloads every row the signed-in user owns, as JSON. Row Level Security
 * scopes each query to the caller, so nothing else can leak into the file.
 */
export async function GET() {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Non configuré" }, { status: 503 });
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return NextResponse.json({ error: "Connexion requise" }, { status: 401 });

  const results = await Promise.all(TABLES.map((t) => supabase.from(t).select("*")));
  const failed = results.findIndex((r) => r.error);
  if (failed !== -1) return NextResponse.json({ error: `Export impossible (${TABLES[failed]})` }, { status: 500 });

  const data = Object.fromEntries(TABLES.map((t, i) => [t, results[i].data ?? []]));
  const { data: profile } = await supabase.from("profiles").select("timezone").eq("user_id", userId).maybeSingle();
  const body = JSON.stringify({ exported_at: new Date().toISOString(), application: "ASCEND", data }, null, 2);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="ascend-export-${todayIn(profile?.timezone ?? "")}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
