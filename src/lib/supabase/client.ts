"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnv } from "./env";

export function createClient() {
  const env = getSupabaseEnv();
  if (!env) throw new Error("Supabase n'est pas configuré (voir .env.example).");
  return createBrowserClient(env.url, env.publishableKey);
}
