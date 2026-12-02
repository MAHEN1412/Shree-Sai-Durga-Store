import type { Offer, OrderStatus, PaymentStatus, Settings } from "./types";

export function rupees(n: number | string | null | undefined) {
  const v = Number(n ?? 0);
  return "₹" + v.toLocaleString("en-IN", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
}

export function dateTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: "Awaiting payment",
  placed: "Order placed",
  accepted: "Accepted",
  packed: "Packed",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const STATUS_COLOR: Record<OrderStatus, string> = {
  pending_payment: "bg-amber-100 text-amber-800",
  placed: "bg-blue-100 text-blue-800",
  accepted: "bg-indigo-100 text-indigo-800",
  packed: "bg-purple-100 text-purple-800",
  out_for_delivery: "bg-orange-100 text-orange-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-gray-200 text-gray-700",
};

export const STOCK_REASON_LABEL: Record<string, string> = {
  opening: "Opening stock",
  sale: "Sold (order)",
  cancel: "Order cancelled",
  edit: "Edited",
  purchase: "Stock in (purchase)",
  return: "Customer return",
  damage: "Damaged",
  expired: "Expired",
  own_use: "Own use",
  count: "Stock count",
  correction: "Correction",
};

export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  paid: "Paid",
  refund_due: "Refund due",
  refunded: "Refunded",
};

/** The next step the admin can move an order to. */
export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  placed: "accepted",
  accepted: "packed",
  packed: "out_for_delivery",
  out_for_delivery: "delivered",
};

/**
 * Same rules as place_order() in the database — used only to SHOW the total
 * before ordering. The database recalculates everything when the order is placed.
 */
export function estimateTotals(subtotal: number, settings: Settings, offer: Offer | null) {
  let discount = 0;
  let offerError: string | null = null;
  if (offer) {
    if (subtotal < Number(offer.min_order)) {
      offerError = `Add ${rupees(Number(offer.min_order) - subtotal)} more to use ${offer.code}`;
    } else {
      discount =
        offer.discount_type === "percent"
          ? Math.round(subtotal * Number(offer.discount_value)) / 100
          : Number(offer.discount_value);
      if (offer.max_discount != null) discount = Math.min(discount, Number(offer.max_discount));
      discount = Math.min(discount, subtotal);
    }
  }
  const afterDiscount = subtotal - discount;
  const fee =
    settings.free_delivery_above != null && afterDiscount >= Number(settings.free_delivery_above)
      ? 0
      : Number(settings.delivery_fee);
  return { discount, fee, total: afterDiscount + fee, offerError };
}

export function offerLabel(o: Offer) {
  return o.discount_type === "percent"
    ? `${Number(o.discount_value)}% off${o.max_discount ? ` (up to ${rupees(o.max_discount)})` : ""}`
    : `${rupees(o.discount_value)} off`;
}
