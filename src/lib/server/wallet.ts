import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/** The customer's wallet, or null when the wallet isn't set up in the database yet. */
export async function getWallet(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase.from("profiles").select("wallet_balance, credit_limit").eq("id", userId).maybeSingle();
  if (error || !data) return null;
  const balance = Number(data.wallet_balance ?? 0);
  const limit = Number(data.credit_limit ?? 0);
  return { balance, limit, available: Math.max(0, balance + limit) };
}
