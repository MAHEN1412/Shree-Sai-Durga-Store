import Link from "next/link";
import { requireAdminPage } from "@/lib/server/admin";
import { AdminOrderCard } from "@/components/admin/AdminOrderCard";
import type { Order } from "@/lib/types";

export const metadata = { title: "Orders" };

const TABS = {
  active: { label: "To handle", statuses: ["placed", "accepted", "packed", "out_for_delivery"] },
  delivered: { label: "Delivered", statuses: ["delivered"] },
  cancelled: { label: "Cancelled", statuses: ["cancelled"] },
  unpaid: { label: "Awaiting payment", statuses: ["pending_payment"] },
  all: { label: "All", statuses: ["pending_payment", "placed", "accepted", "packed", "out_for_delivery", "delivered", "cancelled"] },
} as const;
type Tab = keyof typeof TABS;

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; open?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const tab: Tab = sp.tab && sp.tab in TABS ? (sp.tab as Tab) : "active";
  const { supabase } = await requireAdminPage();

  let query = supabase
    .from("orders")
    .select("*, order_items(*)")
    .in("status", [...TABS[tab].statuses])
    .order("created_at", { ascending: tab === "active" })
    .limit(100);
  const q = sp.q?.trim();
  if (q) {
    query = /^\d+$/.test(q) && q.length <= 7 ? query.eq("order_no", Number(q)) : query.or(`customer_phone.ilike.%${q.replace(/[,()%]/g, "")}%,customer_name.ilike.%${q.replace(/[,()%]/g, "")}%`);
  }
  const [{ data: orders, error }, { data: settings }] = await Promise.all([
    // (abandoned online payments are released by the dashboard and here, in parallel)
    query.returns<Order[]>(),
    supabase.from("settings").select("shop_name").eq("id", 1).maybeSingle(),
    supabase.rpc("release_unpaid_orders"),
  ]);
  const shopName = settings?.shop_name ?? "Shree Sai Durga Kirana";

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Orders</h1>
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <Link
            key={t}
            href={`/admin/orders?tab=${t}`}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${
              t === tab ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white"
            }`}
          >
            {TABS[t].label}
          </Link>
        ))}
        <form className="ml-auto flex gap-2">
          <input type="hidden" name="tab" value={tab} />
          <input name="q" defaultValue={q} className="input w-52 py-1.5" placeholder="Order no, name or phone" />
        </form>
      </div>
      {error && <p className="text-red-600">{error.message}</p>}
      {orders?.length ? (
        <div className="grid gap-3 xl:grid-cols-2">
          {orders.map((o) => (
            <AdminOrderCard key={o.id} order={o} shopName={shopName} defaultOpen={sp.open === o.id || (tab === "active" && o.status === "placed")} />
          ))}
        </div>
      ) : (
        <p className="py-16 text-center text-stone-500">No orders here.</p>
      )}
    </div>
  );
}
