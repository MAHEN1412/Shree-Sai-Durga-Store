import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { notifyAdminsOfOrder } from "@/lib/server/push";

/**
 * Marks an online order as paid. Used by both the browser confirmation and the
 * Razorpay webhook, so it is safe to call twice for the same payment.
 */
export async function markOrderPaid(razorpayOrderId: string, paymentId: string) {
  const admin = createServiceClient();
  const { data: order } = await admin
    .from("orders")
    .select("id, status, payment_status")
    .eq("razorpay_order_id", razorpayOrderId)
    .single();
  if (!order) return { ok: false as const, error: "Order not found" };
  if (order.payment_status === "paid" || order.payment_status === "refund_due") {
    return { ok: true as const, orderId: order.id as string };
  }

  if (order.status === "cancelled") {
    // Paid after the order was auto-cancelled: the shop must refund it.
    await admin
      .from("orders")
      .update({ payment_status: "refund_due", payment_method: "razorpay", razorpay_payment_id: paymentId })
      .eq("id", order.id);
    return { ok: true as const, orderId: order.id as string, refundDue: true };
  }

  await admin
    .from("orders")
    .update({
      payment_status: "paid",
      payment_method: "razorpay",
      razorpay_payment_id: paymentId,
      status: order.status === "pending_payment" ? "placed" : order.status,
    })
    .eq("id", order.id);
  await notifyAdminsOfOrder(order.id as string);
  return { ok: true as const, orderId: order.id as string };
}
