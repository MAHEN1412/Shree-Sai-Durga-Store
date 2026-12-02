import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/server/razorpay";
import { markOrderPaid } from "@/lib/server/payments";

/**
 * Razorpay webhook (set it up in Razorpay Dashboard → Settings → Webhooks,
 * events: payment.captured and order.paid). Confirms payments even if the
 * customer closed the app before returning from the payment screen.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!verifyWebhookSignature(raw, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const event = JSON.parse(raw) as {
    event: string;
    payload?: { payment?: { entity?: { id: string; order_id: string; status: string } } };
  };

  const payment = event.payload?.payment?.entity;
  if ((event.event === "payment.captured" || event.event === "order.paid") && payment?.order_id) {
    await markOrderPaid(payment.order_id, payment.id);
  }
  return NextResponse.json({ ok: true });
}
