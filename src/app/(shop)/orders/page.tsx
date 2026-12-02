import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/StatusBadge";
import { dateTime, rupees } from "@/lib/format";
import type { Order } from "@/lib/types";

export const metadata = { title: "My orders" };

export default async function OrdersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: orders } = await supabase
    .from("orders")
    .select("*, order_items(id, qty, name)")
    .eq("customer_id", user!.id)
    .order("created_at", { ascending: false })
    .limit(50)
    .returns<Order[]>();

  if (!orders?.length) {
    return (
      <div className="py-16 text-center">
        <div className="text-5xl">📦</div>
        <h1 className="mt-3 text-xl font-bold">No orders yet</h1>
        <Link href="/" className="btn btn-primary mt-5">
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <h1 className="text-xl font-bold">My orders</h1>
      {orders.map((o) => (
        <Link key={o.id} href={`/orders/${o.id}`} className="card block p-4 hover:border-brand-600">
          <div className="flex items-center justify-between gap-2">
            <div className="font-semibold">Order #{o.order_no}</div>
            <StatusBadge status={o.status} />
          </div>
          <div className="mt-1 truncate text-sm text-stone-500">
            {o.order_items?.map((i) => `${i.qty} × ${i.name}`).join(", ")}
          </div>
          <div className="mt-2 flex justify-between text-sm">
            <span className="text-stone-500">{dateTime(o.created_at)}</span>
            <span className="font-semibold">{rupees(o.total)}</span>
          </div>
        </Link>
      ))}
    </div>
  );
}
