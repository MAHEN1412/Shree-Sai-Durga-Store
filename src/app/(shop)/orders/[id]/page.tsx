import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BillSummary } from "@/components/BillSummary";
import { PaymentBadge, StatusBadge } from "@/components/StatusBadge";
import { OrderActions, OrderLiveRefresh } from "@/components/OrderActions";
import { UpiPayBox } from "@/components/UpiPayBox";
import { dateTime, rupees } from "@/lib/format";
import type { Order, OrderStatus, Settings } from "@/lib/types";

const STEPS: { key: OrderStatus; label: string }[] = [
  { key: "placed", label: "Placed" },
  { key: "accepted", label: "Accepted" },
  { key: "packed", label: "Packed" },
  { key: "out_for_delivery", label: "On the way" },
  { key: "delivered", label: "Delivered" },
];

export default async function OrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ placed?: string; payerror?: string }>;
}) {
  const { id } = await params;
  const { placed, payerror } = await searchParams;
  const supabase = await createClient();
  const [{ data: order }, { data: settings }] = await Promise.all([
    supabase.from("orders").select("*, order_items(*)").eq("id", id).maybeSingle<Order>(),
    supabase.from("settings").select("*").eq("id", 1).single<Settings>(),
  ]);
  if (!order) notFound();

  const stepIndex = STEPS.findIndex((s) => s.key === order.status);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <OrderLiveRefresh orderId={order.id} />
      {placed && order.status !== "pending_payment" && (
        <div className="rounded-xl bg-brand-700 p-4 text-white">
          <div className="text-lg font-bold">🎉 Order placed!</div>
          <p className="text-sm text-white/85">The shop has received your order and will confirm it soon.</p>
        </div>
      )}
      {order.status === "pending_payment" && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
          <div className="font-bold">Payment pending</div>
          <p className="text-sm">
            {payerror ? `${payerror}. ` : ""}Complete the payment to send this order to the shop. Unpaid orders are
            cancelled after 30 minutes.
          </p>
        </div>
      )}

      {order.payment_mode === "upi" && order.payment_status === "unpaid" && order.status !== "cancelled" && settings?.upi_id && (
        <UpiPayBox upiId={settings.upi_id} shopName={settings.shop_name} amount={Number(order.total)} orderNo={order.order_no} />
      )}

      <div className="card p-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-lg font-bold">Order #{order.order_no}</h1>
          <StatusBadge status={order.status} />
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-stone-500">
          {dateTime(order.created_at)} <PaymentBadge status={order.payment_status} mode={order.payment_mode} />
        </div>

        {order.status !== "cancelled" && order.status !== "pending_payment" && (
          <ol className="mt-5 grid grid-cols-5 gap-1">
            {STEPS.map((s, i) => (
              <li key={s.key} className="text-center">
                <div className={`mx-auto h-2 rounded-full ${i <= stepIndex ? "bg-brand-600" : "bg-stone-200"}`} />
                <div className={`mt-1.5 text-[11px] ${i <= stepIndex ? "font-semibold text-brand-800" : "text-stone-400"}`}>
                  {s.label}
                </div>
              </li>
            ))}
          </ol>
        )}
        {order.status === "cancelled" && (
          <p className="mt-3 text-sm text-stone-600">
            Cancelled{order.cancel_reason ? `: ${order.cancel_reason}` : ""}.
            {order.payment_status === "refund_due" && " Your refund will be sent to the original payment method."}
          </p>
        )}
        {order.delivery_person && order.status === "out_for_delivery" && (
          <p className="mt-3 text-sm">
            🛵 <span className="font-semibold">{order.delivery_person}</span> is bringing your order.
          </p>
        )}
      </div>

      <div className="card divide-y divide-stone-100">
        {order.order_items?.map((i) => (
          <div key={i.id} className="flex justify-between gap-2 px-4 py-2.5 text-sm">
            <span>
              {i.qty} × {i.name} <span className="text-stone-400">({i.unit})</span>
            </span>
            <span>{rupees(i.line_total)}</span>
          </div>
        ))}
        <div className="p-4">
          <BillSummary
            subtotal={Number(order.subtotal)}
            discount={Number(order.discount)}
            fee={Number(order.delivery_fee)}
            total={Number(order.total)}
            offerCode={order.offer_code}
          />
        </div>
      </div>

      <div className="card p-4 text-sm">
        <div className="font-semibold">Delivering to</div>
        <p className="text-stone-600">
          {order.customer_name}, {order.customer_phone}
          <br />
          {order.address}
          {order.landmark ? `, near ${order.landmark}` : ""} {order.pincode}
        </p>
        {settings?.shop_phone && (
          <a href={`tel:${settings.shop_phone}`} className="btn btn-outline mt-3">
            📞 Call shop
          </a>
        )}
      </div>

      <OrderActions
        orderId={order.id}
        canPay={order.status === "pending_payment" && order.payment_status === "unpaid"}
        canCancel={order.status === "placed" || order.status === "pending_payment"}
        shopName={settings?.shop_name ?? "Shree Sai Durga Kirana"}
      />
      <Link href="/orders" className="block text-center text-sm text-stone-500">
        ← All orders
      </Link>
    </div>
  );
}
