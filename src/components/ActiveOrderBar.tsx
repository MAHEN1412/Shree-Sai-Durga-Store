"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useSession } from "@/lib/useSession";
import { STATUS_LABEL } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";

type Live = { id: string; order_no: number; status: OrderStatus };

/** Floating card above the bottom bar while the customer has an order on the way. */
export function ActiveOrderBar() {
  const { loggedIn } = useSession();
  const path = usePathname();
  const [order, setOrder] = useState<Live | null>(null);

  useEffect(() => {
    if (!loggedIn) return setOrder(null);
    const supabase = createClient();
    const load = () =>
      supabase
        .from("orders")
        .select("id,order_no,status")
        .not("status", "in", "(delivered,cancelled,pending_payment)")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle<Live>()
        .then(({ data }) => setOrder(data ?? null));
    load();
    const channel = supabase
      .channel("my-active-order")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, load)
      .subscribe();
    window.addEventListener("focus", load);
    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener("focus", load);
    };
  }, [loggedIn]);

  if (!order || path.startsWith("/orders/") || path.startsWith("/checkout")) return null;
  return (
    <Link
      href={`/orders/${order.id}`}
      className="fixed inset-x-3 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 rounded-2xl bg-stone-900 px-4 py-3 text-white shadow-lg sm:bottom-4 sm:left-auto sm:right-4 sm:w-80"
    >
      <span className="text-2xl">{order.status === "out_for_delivery" ? "🛵" : "📦"}</span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-sm font-semibold">{STATUS_LABEL[order.status]}</span>
        <span className="block text-xs text-white/70">Order #{order.order_no}</span>
      </span>
      <span className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-stone-900">Track</span>
    </Link>
  );
}
