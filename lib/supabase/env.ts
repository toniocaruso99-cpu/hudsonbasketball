// Supabase env helpers. Deliberately NOT "server-only" so proxy.ts can import it
// (the anon key and URL are public anyway; the service-role key lives in admin.ts).

export interface SupabasePublicEnv {
  url: string;
  anonKey: string;
}

/** Public Supabase env, or null when the keys are not filled in (mock/demo mode). */
export function supabasePublicEnv(): SupabasePublicEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return url && anonKey ? { url, anonKey } : null;
}

export function requireSupabasePublicEnv(): SupabasePublicEnv {
  const env = supabasePublicEnv();
  if (!env) {
    throw new Error(
      "Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.",
    );
  }
  return env;
}
