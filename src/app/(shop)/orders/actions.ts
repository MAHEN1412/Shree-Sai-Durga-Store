"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function cancelMyOrder(orderId: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_order", { p_order_id: orderId, p_reason: "Cancelled by customer" });
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/"); // stock went back
  return error ? { error: error.message } : { ok: true };
}
