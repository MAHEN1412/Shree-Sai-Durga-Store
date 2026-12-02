import { createClient as createPlainClient } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";

/**
 * Read-only client for public shop data (products, categories, offers, settings).
 * It doesn't use the visitor's login, so the shop page can be pre-built and served
 * from Netlify's nearest cache instead of being made from scratch on every visit.
 */
export function createPublicClient() {
  return createPlainClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
