import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { verifyPaymentSignature } from "@/lib/server/razorpay";
import { markOrderPaid } from "@/lib/server/payments";

/** Called by the app right after Razorpay Checkout reports success. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in first" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as {
    orderId?: string;
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  };
  if (!body.orderId || !body.razorpay_order_id || !body.razorpay_payment_id || !body.razorpay_signature) {
    return NextResponse.json({ error: "Missing payment details" }, { status: 400 });
  }

  // The order must belong to this customer and match the Razorpay order we created.
  const { data: order } = await supabase
    .from("orders")
    .select("id, razorpay_order_id")
    .eq("id", body.orderId)
    .single();
  if (!order || order.razorpay_order_id !== body.razorpay_order_id) {
    return NextResponse.json({ error: "Order mismatch" }, { status: 400 });
  }

  if (!verifyPaymentSignature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature)) {
    return NextResponse.json({ error: "Payment could not be verified" }, { status: 400 });
  }

  const result = await markOrderPaid(body.razorpay_order_id, body.razorpay_payment_id);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true, orderId: result.orderId });
}
