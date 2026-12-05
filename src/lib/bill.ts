import { rupees } from "./format";
import type { Order } from "./types";

/** Plain-text bill, for sending to the customer on WhatsApp. */
export function billText(o: Order, shopName: string) {
  const lines = [
    `*${shopName}*`,
    `Bill for Order #${o.order_no}`,
    new Date(o.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }),
    "",
    ...(o.order_items ?? []).map((i) => `${i.qty} x ${i.name} (${i.unit}) = ${rupees(i.line_total)}`),
    "",
    `Items: ${rupees(o.subtotal)}`,
    ...(Number(o.discount) > 0 ? [`Coupon ${o.offer_code ?? ""}: -${rupees(o.discount)}`] : []),
    `Delivery: ${Number(o.delivery_fee) ? rupees(o.delivery_fee) : "Free"}`,
    `*Total: ${rupees(o.total)}*`,
    o.payment_status === "paid" ? (o.payment_mode === "wallet" ? "Payment: From wallet ✅" : "Payment: Received ✅") : o.payment_mode === "cod" ? "Payment: Pay on delivery" : "Payment: Pending",
    "",
    "Thank you for shopping with us! 🙏",
  ];
  return lines.join("\n");
}

export function whatsappLink(phone: string, text: string) {
  const ten = phone.replace(/\D/g, "").slice(-10);
  return `https://wa.me/91${ten}?text=${encodeURIComponent(text)}`;
}
