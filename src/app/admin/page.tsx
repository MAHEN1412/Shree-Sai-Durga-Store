import Link from "next/link";
import { requireAdminPage } from "@/lib/server/admin";
import { StatusBadge } from "@/components/StatusBadge";
import { ShopOpenToggle } from "@/components/admin/ShopOpenToggle";
import { dateTime, rupees } from "@/lib/format";
import type { Order, Product, Settings } from "@/lib/types";

export const metadata = { title: "Dashboard" };

/** Start of today in India time, as an ISO string. */
function startOfTodayIST() {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 3600 * 1000);
  ist.setUTCHours(0, 0, 0, 0);
  return new Date(ist.getTime() - 5.5 * 3600 * 1000).toISOString();
}

export default async function AdminDashboard() {
  const { supabase } = await requireAdminPage();
  const since = startOfTodayIST();
  const [, { data: today }, { data: active }, { data: products }, { data: settings }] = await Promise.all([
    supabase.rpc("release_unpaid_orders"), // free up stock held by abandoned online payments
    supabase.from("orders").select("*").gte("created_at", since).order("created_at", { ascending: false }).returns<Order[]>(),
    supabase
      .from("orders")
      .select("*")
      .in("status", ["placed", "accepted", "packed", "out_for_delivery"])
      .order("created_at")
      .returns<Order[]>(),
    supabase.from("products").select("*").eq("is_active", true).returns<Product[]>(),
    supabase.from("settings").select("*").eq("id", 1).single<Settings>(),
  ]);

  const { count: pendingTopups } = await supabase.from("wallet_topups").select("id", { count: "exact", head: true }).eq("status", "pending");
  const valid = (today ?? []).filter((o) => o.status !== "cancelled" && o.status !== "pending_payment");
  const sales = valid.reduce((s, o) => s + Number(o.total), 0);
  const onlinePaid = valid.filter((o) => o.payment_mode === "online" && o.payment_status === "paid").reduce((s, o) => s + Number(o.total), 0);
  const codCollected = valid.filter((o) => o.payment_mode !== "online" && o.payment_mode !== "wallet" && o.payment_status === "paid").reduce((s, o) => s + Number(o.total), 0);
  const codPending = valid.filter((o) => o.payment_mode !== "online" && o.payment_status === "unpaid").reduce((s, o) => s + Number(o.total), 0);
  const lowStock = (products ?? []).filter((p) => p.stock_qty <= p.low_stock_at).sort((a, b) => a.stock_qty - b.stock_qty);
  const newCount = (active ?? []).filter((o) => o.status === "placed").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Today</h1>
        {settings && <ShopOpenToggle open={settings.is_open} />}
        {!!pendingTopups && (
          <Link href="/admin/wallet" className="block rounded-xl bg-indigo-600 p-4 font-semibold text-white">
            👛 {pendingTopups} wallet top-up{pendingTopups > 1 ? "s" : ""} to confirm →
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Orders today" value={String(valid.length)} />
        <Stat label="Sales today" value={rupees(sales)} />
        <Stat label="Online received" value={rupees(onlinePaid)} />
        <Stat label="Paid to shop (UPI/cash)" value={rupees(codCollected)} sub={codPending ? `${rupees(codPending)} still to collect` : undefined} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
            <h2 className="font-bold">
              Orders to handle {newCount > 0 && <span className="ml-1 rounded-full bg-red-600 px-2 text-xs text-white">{newCount} new</span>}
            </h2>
            <Link href="/admin/orders" className="text-sm font-semibold text-brand-700">
              Open orders →
            </Link>
          </div>
          {active?.length ? (
            <ul className="divide-y divide-stone-100">
              {active.slice(0, 8).map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders?open=${o.id}`} className="flex items-center justify-between gap-2 px-4 py-2.5 hover:bg-stone-50">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold">
                        #{o.order_no} · {o.customer_name}
                      </div>
                      <div className="text-xs text-stone-500">
                        {dateTime(o.created_at)} · {rupees(o.total)} · {o.payment_mode === "cod" ? "Pay on delivery" : o.payment_mode === "upi" ? "UPI to shop" : o.payment_mode === "wallet" ? "Wallet" : "Paid online"}
                      </div>
                    </div>
                    <StatusBadge status={o.status} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-8 text-center text-sm text-stone-500">No pending orders. 👍</p>
          )}
        </section>

        <section className="card">
          <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
            <h2 className="font-bold">Low stock</h2>
            <Link href="/admin/inventory?filter=low" className="text-sm font-semibold text-brand-700">
              Update stock →
            </Link>
          </div>
          {lowStock.length ? (
            <ul className="divide-y divide-stone-100">
              {lowStock.slice(0, 8).map((p) => (
                <li key={p.id} className="flex justify-between px-4 py-2.5 text-sm">
                  <span>
                    {p.name} <span className="text-stone-400">({p.unit})</span>
                  </span>
                  <span className={`font-semibold ${p.stock_qty === 0 ? "text-red-600" : "text-orange-600"}`}>
                    {p.stock_qty === 0 ? "Out of stock" : `${p.stock_qty} left`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-8 text-center text-sm text-stone-500">All products have enough stock.</p>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-medium text-stone-500">{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-orange-600">{sub}</div>}
    </div>
  );
}
