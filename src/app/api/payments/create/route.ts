import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { createRazorpayOrder, razorpayConfigured, razorpayKeyId } from "@/lib/server/razorpay";

/** Starts (or retries) online payment for one of the customer's own unpaid orders. */
export async function POST(request: Request) {
  if (!razorpayConfigured()) {
    return NextResponse.json(
      { error: "Online payment is not set up yet. Please choose Pay on Delivery." },
      { status: 503 },
    );
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in first" }, { status: 401 });

  const { orderId } = (await request.json().catch(() => ({}))) as { orderId?: string };
  // Read through the customer's own client: Row Level Security only returns their orders.
  const { data: order } = await supabase
    .from("orders")
    .select("id, order_no, total, status, payment_mode, payment_status, customer_name, customer_phone")
    .eq("id", orderId ?? "")
    .single();

  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.payment_mode !== "online" || order.status !== "pending_payment" || order.payment_status !== "unpaid") {
    return NextResponse.json({ error: "This order does not need payment" }, { status: 400 });
  }

  try {
    const rp = await createRazorpayOrder(Number(order.total), `order_${order.order_no}`, {
      order_id: order.id,
      order_no: String(order.order_no),
    });
    await createServiceClient().from("orders").update({ razorpay_order_id: rp.id }).eq("id", order.id);
    return NextResponse.json({
      key: razorpayKeyId(),
      razorpayOrderId: rp.id,
      amount: rp.amount,
      currency: rp.currency,
      orderNo: order.order_no,
      name: order.customer_name,
      phone: order.customer_phone,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Could not start payment. Please try again." }, { status: 502 });
  }
}
