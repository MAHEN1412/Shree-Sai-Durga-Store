"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** Customer asks to add money; the shop confirms after checking its UPI app. */
export async function requestTopup(amount: number, upiRef: string | null): Promise<{ ok: true; id: string } | { error: string }> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub as string | undefined;
  if (!uid) return { error: "Please log in first" };
  const amt = Math.round(Number(amount) * 100) / 100;
  if (!(amt >= 10) || amt > 50000) return { error: "Enter an amount between ₹10 and ₹50,000" };
  const { data, error } = await supabase
    .from("wallet_topups")
    .insert({ customer_id: uid, amount: amt, upi_ref: upiRef?.trim() || null })
    .select("id")
    .single();
  if (error) return { error: error.message };
  revalidatePath("/wallet");
  return { ok: true, id: data.id };
}
