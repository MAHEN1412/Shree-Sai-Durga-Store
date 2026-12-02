import "server-only";
import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";

/** Supabase client acting as the signed-in visitor (Row Level Security applies). */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Called from a Server Component: cookies can't be set there; the proxy refreshes them.
          }
        },
      },
    },
  );
}

/**
 * Supabase client with the service-role key. Bypasses Row Level Security —
 * use ONLY in server code for trusted jobs (payment confirmation, webhooks).
 */
export function createServiceClient() {
  return createPlainClient(
    SUPABASE_URL,
    // trim: a space or line break copied with the key makes Supabase reject it
    (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim(),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

/**
 * Who is logged in, and their profile. Fast: the login token is checked locally
 * (no round trip to the auth server), and the result is shared by the layout and
 * the page within one request, so it runs once per page view.
 */
export const getUserAndProfile = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return { supabase, user: null, profile: null };
  const user = { id: claims.sub as string, phone: (claims.phone as string | undefined) ?? null };
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return { supabase, user, profile: profile as import("@/lib/types").Profile | null };
});
