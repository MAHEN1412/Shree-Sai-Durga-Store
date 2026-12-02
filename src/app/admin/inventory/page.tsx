import Link from "next/link";
import { requireAdminPage } from "@/lib/server/admin";
import { StockRow } from "@/components/admin/StockRow";
import type { Product } from "@/lib/types";

export const metadata = { title: "Stock" };

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ filter?: string; q?: string }> }) {
  const { filter, q } = await searchParams;
  const { supabase } = await requireAdminPage();
  let query = supabase.from("products").select("*").order("stock_qty").order("name");
  if (q?.trim()) query = query.ilike("name", `%${q.trim()}%`);
  const { data } = await query.returns<Product[]>();
  const all = data ?? [];
  const products =
    filter === "low" ? all.filter((p) => p.stock_qty <= p.low_stock_at) : filter === "out" ? all.filter((p) => p.stock_qty === 0) : all;
  const lowCount = all.filter((p) => p.stock_qty <= p.low_stock_at).length;
  const outCount = all.filter((p) => p.stock_qty === 0).length;

  const tab = (key: string | undefined, label: string) => (
    <Link
      href={`/admin/inventory${key ? `?filter=${key}` : ""}`}
      className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${
        filter === key ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Stock</h1>
        <p className="text-sm text-stone-500">
          Stock goes down automatically when an order is placed and comes back if the order is cancelled. Update it here when new
          goods arrive.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {tab(undefined, `All (${all.length})`)}
        {tab("low", `Low (${lowCount})`)}
        {tab("out", `Out of stock (${outCount})`)}
        <form className="ml-auto">
          {filter && <input type="hidden" name="filter" value={filter} />}
          <input name="q" defaultValue={q} className="input w-52 py-1.5" placeholder="Search" />
        </form>
      </div>
      <div className="card divide-y divide-stone-100">
        {products.map((p) => (
          <StockRow key={p.id} product={p} />
        ))}
        {!products.length && <p className="p-8 text-center text-stone-500">Nothing here.</p>}
      </div>
    </div>
  );
}
