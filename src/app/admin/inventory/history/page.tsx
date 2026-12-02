import Link from "next/link";
import { requireAdminPage } from "@/lib/server/admin";
import { STOCK_REASON_LABEL, dateTime } from "@/lib/format";
import type { Product, StockMovement } from "@/lib/types";

export const metadata = { title: "Stock history" };

const REASONS = ["sale", "cancel", "purchase", "return", "damage", "expired", "own_use", "count", "correction", "edit", "opening"];

export default async function StockHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; reason?: string; days?: string }>;
}) {
  const { product, reason, days } = await searchParams;
  const { supabase } = await requireAdminPage();
  const d = Math.min(Math.max(Number(days) || 30, 1), 365);
  const since = new Date(Date.now() - d * 86400_000).toISOString();

  let query = supabase
    .from("stock_movements")
    .select("*, products(name, unit), orders(order_no)")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(500);
  if (product) query = query.eq("product_id", product);
  if (reason) query = query.eq("reason", reason);

  const [{ data: rows, error }, { data: products }] = await Promise.all([
    query.returns<StockMovement[]>(),
    supabase.from("products").select("id, name, unit").order("name").returns<Pick<Product, "id" | "name" | "unit">[]>(),
  ]);
  const selected = products?.find((p) => p.id === product);
  const totalIn = (rows ?? []).filter((r) => r.change > 0).reduce((s, r) => s + r.change, 0);
  const totalOut = (rows ?? []).filter((r) => r.change < 0).reduce((s, r) => s - r.change, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-auto">
          <Link href="/admin/inventory" className="text-sm text-stone-500">
            ← Stock
          </Link>
          <h1 className="text-2xl font-bold">Stock history{selected ? `: ${selected.name}` : ""}</h1>
        </div>
      </div>

      <form className="flex flex-wrap gap-2">
        <select name="product" defaultValue={product ?? ""} className="input w-56 py-1.5">
          <option value="">All products</option>
          {products?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.unit})
            </option>
          ))}
        </select>
        <select name="reason" defaultValue={reason ?? ""} className="input w-44 py-1.5">
          <option value="">All reasons</option>
          {REASONS.map((r) => (
            <option key={r} value={r}>
              {STOCK_REASON_LABEL[r]}
            </option>
          ))}
        </select>
        <select name="days" defaultValue={String(d)} className="input w-36 py-1.5">
          {[1, 7, 30, 90, 365].map((n) => (
            <option key={n} value={n}>
              {n === 1 ? "Today" : `Last ${n} days`}
            </option>
          ))}
        </select>
        <button className="btn btn-outline py-1.5">Show</button>
      </form>

      <div className="flex gap-4 text-sm">
        <span className="font-semibold text-green-700">+{totalIn} in</span>
        <span className="font-semibold text-red-600">−{totalOut} out</span>
        <span className="text-stone-500">{rows?.length ?? 0} entries</span>
      </div>

      {error && <p className="text-red-600">{error.message}</p>}
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-stone-50 text-left text-xs text-stone-500">
            <tr>
              <th className="px-4 py-2">When</th>
              <th className="px-4 py-2">Product</th>
              <th className="px-4 py-2">Reason</th>
              <th className="px-4 py-2 text-right">Change</th>
              <th className="px-4 py-2 text-right">Stock after</th>
              <th className="px-4 py-2">Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {rows?.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap px-4 py-2 text-stone-500">{dateTime(r.created_at)}</td>
                <td className="px-4 py-2">
                  {r.products?.name} <span className="text-stone-400">{r.products?.unit}</span>
                </td>
                <td className="px-4 py-2">
                  {STOCK_REASON_LABEL[r.reason] ?? r.reason}
                  {r.orders?.order_no && (
                    <Link href={`/admin/orders?tab=all&q=${r.orders.order_no}`} className="ml-1 text-brand-700">
                      #{r.orders.order_no}
                    </Link>
                  )}
                </td>
                <td className={`px-4 py-2 text-right font-semibold ${r.change > 0 ? "text-green-700" : "text-red-600"}`}>
                  {r.change > 0 ? `+${r.change}` : r.change}
                </td>
                <td className="px-4 py-2 text-right">{r.stock_after}</td>
                <td className="px-4 py-2 text-stone-500">{r.note}</td>
              </tr>
            ))}
            {!rows?.length && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-stone-500">
                  No stock changes in this period.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
