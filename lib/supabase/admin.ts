import "server-only";
import { createClient } from "@supabase/supabase-js";
import { requireSupabasePublicEnv } from "./env";

/**
 * Service-role client. BYPASSES Row Level Security.
 *
 * Use ONLY for (1) resolving share-link tokens and (2) posting mentor comments
 * through a share link, both after a token/share check, (3) admin actions after the
 * OWNER_EMAIL re-check, and (4) reading quiz rule_refs to return the ids of questions
 * citing a rule section (lib/data/quiz-supabase.ts questionIdsForRule; ids only). Every query made with it
 * must be scoped explicitly (by share owner_id, play id, ...) because RLS will
 * not do it for you. Never import this from a Client Component.
 */
export function createSupabaseAdminClient() {
  const { url } = requireSupabasePublicEnv();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!serviceKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set. Add it to .env.local (and to Vercel).");
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
