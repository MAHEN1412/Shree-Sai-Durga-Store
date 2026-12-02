"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { payWithRazorpay } from "@/lib/payWithRazorpay";
import { cancelMyOrder } from "@/app/(shop)/orders/actions";

/** Refreshes the page whenever the shop updates this order (status, delivery person). */
export function OrderLiveRefresh({ orderId }: { orderId: string }) {
  const router = useRouter();
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`order-${orderId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${orderId}` }, () =>
        router.refresh(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [orderId, router]);
  return null;
}

export function OrderActions(props: { orderId: string; canPay: boolean; canCancel: boolean; shopName: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!props.canPay && !props.canCancel) return null;

  return (
    <div className="space-y-2">
      {error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      {props.canPay && (
        <button
          className="btn btn-primary w-full py-3"
          disabled={busy}
          onClick={async () => {
            setError(null);
            setBusy(true);
            try {
              const r = await payWithRazorpay(props.orderId, props.shopName);
              if (r === "paid") router.replace(`/orders/${props.orderId}?placed=1`);
              router.refresh();
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Opening payment…" : "Pay now"}
        </button>
      )}
      {props.canCancel && (
        <button
          className="btn btn-outline w-full text-red-600"
          disabled={pending}
          onClick={() => {
            if (!confirm("Cancel this order?")) return;
            start(async () => {
              const r = await cancelMyOrder(props.orderId);
              if ("error" in r && r.error) setError(r.error);
              router.refresh();
            });
          }}
        >
          {pending ? "Cancelling…" : "Cancel order"}
        </button>
      )}
    </div>
  );
}
