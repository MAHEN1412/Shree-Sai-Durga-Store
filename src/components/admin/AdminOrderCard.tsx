"use client";

import { useState, useTransition } from "react";
import {
  cancelOrderAsAdmin,
  markPaymentCollected,
  markRefunded,
  refundOrderToWallet,
  setOrderStatus,
  type ActionResult,
} from "@/app/admin/actions";
import { PaymentBadge, StatusBadge } from "@/components/StatusBadge";
import { NEXT_STATUS, STATUS_LABEL, dateTime, rupees } from "@/lib/format";
import type { Order } from "@/lib/types";
import { billText, whatsappLink } from "@/lib/bill";

const NEXT_BUTTON: Record<string, string> = {
  placed: "✅ Accept order",
  accepted: "📦 Mark packed",
  packed: "🛵 Send for delivery",
  out_for_delivery: "🏁 Mark delivered",
};

export function AdminOrderCard({ order: o, defaultOpen, shopName }: { order: Order; defaultOpen: boolean; shopName: string }) {
  const [open, setOpen] = useState(defaultOpen);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [person, setPerson] = useState(o.delivery_person ?? "");

  const run = (fn: () => Promise<ActionResult>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if ("error" in r) setError(r.error);
    });

  const next = NEXT_STATUS[o.status];
  const phone = o.customer_phone.replace(/\D/g, "").slice(-10);
  const isNew = o.status === "placed";

  return (
    <div className={`card overflow-hidden ${isNew ? "border-2 border-brand-600" : ""}`}>
      <button className="flex w-full items-start justify-between gap-2 p-4 text-left" onClick={() => setOpen(!open)}>
        <div className="min-w-0">
          <div className="font-bold">
            #{o.order_no} · {o.customer_name}
          </div>
          <div className="mt-0.5 text-xs text-stone-500">
            {dateTime(o.created_at)} · {o.order_items?.length ?? 0} items · <span className="font-semibold text-stone-800">{rupees(o.total)}</span>
          </div>
          <div className="mt-1.5">
            <PaymentBadge status={o.payment_status} mode={o.payment_mode} />
          </div>
        </div>
        <StatusBadge status={o.status} />
      </button>

      {open && (
        <div className="space-y-3 border-t border-stone-100 p-4">
          <div className="text-sm">
            <a href={`tel:+91${phone}`} className="font-semibold text-brand-700">
              📞 {o.customer_phone}
            </a>
            <a href={`https://wa.me/91${phone}`} target="_blank" rel="noreferrer" className="ml-3 font-semibold text-green-700">
              WhatsApp
            </a>
            <p className="mt-1 text-stone-700">
              {o.address}
              {o.landmark ? `, near ${o.landmark}` : ""} {o.pincode}
            </p>
            <a
              className="text-xs text-brand-700 underline"
              target="_blank"
              rel="noreferrer"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.address} ${o.pincode ?? ""}`)}`}
            >
              Open in Google Maps
            </a>
            {o.note && <p className="mt-1 rounded-lg bg-amber-50 p-2 text-amber-900">📝 {o.note}</p>}
          </div>

          <table className="w-full text-sm">
            <tbody>
              {o.order_items?.map((i) => (
                <tr key={i.id} className="border-b border-stone-100">
                  <td className="py-1.5 pr-2 font-semibold">{i.qty} ×</td>
                  <td className="py-1.5">
                    {i.name} <span className="text-stone-400">({i.unit})</span>
                  </td>
                  <td className="py-1.5 text-right">{rupees(i.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="space-y-0.5 text-right text-sm">
            {Number(o.discount) > 0 && <div>Coupon {o.offer_code}: −{rupees(o.discount)}</div>}
            <div>Delivery: {Number(o.delivery_fee) ? rupees(o.delivery_fee) : "Free"}</div>
            <div className="text-base font-bold">
              {o.payment_mode === "cod" && o.payment_status === "unpaid" ? "Collect " : o.payment_mode === "upi" && o.payment_status === "unpaid" ? "Check UPI for " : "Total "}
              {rupees(o.total)}
            </div>
          </div>

          {error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}

          {next && (
            <div className="space-y-2">
              {o.status === "packed" && (
                <input
                  className="input"
                  placeholder="Delivery person name (optional)"
                  value={person}
                  onChange={(e) => setPerson(e.target.value)}
                />
              )}
              <button
                className="btn btn-primary w-full py-3"
                disabled={pending}
                onClick={() => run(() => setOrderStatus(o.id, next, o.status === "packed" ? person : undefined))}
              >
                {pending ? "Saving…" : NEXT_BUTTON[o.status] ?? `Move to ${STATUS_LABEL[next]}`}
              </button>
            </div>
          )}

          {o.payment_mode === "upi" && o.payment_status === "unpaid" && o.status !== "cancelled" && (
            <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-900">
              Customer chose UPI to your UPI ID. Check your UPI/bank app for {rupees(o.total)} with note &quot;Order {o.order_no}&quot;, then tap
              UPI received. If they didn&apos;t pay, collect at delivery.
            </p>
          )}
          {o.payment_mode !== "online" && o.payment_status === "unpaid" && o.status !== "cancelled" && (
            <div className="flex gap-2">
              <button className="btn btn-outline flex-1" disabled={pending} onClick={() => run(() => markPaymentCollected(o.id, "cash"))}>
                💵 Cash received
              </button>
              <button className="btn btn-outline flex-1" disabled={pending} onClick={() => run(() => markPaymentCollected(o.id, "upi"))}>
                📱 UPI received
              </button>
            </div>
          )}

          {o.payment_status === "refund_due" && (
            <div className="space-y-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">
              {o.payment_mode === "online" ? (
                <p>Refund {rupees(o.total)} for Razorpay payment {o.razorpay_payment_id} from your Razorpay dashboard, then:</p>
              ) : (
                <p>Refund {rupees(o.total)} to the customer (cash / UPI), or put it in their wallet:</p>
              )}
              <div className="flex gap-2">
                <button className="btn btn-outline flex-1" disabled={pending} onClick={() => run(() => refundOrderToWallet(o.id))}>
                  👛 Refund to wallet
                </button>
                <button className="btn btn-outline flex-1" disabled={pending} onClick={() => run(() => markRefunded(o.id))}>
                  Mark refund done
                </button>
              </div>
            </div>
          )}

          {o.status !== "delivered" && o.status !== "cancelled" && (
            <button
              className="w-full text-sm font-semibold text-red-600"
              disabled={pending}
              onClick={() => {
                const reason = prompt("Reason for cancelling (shown to the customer):", "Items not available");
                if (reason !== null) run(() => cancelOrderAsAdmin(o.id, reason));
              }}
            >
              Cancel order
            </button>
          )}
          <div className="flex gap-2">
            <a href={whatsappLink(o.customer_phone, billText(o, shopName))} target="_blank" rel="noreferrer" className="btn btn-outline flex-1 text-sm">
              📲 Send bill on WhatsApp
            </a>
            <a href={`/admin/orders/${o.id}/print`} className="btn btn-outline text-sm">
              🖨 Bill
            </a>
          </div>
          {o.delivery_person && <p className="text-xs text-stone-500">Delivery by {o.delivery_person}</p>}
        </div>
      )}
    </div>
  );
}
