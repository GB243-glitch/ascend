export type SupabaseEnv = { url: string; publishableKey: string };

/**
 * Returns the public Supabase settings, or null when they are not configured.
 * The app still builds and renders a setup notice without them.
 */
export function getSupabaseEnv(): SupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) return null;
  return { url, publishableKey };
}
